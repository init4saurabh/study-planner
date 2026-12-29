"""AI routes: LangGraph study assistant, personalized timetable, and quiz generation."""

from __future__ import annotations

import uuid
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import NoteDocumentModel, QuizAttemptModel, QuizModel, TimetablePlanModel, UserModel
from app.routers.auth import get_current_user, get_optional_user
from app.schemas import (
    AssistantChatRequest,
    AssistantChatResponse,
    QuizAttemptIn,
    QuizGenerateRequest,
    TimetableRequest,
)
from app.services.agent_graph import HAS_LANGGRAPH, run_study_agent
from app.services.planner import build_quiz, build_timetable

router = APIRouter(tags=["AI Workflows"])


@router.post("/assistant/chat", response_model=AssistantChatResponse)
def assistant_chat(
    payload: AssistantChatRequest,
    user: UserModel | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    if payload.notes_context:
        notes = [n.model_dump() for n in payload.notes_context]
    elif user is not None:
        rows = db.query(NoteDocumentModel).filter(NoteDocumentModel.user_id == user.id).all()
        notes = [
            {"id": r.id, "title": r.title, "subject_id": r.subject_id, "content": r.content}
            for r in rows
        ]
    else:
        notes = []

    final_state = run_study_agent(
        {
            "message": payload.message,
            "subject_id": payload.subject_id,
            "top_k": payload.top_k,
            "notes": notes,
            "subjects": [s.model_dump() for s in payload.subjects_context],
            "tasks": [t.model_dump() for t in payload.tasks_context],
        }
    )

    return AssistantChatResponse(
        answer=final_state.get("answer", ""),
        intent=final_state.get("intent", "general_qa"),
        citations=final_state.get("citations", []),
        workflow_trace=final_state.get("workflow_trace", []),
        follow_ups=final_state.get("follow_ups", []),
        provider=final_state.get("provider", "local"),
    )


@router.get("/assistant/workflow")
def workflow_metadata():
    return {
        "langgraph_installed": HAS_LANGGRAPH,
        "nodes": [
            {"id": "classify_intent", "role": "Routes query to RAG Q&A, quiz, coach, or timetable"},
            {"id": "retrieve_notes", "role": "Hybrid BM25 + Cosine chunk retrieval over notes"},
            {"id": "context_grounding", "role": "Loads course progress and urgent task context"},
            {"id": "synthesize_answer", "role": "Applies prompt template and cites excerpts"},
        ],
    }


@router.post("/timetable/generate")
def generate_timetable_route(
    payload: TimetableRequest,
    user: UserModel | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    plan = build_timetable(
        subjects=[s.model_dump() for s in payload.subjects],
        tasks=[t.model_dump() for t in payload.tasks],
        hours_per_day=payload.hours_per_day,
        peak_window=payload.peak_window,
        session_minutes=payload.session_minutes,
        include_weekend=payload.include_weekend,
    )
    if user is not None:
        db.add(
            TimetablePlanModel(
                id=plan["id"],
                user_id=user.id,
                title=plan["title"],
                hours_per_day=plan["hours_per_day"],
                peak_window=plan["peak_window"],
                session_minutes=plan["session_minutes"],
                rationale=plan["rationale"],
                blocks_json=plan["blocks"],
            )
        )
        db.commit()
    return plan


@router.post("/quizzes/generate")
def generate_quiz_route(
    payload: QuizGenerateRequest,
    user: UserModel | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    notes = [n.model_dump() for n in payload.notes_context]
    if not notes and user is not None:
        rows = (
            db.query(NoteDocumentModel)
            .filter(
                NoteDocumentModel.user_id == user.id,
                NoteDocumentModel.subject_id == payload.subject_id,
            )
            .all()
        )
        notes = [{"id": r.id, "title": r.title, "content": r.content} for r in rows]

    quiz = build_quiz(
        subject_id=payload.subject_id,
        subject_name=payload.subject_name,
        source_note_id=payload.source_note_id,
        difficulty=payload.difficulty,
        question_count=payload.question_count,
        notes=notes,
    )
    if user is not None:
        db.add(
            QuizModel(
                id=quiz["id"],
                user_id=user.id,
                title=quiz["title"],
                subject_id=None,
                source_note_id=None,
                difficulty=quiz["difficulty"],
                questions_json=quiz["questions"],
            )
        )
        db.commit()
    return quiz


@router.post("/quizzes/attempts", status_code=201)
def record_quiz_attempt(
    payload: QuizAttemptIn,
    user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    pct = round((payload.score / max(1, payload.total)) * 100)
    aid = f"att-{uuid.uuid4().hex[:8]}"
    row = QuizAttemptModel(
        id=aid,
        user_id=user.id,
        quiz_id=None,
        quiz_title=payload.quiz_title,
        subject_id=payload.subject_id,
        score=payload.score,
        total=payload.total,
        percentage=pct,
        answers_json=payload.answers,
    )
    db.add(row)
    db.commit()
    return {"id": aid, "percentage": pct}
