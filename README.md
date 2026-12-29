# AI StudyMate — Intelligent AI-Powered Study Planner

AI StudyMate is a full-stack academic study planning platform styled like a **warm editorial study desk** (archival paper canvas, serif typography, terracotta/sage/ochre ink accents, zero generic AI neon clichés). It pairs a React + TypeScript frontend with a modular **FastAPI + LangGraph + RAG + PostgreSQL** backend.

## Key Capabilities

- **Study Assistant (LangGraph Workflow):** Multi-node stateful agent graph (`classify_intent → retrieve_notes → context_grounding → synthesize_answer`) with conditional routing, inline citations, follow-up prompts, and a collapsible execution trace per response.
- **Notes & Hybrid RAG:** Paste lecture notes or upload `.md` / `.txt` (and `.pdf` via FastAPI). Documents are chunked with overlap and queried via **hybrid BM25 + Cosine similarity** in the live Retrieval Sandbox.
- **Personalized AI Timetable:** Weights courses by syllabus weakness, exam proximity, and high-priority tasks, respects your peak focus window (Morning/Afternoon/Evening/Night), interleaves subjects with breaks, and pushes blocks directly to your Calendar.
- **Quiz Studio:** Generates MCQs directly from your indexed notes (or LLM JSON schema output when an API key is configured), grades instantly, shows note-backed explanations, and tracks attempts in Analytics.
- **Core Study Desk:** Course Shelf (full CRUD + exam dates + weak topics), drag-and-drop Kanban Task Board, interactive Calendar, Web-Audio Focus Clock (Pomodoro presets + automatic streak tracking), Learning Analytics heatmap, `⌘K` global search, and Paper Light / Late-Night Desk dark mode.
- **Dual-Mode Resilience:** Works seamlessly against the FastAPI server when running, **and** automatically falls back to a built-in browser RAG & workflow engine when deployed statically (e.g., Vercel).

## Project Structure

```text
study-planner/
├── src/
│   ├── components/
│   │   ├── layout/          # Editorial Sidebar, Topbar (⌘K search + theme), MainLayout
│   │   ├── ui/              # Paper-styled Button, Card, Badge, Dialog, Progress
│   │   └── MarkdownBlock.tsx
│   ├── lib/
│   │   ├── aiEngine.ts      # Client-side RAG (BM25+Cosine), workflow runner, timetable & quiz engines
│   │   └── api.ts           # FastAPI client with automatic offline fallback
│   ├── pages/               # Dashboard, Subjects, Planner, Calendar, Timer, Assistant,
│   │                        # NotesRAG, Timetable, QuizStudio, Analytics, Settings, Landing
│   ├── store/useStore.ts    # Persisted Zustand state with starter DBMS/OS/ML RAG notes
│   └── types/index.ts
└── backend/
    ├── app/
    │   ├── main.py          # FastAPI entrypoint, CORS, lifespan DB init, /api/health
    │   ├── config.py        # Environment config (PostgreSQL/SQLite, Gemini/OpenAI/Local)
    │   ├── database.py      # SQLAlchemy 2.0 engine & session dependency
    │   ├── models.py        # Relational ORM schema (subjects, tasks, sessions, notes, chunks, quizzes)
    │   ├── schemas.py       # Pydantic v2 request/response contracts
    │   ├── prompts.py       # Structured prompt engineering templates
    │   ├── services/
    │   │   ├── rag.py       # Recursive chunker + hashed embeddings + hybrid BM25/Cosine retrieval
    │   │   ├── llm.py       # Unified Gemini / OpenAI / grounded local synthesizer
    │   │   ├── agent_graph.py # LangGraph StateGraph workflow (+ fallback runner)
    │   │   └── planner.py   # Timetable & quiz generation workflows
    │   └── routers/         # desk.py, notes.py, ai.py
    ├── schema.sql           # PostgreSQL DDL (pgvector-ready)
    ├── docker-compose.yml   # pgvector PostgreSQL 16 + FastAPI
    ├── Dockerfile
    ├── requirements.txt
    └── .env.example
```

## Quick Start

### 1. Frontend (React + Vite)

```bash
npm install
npm run dev
```

Open `http://localhost:5173`. Everything works immediately with Local AI Engine + sample DBMS, OS, and RAG notes.

### 2. Backend (FastAPI + LangGraph + PostgreSQL)

**Option A — Docker Compose (PostgreSQL + pgvector + FastAPI):**

```bash
cd backend
cp .env.example .env
# Optional: add GEMINI_API_KEY or OPENAI_API_KEY in backend/.env
docker compose up --build
```

**Option B — Local Python venv (SQLite zero-config or your PostgreSQL URL):**

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --port 8000
```

Interactive OpenAPI docs: `http://localhost:8000/docs`. Once running, the frontend automatically detects the server and switches its status pill to **API Live**.

## PostgreSQL Integration

- Full DDL is in `backend/schema.sql`.
- Set `DATABASE_URL=postgresql+psycopg://user:pass@localhost:5432/studymate` in `backend/.env`.
- `note_chunks.embedding_json` stores vectors out of the box without extra extensions; swap it to `vector(768)` when enabling `CREATE EXTENSION vector;` on `pgvector/pgvector:pg16`.
