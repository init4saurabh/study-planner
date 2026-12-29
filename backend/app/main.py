"""AI StudyMate — FastAPI Application Entrypoint."""

from __future__ import annotations

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import init_db
from app.routers import ai, auth, desk, notes
from app.services.agent_graph import HAS_LANGGRAPH


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    yield


app = FastAPI(
    title=settings.app_name,
    version=settings.version,
    description=(
        "REST API powering AI StudyMate: LangGraph agent workflows, hybrid RAG over student notes, "
        "personalized timetable generation, quiz creation, and PostgreSQL-ready persistence."
    ),
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health", tags=["Health"])
def health_check():
    return {
        "status": "ok",
        "service": settings.app_name,
        "version": settings.version,
        "database": settings.database_kind,
        "llm_provider": settings.resolved_llm_provider,
        "langgraph_enabled": HAS_LANGGRAPH,
    }


app.include_router(auth.router, prefix="/api")
app.include_router(desk.router, prefix="/api")
app.include_router(notes.router, prefix="/api")
app.include_router(ai.router, prefix="/api")
