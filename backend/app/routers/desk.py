"""User-scoped CRUD routes for courses, tasks, and focus sessions."""

from __future__ import annotations

import uuid
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import StudySessionModel, SubjectModel, TaskModel, UserModel
from app.routers.auth import get_current_user
from app.schemas import SessionIn, SubjectIn, TaskIn

router = APIRouter(tags=["Study Desk"])


@router.get("/subjects")
def list_subjects(
    user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(SubjectModel)
        .filter(SubjectModel.user_id == user.id)
        .order_by(SubjectModel.created_at.desc())
        .all()
    )
    return [
        {
            "id": r.id,
            "name": r.name,
            "code": r.code,
            "color": r.color,
            "progress": r.progress,
            "total_hours": r.total_hours,
            "target_hours": r.target_hours,
            "exam_date": r.exam_date,
            "weak_topics": r.weak_topics or [],
        }
        for r in rows
    ]


@router.post("/subjects", status_code=201)
def create_subject(
    payload: SubjectIn,
    user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    sid = payload.id or f"subj-{uuid.uuid4().hex[:10]}"
    row = SubjectModel(
        id=sid,
        user_id=user.id,
        name=payload.name,
        code=payload.code,
        color=payload.color,
        progress=payload.progress,
        total_hours=payload.total_hours,
        target_hours=payload.target_hours,
        exam_date=payload.exam_date,
        weak_topics=payload.weak_topics,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return {"id": row.id, **payload.model_dump(exclude={"id"})}


@router.delete("/subjects/{subject_id}", status_code=204)
def delete_subject(
    subject_id: str,
    user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    row = (
        db.query(SubjectModel)
        .filter(SubjectModel.id == subject_id, SubjectModel.user_id == user.id)
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Subject not found")
    db.delete(row)
    db.commit()


@router.get("/tasks")
def list_tasks(
    user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(TaskModel)
        .filter(TaskModel.user_id == user.id)
        .order_by(TaskModel.due_date.asc())
        .all()
    )
    return [
        {
            "id": r.id,
            "title": r.title,
            "subject_id": r.subject_id,
            "due_date": r.due_date,
            "priority": r.priority,
            "status": r.status,
            "estimated_minutes": r.estimated_minutes,
            "notes": r.notes,
        }
        for r in rows
    ]


@router.post("/tasks", status_code=201)
def create_task(
    payload: TaskIn,
    user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    tid = payload.id or f"task-{uuid.uuid4().hex[:10]}"
    row = TaskModel(
        id=tid,
        user_id=user.id,
        title=payload.title,
        subject_id=payload.subject_id,
        due_date=payload.due_date,
        priority=payload.priority,
        status=payload.status,
        estimated_minutes=payload.estimated_minutes,
        notes=payload.notes,
    )
    db.add(row)
    db.commit()
    return {"id": row.id, **payload.model_dump(exclude={"id"})}


@router.patch("/tasks/{task_id}")
def update_task(
    task_id: str,
    payload: dict,
    user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    row = (
        db.query(TaskModel)
        .filter(TaskModel.id == task_id, TaskModel.user_id == user.id)
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Task not found")
    allowed = {"title", "subject_id", "due_date", "priority", "status", "estimated_minutes", "notes"}
    for key, val in payload.items():
        if key in allowed:
            setattr(row, key, val)
    db.commit()
    return {"id": row.id, "status": row.status, "title": row.title}


@router.delete("/tasks/{task_id}", status_code=204)
def delete_task(
    task_id: str,
    user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    row = (
        db.query(TaskModel)
        .filter(TaskModel.id == task_id, TaskModel.user_id == user.id)
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Task not found")
    db.delete(row)
    db.commit()


@router.get("/sessions")
def list_sessions(
    user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(StudySessionModel)
        .filter(StudySessionModel.user_id == user.id)
        .order_by(StudySessionModel.start_time.desc())
        .limit(100)
        .all()
    )
    return [
        {
            "id": r.id,
            "subject_id": r.subject_id,
            "start_time": r.start_time,
            "duration_min": r.duration_min,
            "session_type": r.session_type,
        }
        for r in rows
    ]


@router.post("/sessions", status_code=201)
def create_session(
    payload: SessionIn,
    user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    sid = payload.id or f"sess-{uuid.uuid4().hex[:10]}"
    row = StudySessionModel(
        id=sid,
        user_id=user.id,
        subject_id=payload.subject_id,
        start_time=payload.start_time,
        duration_min=payload.duration_min,
        session_type=payload.session_type,
    )
    db.add(row)
    if payload.subject_id and payload.session_type == "work":
        subj = (
            db.query(SubjectModel)
            .filter(SubjectModel.id == payload.subject_id, SubjectModel.user_id == user.id)
            .first()
        )
        if subj:
            subj.total_hours = round(subj.total_hours + payload.duration_min / 60.0, 2)
    db.commit()
    return {"id": row.id, **payload.model_dump(exclude={"id"})}
