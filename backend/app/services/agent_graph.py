"""Stateful LangGraph agent workflow for AI StudyMate (with pure-Python fallback runner)."""

from __future__ import annotations

import re
import time
from typing import Any, TypedDict

from app.prompts import RAG_QA_PROMPT, STUDY_COACH_PROMPT
from app.services.llm import call_llm, synthesize_grounded_local
from app.services.rag import hybrid_retrieve

try:
    from langgraph.graph import END, StateGraph  # type: ignore

    HAS_LANGGRAPH = True
except Exception:
    END = "__end__"
    StateGraph = None
    HAS_LANGGRAPH = False


class StudyMateState(TypedDict, total=False):
    message: str
    subject_id: str | None
    top_k: int
    notes: list[dict[str, Any]]
    subjects: list[dict[str, Any]]
    tasks: list[dict[str, Any]]
    intent: str
    citations: list[dict[str, Any]]
    answer: str
    provider: str
    follow_ups: list[str]
    workflow_trace: list[dict[str, Any]]


def classify_intent_node(state: StudyMateState) -> StudyMateState:
    t0 = time.perf_counter()
    p = state.get("message", "").lower()
    if re.search(r"timetable|schedule|plan my week|study plan|routine|slot", p):
        intent = "timetable_plan"
    elif re.search(r"quiz|mcq|test me|practice question|mock test|flashcard", p):
        intent = "quiz_gen"
    elif re.search(r"burnout|procrastinat|focus|revision strategy|behind|priorit|motivat", p):
        intent = "study_coach"
    elif re.search(r"note|summary|summarize|explain|what is|define|difference|compare|bcnf|acid|deadlock|rag", p):
        intent = "rag_qa"
    else:
        intent = "general_qa"

    trace = list(state.get("workflow_trace", []))
    trace.append(
        {
            "node": "classify_intent",
            "label": "Intent Router",
            "status": "completed",
            "duration_ms": max(1, int((time.perf_counter() - t0) * 1000)),
            "detail": f'Routed query to "{intent}" branch.',
        }
    )
    return {**state, "intent": intent, "workflow_trace": trace}


def retrieve_notes_node(state: StudyMateState) -> StudyMateState:
    t0 = time.perf_counter()
    intent = state.get("intent", "general_qa")
    should_retrieve = intent in {"rag_qa", "quiz_gen", "general_qa", "study_coach"}
    citations: list[dict[str, Any]] = []
    if should_retrieve:
        citations = hybrid_retrieve(
            state.get("message", ""),
            state.get("notes", []),
            top_k=state.get("top_k", 4),
            subject_id=state.get("subject_id"),
        )

    trace = list(state.get("workflow_trace", []))
    trace.append(
        {
            "node": "retrieve_notes",
            "label": "Hybrid RAG Retrieval",
            "status": "completed" if should_retrieve else "skipped",
            "duration_ms": max(1, int((time.perf_counter() - t0) * 1000)),
            "detail": (
                f"Matched {len(citations)} chunk(s) across {len(state.get('notes', []))} note(s)."
                if should_retrieve
                else "Skipped retrieval for schedule-only request."
            ),
        }
    )
    return {**state, "citations": citations, "workflow_trace": trace}


def context_grounding_node(state: StudyMateState) -> StudyMateState:
    t0 = time.perf_counter()
    subjects = state.get("subjects", [])
    tasks = state.get("tasks", [])
    intent = state.get("intent", "general_qa")
    urgent = [t for t in tasks if t.get("status") != "done" and t.get("priority") == "high"]

    trace = list(state.get("workflow_trace", []))
    trace.append(
        {
            "node": "context_grounding",
            "label": "Scheduler Context" if intent == "timetable_plan" else "Context Grounding",
            "status": "completed",
            "duration_ms": max(1, int((time.perf_counter() - t0) * 1000)),
            "detail": f"Loaded {len(subjects)} course(s) and {len(urgent)} urgent task(s).",
        }
    )
    return {**state, "workflow_trace": trace}


def synthesize_answer_node(state: StudyMateState) -> StudyMateState:
    t0 = time.perf_counter()
    question = state.get("message", "")
    intent = state.get("intent", "general_qa")
    citations = state.get("citations", [])
    subjects = state.get("subjects", [])
    tasks = state.get("tasks", [])

    context_str = "\n\n".join(
        f"[{c['note_title']} · §{c['chunk_index']} (score {c['score']})]: {c['excerpt']}"
        for c in citations
    ) or "No directly matching note chunks."
    subjects_summary = ", ".join(f"{s.get('name')} ({s.get('progress', 0)}%)" for s in subjects) or "None"
    urgent_tasks = ", ".join(
        t.get("title", "") for t in tasks if t.get("status") != "done" and t.get("priority") == "high"
    ) or "None"

    if intent == "study_coach":
        prompt = STUDY_COACH_PROMPT.format(
            question=question,
            subjects_summary=subjects_summary,
            urgent_tasks=urgent_tasks,
        )
    else:
        prompt = RAG_QA_PROMPT.format(
            question=question,
            context=context_str,
            subjects_summary=subjects_summary,
        )

    answer, provider = call_llm(prompt)
    if not answer:
        answer = synthesize_grounded_local(question, intent, citations, subjects, tasks)
        provider = "local"

    follow_ups = (
        [
            f"Quiz me on {citations[0]['note_title']}",
            f"Summarize {citations[0]['note_title']}",
            "Build a weekly timetable around my weak topics",
        ]
        if citations
        else [
            "Plan my study timetable for this week",
            "How should I prioritize my pending tasks?",
            "Explain BCNF vs 3NF from my DBMS notes",
        ]
    )

    trace = list(state.get("workflow_trace", []))
    trace.append(
        {
            "node": "synthesize_answer",
            "label": "Grounded Synthesizer" if provider == "local" else f"LLM ({provider})",
            "status": "completed",
            "duration_ms": max(1, int((time.perf_counter() - t0) * 1000)),
            "detail": f"Engine={provider} · langgraph={'active' if HAS_LANGGRAPH else 'fallback'} · {len(citations)} citation(s).",
        }
    )
    return {
        **state,
        "answer": answer,
        "provider": provider,
        "follow_ups": follow_ups,
        "workflow_trace": trace,
    }


def _build_compiled_graph():
    if not HAS_LANGGRAPH or StateGraph is None:
        return None
    graph = StateGraph(StudyMateState)
    graph.add_node("classify_intent", classify_intent_node)
    graph.add_node("retrieve_notes", retrieve_notes_node)
    graph.add_node("context_grounding", context_grounding_node)
    graph.add_node("synthesize_answer", synthesize_answer_node)

    graph.set_entry_point("classify_intent")
    graph.add_conditional_edges(
        "classify_intent",
        lambda st: "skip_rag" if st.get("intent") == "timetable_plan" else "run_rag",
        {
            "skip_rag": "context_grounding",
            "run_rag": "retrieve_notes",
        },
    )
    graph.add_edge("retrieve_notes", "context_grounding")
    graph.add_edge("context_grounding", "synthesize_answer")
    graph.add_edge("synthesize_answer", END)
    return graph.compile()


_COMPILED_GRAPH = _build_compiled_graph()


def run_study_agent(initial_state: StudyMateState) -> StudyMateState:
    """Execute the LangGraph workflow (or identical fallback sequence if LangGraph isn't installed)."""
    state: StudyMateState = {**initial_state, "workflow_trace": []}
    if _COMPILED_GRAPH is not None:
        return _COMPILED_GRAPH.invoke(state)

    state = classify_intent_node(state)
    if state.get("intent") != "timetable_plan":
        state = retrieve_notes_node(state)
    state = context_grounding_node(state)
    state = synthesize_answer_node(state)
    return state
