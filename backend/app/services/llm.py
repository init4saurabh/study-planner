"""Unified LLM adapter supporting Gemini, OpenAI, and deterministic local fallback."""

from __future__ import annotations

import re
from typing import Any

from app.config import settings
from app.prompts import STUDY_ASSISTANT_SYSTEM
from app.services.rag import tokenize


def call_llm(prompt: str, system_prompt: str = STUDY_ASSISTANT_SYSTEM) -> tuple[str | None, str]:
    """Call configured LLM provider. Returns (text_or_none, provider_name)."""
    provider = settings.resolved_llm_provider

    if provider == "gemini" and settings.gemini_api_key:
        try:
            from google import genai
            from google.genai import types

            client = genai.Client(api_key=settings.gemini_api_key)
            resp = client.models.generate_content(
                model=settings.gemini_model,
                contents=prompt,
                config=types.GenerateContentConfig(
                    system_instruction=system_prompt,
                    temperature=0.35,
                    max_output_tokens=900,
                ),
            )
            if resp.text:
                return resp.text.strip(), "gemini"
        except Exception:
            pass

    if provider == "openai" and settings.openai_api_key:
        try:
            from openai import OpenAI

            client = OpenAI(api_key=settings.openai_api_key)
            resp = client.chat.completions.create(
                model=settings.openai_model,
                temperature=0.35,
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": prompt},
                ],
            )
            content = resp.choices[0].message.content
            if content:
                return content.strip(), "openai"
        except Exception:
            pass

    return None, "local"


def synthesize_grounded_local(
    question: str,
    intent: str,
    citations: list[dict[str, Any]],
    subjects: list[dict[str, Any]],
    tasks: list[dict[str, Any]],
) -> str:
    """Deterministic grounded synthesizer when no external LLM API key is configured."""
    if intent == "timetable_plan":
        weakest = sorted(subjects, key=lambda s: s.get("progress", 0))
        focus = weakest[0]["name"] if weakest else "your lowest-progress course"
        urgent = [t["title"] for t in tasks if t.get("status") != "done" and t.get("priority") == "high"][:3]
        urgent_md = "\n".join(f"• **{title}**" for title in urgent)
        lines = [
            "### Recommended Study Split",
            f"Prioritize **{focus}** first during your peak energy window, then alternate into active recall blocks.",
        ]
        if urgent_md:
            lines.append(f"**High-priority tasks to block first:**\n{urgent_md}")
        lines.append(
            "• **Block 1 (50 min):** Deep work on hardest weak topic.\n"
            "• **Break (10–15 min):** Step away from screen.\n"
            "• **Block 2 (40 min):** Active recall flashcards / summary writing.\n"
            "• **Block 3 (30 min):** Practice quiz to lock retention."
        )
        return "\n\n".join(lines)

    if citations:
        q_tokens = set(tokenize(question))
        candidates: list[tuple[float, str]] = []
        for c in citations:
            sents = re.findall(r"[^.!?]+[.!?]+|[^.!?]+$", c["excerpt"].replace("\n", " "))
            for s in sents:
                clean = s.strip()
                if len(clean) < 20:
                    continue
                overlap = len(q_tokens.intersection(tokenize(clean)))
                score = overlap * 2.0 + float(c.get("score", 0.5)) * 1.5
                ref = f"`[{c['note_title']} · §{c['chunk_index']}]`"
                candidates.append((score, f"• {clean} {ref}"))
        candidates.sort(key=lambda item: item[0], reverse=True)
        bullets = "\n".join(line for _, line in candidates[:4]) or citations[0]["excerpt"]
        top = citations[0]
        return (
            f"### Answer from your notes\n\n{bullets}\n\n"
            f"**Top matched note:** *{top['note_title']}* (relevance {int(top['score'] * 100)}%)."
        )

    if intent == "study_coach":
        done = sum(1 for t in tasks if t.get("status") == "done")
        return (
            f"### Study Strategy Check-in\n\n"
            f"You have completed **{done}/{len(tasks)}** tracked tasks.\n\n"
            "1. Start with the hardest unfinished topic for just 15 minutes to break friction.\n"
            "2. Switch from rereading to active recall — write 3 key ideas from memory first.\n"
            "3. Rotate courses every 60–90 minutes to use interleaving.\n"
            "4. Close every block with a quick 5-question check in **Quiz Studio**."
        )

    return (
        f"I searched your indexed notes and didn't find a strong passage matching *\"{question}\"*.\n\n"
        "• Upload or paste the relevant lecture notes in **Notes & RAG** for grounded citations.\n"
        "• Set `GEMINI_API_KEY` or `OPENAI_API_KEY` in `backend/.env` for open-domain LLM answers."
    )
