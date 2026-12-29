-- AI StudyMate — Multi-User PostgreSQL Relational Schema
-- Compatible with PostgreSQL 15+ (optional pgvector extension shown below).

CREATE EXTENSION IF NOT EXISTS pgcrypto;
-- Uncomment when using pgvector for dense vector search:
-- CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS users (
    id                VARCHAR(64) PRIMARY KEY,
    name              VARCHAR(120) NOT NULL,
    email             VARCHAR(255) NOT NULL UNIQUE,
    password_hash     VARCHAR(255) NOT NULL,
    role              VARCHAR(120) NOT NULL DEFAULT 'Student',
    daily_goal_hours  INTEGER NOT NULL DEFAULT 4 CHECK (daily_goal_hours BETWEEN 1 AND 16),
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

CREATE TABLE IF NOT EXISTS subjects (
    id              VARCHAR(64) PRIMARY KEY,
    user_id         VARCHAR(64) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name            VARCHAR(160) NOT NULL,
    code            VARCHAR(32) NOT NULL DEFAULT '',
    color           VARCHAR(24) NOT NULL DEFAULT '#B94A2C',
    progress        INTEGER NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
    total_hours     DOUBLE PRECISION NOT NULL DEFAULT 0,
    target_hours    DOUBLE PRECISION NOT NULL DEFAULT 30,
    exam_date       DATE,
    weak_topics     JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_subjects_user_id ON subjects(user_id);

CREATE TABLE IF NOT EXISTS tasks (
    id                  VARCHAR(64) PRIMARY KEY,
    user_id             VARCHAR(64) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title               VARCHAR(255) NOT NULL,
    subject_id          VARCHAR(64) REFERENCES subjects(id) ON DELETE CASCADE,
    due_date            DATE NOT NULL,
    priority            VARCHAR(16) NOT NULL CHECK (priority IN ('low', 'medium', 'high')),
    status              VARCHAR(24) NOT NULL CHECK (status IN ('todo', 'in-progress', 'done')),
    estimated_minutes   INTEGER,
    notes               TEXT,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tasks_user_id ON tasks(user_id);

CREATE TABLE IF NOT EXISTS study_sessions (
    id              VARCHAR(64) PRIMARY KEY,
    user_id         VARCHAR(64) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    subject_id      VARCHAR(64) REFERENCES subjects(id) ON DELETE SET NULL,
    start_time      TIMESTAMPTZ NOT NULL,
    duration_min    INTEGER NOT NULL CHECK (duration_min > 0),
    session_type    VARCHAR(16) NOT NULL DEFAULT 'work' CHECK (session_type IN ('work', 'break'))
);

CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON study_sessions(user_id);

CREATE TABLE IF NOT EXISTS note_documents (
    id              VARCHAR(64) PRIMARY KEY,
    user_id         VARCHAR(64) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title           VARCHAR(255) NOT NULL,
    subject_id      VARCHAR(64) REFERENCES subjects(id) ON DELETE SET NULL,
    content         TEXT NOT NULL,
    source_type     VARCHAR(16) NOT NULL DEFAULT 'pasted',
    file_name       VARCHAR(255),
    tags            JSONB NOT NULL DEFAULT '[]'::jsonb,
    chunk_count     INTEGER NOT NULL DEFAULT 0,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notes_user_id ON note_documents(user_id);

CREATE TABLE IF NOT EXISTS note_chunks (
    id              VARCHAR(96) PRIMARY KEY,
    note_id         VARCHAR(64) NOT NULL REFERENCES note_documents(id) ON DELETE CASCADE,
    chunk_index     INTEGER NOT NULL,
    content         TEXT NOT NULL,
    token_estimate  INTEGER NOT NULL DEFAULT 0,
    -- For pgvector deployment, replace with: embedding vector(768)
    embedding_json  JSONB NOT NULL DEFAULT '[]'::jsonb,
    UNIQUE (note_id, chunk_index)
);

CREATE INDEX IF NOT EXISTS idx_note_chunks_note_id ON note_chunks(note_id);

CREATE TABLE IF NOT EXISTS timetable_plans (
    id              VARCHAR(64) PRIMARY KEY,
    user_id         VARCHAR(64) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title           VARCHAR(255) NOT NULL,
    hours_per_day   DOUBLE PRECISION NOT NULL,
    peak_window     VARCHAR(24) NOT NULL,
    session_minutes INTEGER NOT NULL,
    rationale       TEXT NOT NULL,
    blocks_json     JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_timetables_user_id ON timetable_plans(user_id);

CREATE TABLE IF NOT EXISTS quizzes (
    id              VARCHAR(64) PRIMARY KEY,
    user_id         VARCHAR(64) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title           VARCHAR(255) NOT NULL,
    subject_id      VARCHAR(64) REFERENCES subjects(id) ON DELETE SET NULL,
    source_note_id  VARCHAR(64) REFERENCES note_documents(id) ON DELETE SET NULL,
    difficulty      VARCHAR(24) NOT NULL,
    questions_json  JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_quizzes_user_id ON quizzes(user_id);

CREATE TABLE IF NOT EXISTS quiz_attempts (
    id              VARCHAR(64) PRIMARY KEY,
    user_id         VARCHAR(64) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    quiz_id         VARCHAR(64) REFERENCES quizzes(id) ON DELETE SET NULL,
    quiz_title      VARCHAR(255) NOT NULL,
    subject_id      VARCHAR(64),
    score           INTEGER NOT NULL,
    total           INTEGER NOT NULL,
    percentage      INTEGER NOT NULL,
    answers_json    JSONB NOT NULL DEFAULT '[]'::jsonb,
    completed_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_quiz_attempts_user_id ON quiz_attempts(user_id);

CREATE TABLE IF NOT EXISTS chat_messages (
    id              VARCHAR(64) PRIMARY KEY,
    user_id         VARCHAR(64) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role            VARCHAR(16) NOT NULL CHECK (role IN ('user', 'assistant')),
    content         TEXT NOT NULL,
    intent          VARCHAR(32),
    citations_json  JSONB NOT NULL DEFAULT '[]'::jsonb,
    trace_json      JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_chat_messages_user_id ON chat_messages(user_id);
