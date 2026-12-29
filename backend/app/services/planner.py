"""AI workflows for personalized study timetable generation and note-grounded quiz creation."""

from __future__ import annotations

import json
import re
import time
from datetime import datetime, timezone
from typing import Any

from app.prompts import QUIZ_GENERATOR_PROMPT
from app.services.llm import call_llm


def _fmt_hhmm(total_minutes: int) -> str:
    norm = total_minutes % 1440
    return f"{norm // 60:02d}:{norm % 60:02d}"


def build_timetable(
    *,
    subjects: list[dict[str, Any]],
    tasks: list[dict[str, Any]],
    hours_per_day: float = 4.0,
    peak_window: str = "morning",
    session_minutes: int = 50,
    include_weekend: bool = True,
) -> dict[str, Any]:
    t0 = time.perf_counter()
    days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] if include_weekend else ["Mon", "Tue", "Wed", "Thu", "Fri"]

    if not subjects:
        return {
            "id": f"tt-{int(time.time() * 1000)}",
            "title": "Empty Study Plan",
            "created_at": datetime.now(timezone.utc).isoformat(),
            "hours_per_day": hours_per_day,
            "peak_window": peak_window,
            "session_minutes": session_minutes,
            "rationale": "Add at least one course to generate a weekly timetable.",
            "blocks": [],
            "workflow_trace": [],
        }

    weighted: list[tuple[float, dict[str, Any]]] = []
    for s in subjects:
        sid = s.get("id", "")
        open_high = sum(
            1 for t in tasks if t.get("subject_id") == sid and t.get("status") != "done" and t.get("priority") == "high"
        )
        weakness = max(0.25, (100 - int(s.get("progress", 0))) / 100.0)
        weight = weakness * 2.2 + 1.0 + open_high * 0.7
        weighted.append((weight, s))

    weighted.sort(key=lambda item: item[0], reverse=True)

    start_hours = {"morning": 7, "afternoon": 13, "evening": 17, "night": 20}
    methods = ["Deep Work", "Active Recall", "Pomodoro", "Spaced Revision", "Mock Practice"]
    slots_per_day = max(1, int((hours_per_day * 60) // (session_minutes + 10)))

    pool: list[dict[str, Any]] = []
    for weight, subj in weighted:
        for _ in range(max(1, round(weight * 2))):
            pool.append(subj)

    blocks: list[dict[str, Any]] = []
    cursor = 0
    ts = int(time.time() * 1000)

    for d_idx, day in enumerate(days):
        cur_min = start_hours.get(peak_window, 7) * 60
        used_today: set[str] = set()
        for slot in range(slots_per_day):
            chosen = pool[cursor % len(pool)]
            attempts = 0
            while chosen.get("id") in used_today and attempts < len(pool) and len(pool) > 1:
                cursor += 1
                chosen = pool[cursor % len(pool)]
                attempts += 1
            cursor += 1
            used_today.add(chosen.get("id", ""))

            weak_topics = chosen.get("weak_topics") or []
            open_task = next(
                (t["title"] for t in tasks if t.get("subject_id") == chosen.get("id") and t.get("status") != "done"),
                None,
            )
            method = (
                "Mock Practice"
                if d_idx == len(days) - 1
                else "Deep Work"
                if slot == 0
                else methods[(d_idx + slot) % len(methods)]
            )
            topic = (
                f"{chosen.get('code') or chosen.get('name')} Timed Quiz"
                if method == "Mock Practice"
                else weak_topics[(d_idx + slot) % len(weak_topics)]
                if weak_topics
                else open_task
                if open_task
                else f"Core Concepts — {chosen.get('name')}"
            )

            blocks.append(
                {
                    "id": f"blk-{d_idx}-{slot}-{ts}",
                    "day": day,
                    "start_time": _fmt_hhmm(cur_min),
                    "end_time": _fmt_hhmm(cur_min + session_minutes),
                    "subject_id": chosen.get("id", ""),
                    "subject_name": chosen.get("name", "Course"),
                    "topic": topic,
                    "method": method,
                    "priority": "high" if slot == 0 else "medium",
                    "color": chosen.get("color", "#B94A2C"),
                }
            )
            cur_min += session_minutes + 15

    top_names = " and ".join(s.get("name", "") for _, s in weighted[:2])
    elapsed = max(1, int((time.perf_counter() - t0) * 1000))
    return {
        "id": f"tt-{ts}",
        "title": f"{len(days)}-Day {peak_window.capitalize()} Study Plan",
        "created_at": datetime.now(timezone.utc).isoformat(),
        "hours_per_day": hours_per_day,
        "peak_window": peak_window,
        "session_minutes": session_minutes,
        "rationale": (
            f"Prioritizes {top_names} via inverse progress weighting and open high-priority tasks. "
            f"Interleaves courses across {session_minutes}-minute blocks with 15-minute reset breaks."
        ),
        "blocks": blocks,
        "workflow_trace": [
            {
                "node": "analyze_load",
                "label": "Progress & Urgency Scorer",
                "status": "completed",
                "duration_ms": 1,
                "detail": f"Ranked {len(weighted)} course(s); highest load on {top_names}.",
            },
            {
                "node": "allocate_slots",
                "label": "Interleaved Slot Allocator",
                "status": "completed",
                "duration_ms": elapsed,
                "detail": f"Built {len(blocks)} blocks across {len(days)} day(s).",
            },
        ],
    }


def build_quiz(
    *,
    subject_id: str,
    subject_name: str,
    source_note_id: str | None,
    difficulty: str,
    question_count: int,
    notes: list[dict[str, Any]],
) -> dict[str, Any]:
    ts = int(time.time() * 1000)
    notes_text = "\n\n".join(f"[{n.get('title', 'Note')}]\n{n.get('content', '')}" for n in notes)

    # Attempt structured LLM JSON generation when an API key is configured
    if notes_text:
        llm_out, provider = call_llm(
            QUIZ_GENERATOR_PROMPT.format(
                question_count=question_count,
                difficulty=difficulty,
                subject_name=subject_name,
                notes_text=notes_text[:6000],
            ),
            system_prompt="Return ONLY valid JSON without markdown code fences.",
        )
        if llm_out and provider != "local":
            try:
                parsed = json.loads(re.sub(r"^```json|```$", "", llm_out.strip(), flags=re.MULTILINE).strip())
                raw_qs = parsed.get("questions", [])
                if isinstance(raw_qs, list) and len(raw_qs) > 0:
                    questions = [
                        {
                            "id": f"q-{ts}-{idx}",
                            "question": q["question"],
                            "options": q["options"][:4],
                            "correct_index": int(q["correct_index"]),
                            "explanation": q.get("explanation", ""),
                            "source_note_title": q.get("source_note_title"),
                            "difficulty": difficulty,
                        }
                        for idx, q in enumerate(raw_qs[:question_count])
                    ]
                    return {
                        "id": f"quiz-{ts}",
                        "title": f"{subject_name} — {difficulty.capitalize()} Quiz",
                        "subject_id": subject_id,
                        "source_note_id": source_note_id,
                        "difficulty": difficulty,
                        "created_at": datetime.now(timezone.utc).isoformat(),
                        "questions": questions,
                    }
            except Exception:
                pass

    # Deterministic note-definition parser fallback
    facts: list[tuple[str, str, str, str]] = []
    for note in notes:
        title = note.get("title", "Study Note")
        sentences = re.split(r"(?<=[.!?])\s+|\n+", note.get("content", ""))
        for raw in sentences:
            s = raw.strip()
            if not (28 <= len(s) <= 240):
                continue
            m = re.match(r"^([A-Z][A-Za-z0-9\s/()&-]{2,42}):\s+(.{20,})$", s)
            if m:
                facts.append((m.group(1).strip(), m.group(2).strip().rstrip("."), title, s))

    seen: set[str] = set()
    unique_facts = []
    for f in facts:
        key = f[0].lower()
        if key not in seen:
            seen.add(key)
            unique_facts.append(f)

    all_terms = [f[0] for f in unique_facts]
    fallback_terms = ["Serializability", "Round-Robin Scheduling", "B-Tree Indexing", "Virtual Paging", "Heap Allocation"]
    questions: list[dict[str, Any]] = []

    for idx, (term, definition, title, raw) in enumerate(unique_facts[:question_count]):
        distractors = [t for t in all_terms if t.lower() != term.lower()][:3]
        f_idx = 0
        while len(distractors) < 3:
            cand = fallback_terms[(idx + f_idx) % len(fallback_terms)]
            if cand not in distractors and cand.lower() != term.lower():
                distractors.append(cand)
            f_idx += 1
        correct_pos = idx % 4
        options = list(distractors)
        options.insert(correct_pos, term)
        questions.append(
            {
                "id": f"q-{ts}-{idx}",
                "question": f'According to "{title}", which concept matches: "{definition}"?',
                "options": options,
                "correct_index": correct_pos,
                "explanation": f'From "{title}": {raw}',
                "source_note_title": title,
                "difficulty": difficulty,
            }
        )

    bank = [
        ("Which normal form removes transitive dependencies on candidate keys?", ["1NF", "2NF", "3NF", "UNF"], 2, "3NF eliminates transitive dependencies of non-prime attributes."),
        ("Which ACID property guarantees all-or-nothing transaction execution?", ["Atomicity", "Consistency", "Isolation", "Durability"], 0, "Atomicity rolls back partial changes on failure."),
        ("Which Coffman condition is broken by global resource ordering?", ["Mutual Exclusion", "Hold and Wait", "No Preemption", "Circular Wait"], 3, "Global ordering prevents resource-wait cycles."),
        ("Which traversal guarantees shortest paths in unweighted graphs?", ["DFS", "BFS", "Kruskal", "Topological Sort"], 1, "BFS visits nodes by increasing edge distance."),
        ("Lookup complexity in a balanced B+ tree of N keys is:", ["O(1)", "O(log N)", "O(N)", "O(N log N)"], 1, "Balanced B+ trees have logarithmic height."),
    ]
    b_idx = 0
    while len(questions) < question_count and b_idx < len(bank):
        qtext, opts, ans, exp = bank[b_idx]
        questions.append(
            {
                "id": f"q-bank-{ts}-{b_idx}",
                "question": qtext,
                "options": opts,
                "correct_index": ans,
                "explanation": exp,
                "source_note_title": None,
                "difficulty": difficulty,
            }
        )
        b_idx += 1

    return {
        "id": f"quiz-{ts}",
        "title": f"{subject_name} — {difficulty.capitalize()} Recall Check",
        "subject_id": subject_id,
        "source_note_id": source_note_id,
        "difficulty": difficulty,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "questions": questions,
    }
