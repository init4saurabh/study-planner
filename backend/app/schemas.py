"""Pydantic v2 request and response schemas."""

from __future__ import annotations

from typing import Literal
from pydantic import BaseModel, Field


Priority = Literal["low", "medium", "high"]
TaskStatus = Literal["todo", "in-progress", "done"]
PeakWindow = Literal["morning", "afternoon", "evening", "night"]
Difficulty = Literal["beginner", "intermediate", "advanced"]


class RegisterIn(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: str = Field(min_length=4, max_length=255)
    password: str = Field(min_length=6, max_length=128)
    role: str = Field(default="Student", max_length=120)
    daily_goal_hours: int = Field(default=4, ge=1, le=16)


class LoginIn(BaseModel):
    email: str
    password: str


class UserUpdateIn(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=120)
    role: str | None = Field(default=None, max_length=120)
    daily_goal_hours: int | None = Field(default=None, ge=1, le=16)


class UserOut(BaseModel):
    id: str
    name: str
    email: str
    role: str
    daily_goal_hours: int
    created_at: str


class AuthResponse(BaseModel):
    token: str
    user: UserOut


class CitationOut(BaseModel):
    note_id: str
    note_title: str
    chunk_index: int
    excerpt: str
    score: float


class WorkflowStepOut(BaseModel):
    node: str
    label: str
    status: Literal["completed", "skipped"] = "completed"
    duration_ms: int
    detail: str


class SubjectIn(BaseModel):
    id: str | None = None
    name: str
    code: str = ""
    color: str = "#B94A2C"
    progress: int = Field(default=0, ge=0, le=100)
    total_hours: float = Field(default=0.0, ge=0)
    target_hours: float = Field(default=30.0, ge=1)
    exam_date: str | None = None
    weak_topics: list[str] = Field(default_factory=list)


class TaskIn(BaseModel):
    id: str | None = None
    title: str
    subject_id: str | None = None
    due_date: str
    priority: Priority = "medium"
    status: TaskStatus = "todo"
    estimated_minutes: int | None = None
    notes: str | None = None


class SessionIn(BaseModel):
    id: str | None = None
    subject_id: str | None = None
    start_time: str
    duration_min: int = Field(gt=0)
    session_type: Literal["work", "break"] = "work"


class NoteIn(BaseModel):
    id: str | None = None
    title: str
    subject_id: str | None = None
    content: str
    source_type: Literal["pasted", "uploaded"] = "pasted"
    file_name: str | None = None
    tags: list[str] = Field(default_factory=list)


class NoteContextItem(BaseModel):
    id: str = ""
    title: str
    subject_id: str | None = None
    content: str


class SubjectContextItem(BaseModel):
    id: str
    name: str
    progress: int = 0


class TaskContextItem(BaseModel):
    title: str
    priority: str = "medium"
    status: str = "todo"
    due_date: str = ""


class AssistantChatRequest(BaseModel):
    message: str = Field(min_length=1)
    subject_id: str | None = None
    top_k: int = Field(default=4, ge=1, le=10)
    notes_context: list[NoteContextItem] = Field(default_factory=list)
    subjects_context: list[SubjectContextItem] = Field(default_factory=list)
    tasks_context: list[TaskContextItem] = Field(default_factory=list)


class AssistantChatResponse(BaseModel):
    answer: str
    intent: str
    citations: list[CitationOut]
    workflow_trace: list[WorkflowStepOut]
    follow_ups: list[str]
    provider: str


class TimetableRequest(BaseModel):
    hours_per_day: float = Field(default=4, ge=1, le=12)
    peak_window: PeakWindow = "morning"
    session_minutes: int = Field(default=50, ge=20, le=120)
    include_weekend: bool = True
    subjects: list[SubjectIn] = Field(default_factory=list)
    tasks: list[TaskContextItem] = Field(default_factory=list)


class QuizGenerateRequest(BaseModel):
    subject_id: str
    subject_name: str = "General"
    source_note_id: str | None = None
    difficulty: Difficulty = "intermediate"
    question_count: int = Field(default=5, ge=1, le=10)
    notes_context: list[NoteContextItem] = Field(default_factory=list)


class QuizAttemptIn(BaseModel):
    quiz_id: str | None = None
    quiz_title: str
    subject_id: str | None = None
    score: int
    total: int
    answers: list[int] = Field(default_factory=list)
