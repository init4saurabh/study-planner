import type {
  AISettings,
  ChatMessage,
  DifficultyLevel,
  PeakWindow,
  Quiz,
  StudyNote,
  Subject,
  Task,
  TimetablePlan,
} from '@/types';
import {
  generatePersonalizedTimetable,
  generateQuizFromNotes,
  retrieveFromNotes,
  runLocalAssistantWorkflow,
} from './aiEngine';

export interface BackendHealth {
  online: boolean;
  database?: string;
  llmProvider?: string;
  langgraph?: boolean;
  latencyMs?: number;
}

function cleanBase(url: string): string {
  return (url || 'http://localhost:8000').replace(/\/+$/, '');
}

function authHeaders(token?: string | null, extra: Record<string, string> = {}): Record<string, string> {
  const headers: Record<string, string> = { ...extra };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

async function fetchWithTimeout(url: string, init: RequestInit = {}, timeoutMs = 2500): Promise<Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(id);
  }
}

export async function checkBackendHealth(backendUrl: string): Promise<BackendHealth> {
  const t0 = performance.now();
  try {
    const res = await fetchWithTimeout(`${cleanBase(backendUrl)}/api/health`, {}, 1800);
    if (!res.ok) return { online: false };
    const data = await res.json();
    return {
      online: true,
      database: data.database,
      llmProvider: data.llm_provider,
      langgraph: data.langgraph_enabled,
      latencyMs: Math.round(performance.now() - t0),
    };
  } catch {
    return { online: false };
  }
}

export async function uploadNoteFileToBackend(params: {
  file: File;
  title?: string;
  subjectId?: string;
  backendUrl: string;
  token: string;
}): Promise<{ id: string; title: string; content: string; fileName: string; chunkCount: number }> {
  const form = new FormData();
  form.append('file', params.file);
  if (params.title) form.append('title', params.title);
  if (params.subjectId) form.append('subject_id', params.subjectId);

  const res = await fetchWithTimeout(
    `${cleanBase(params.backendUrl)}/api/notes/upload`,
    {
      method: 'POST',
      headers: authHeaders(params.token),
      body: form,
    },
    12000
  );
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || `Upload failed (${res.status})`);
  }
  const data = await res.json();
  return {
    id: data.id,
    title: data.title,
    content: data.content,
    fileName: data.file_name || params.file.name,
    chunkCount: data.chunk_count,
  };
}

export async function fetchServerWorkspace(backendUrl: string, token: string): Promise<{
  subjects: Subject[];
  tasks: Task[];
  notes: StudyNote[];
} | null> {
  try {
    const headers = authHeaders(token);
    const [sRes, tRes, nRes] = await Promise.all([
      fetchWithTimeout(`${cleanBase(backendUrl)}/api/subjects`, { headers }),
      fetchWithTimeout(`${cleanBase(backendUrl)}/api/tasks`, { headers }),
      fetchWithTimeout(`${cleanBase(backendUrl)}/api/notes`, { headers }),
    ]);
    if (!sRes.ok || !tRes.ok || !nRes.ok) return null;
    const [sData, tData, nData] = await Promise.all([sRes.json(), tRes.json(), nRes.json()]);
    return {
      subjects: (sData ?? []).map((r: any) => ({
        id: r.id,
        name: r.name,
        code: r.code,
        color: r.color,
        progress: r.progress,
        totalHours: r.total_hours,
        targetHours: r.target_hours,
        examDate: r.exam_date ?? undefined,
        weakTopics: r.weak_topics ?? [],
      })),
      tasks: (tData ?? []).map((r: any) => ({
        id: r.id,
        title: r.title,
        subjectId: r.subject_id ?? '',
        dueDate: r.due_date,
        priority: r.priority,
        status: r.status,
        estimatedMinutes: r.estimated_minutes ?? undefined,
        notes: r.notes ?? undefined,
      })),
      notes: (nData ?? []).map((r: any) => ({
        id: r.id,
        title: r.title,
        subjectId: r.subject_id ?? '',
        content: r.content,
        sourceType: r.source_type ?? 'pasted',
        fileName: r.file_name ?? undefined,
        tags: r.tags ?? [],
        chunkCount: r.chunk_count ?? 1,
        createdAt: new Date().toISOString().split('T')[0],
      })),
    };
  } catch {
    return null;
  }
}

export async function syncCreateSubject(backendUrl: string, token: string | null, s: Subject) {
  if (!token) return;
  try {
    await fetchWithTimeout(`${cleanBase(backendUrl)}/api/subjects`, {
      method: 'POST',
      headers: authHeaders(token, { 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        id: s.id,
        name: s.name,
        code: s.code,
        color: s.color,
        progress: s.progress,
        total_hours: s.totalHours,
        target_hours: s.targetHours,
        exam_date: s.examDate ?? null,
        weak_topics: s.weakTopics ?? [],
      }),
    });
  } catch {
    // Non-blocking
  }
}

export async function syncDeleteSubject(backendUrl: string, token: string | null, id: string) {
  if (!token) return;
  try {
    await fetchWithTimeout(`${cleanBase(backendUrl)}/api/subjects/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: authHeaders(token),
    });
  } catch {
    // Non-blocking
  }
}

export async function syncCreateTask(backendUrl: string, token: string | null, t: Task) {
  if (!token) return;
  try {
    await fetchWithTimeout(`${cleanBase(backendUrl)}/api/tasks`, {
      method: 'POST',
      headers: authHeaders(token, { 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        id: t.id,
        title: t.title,
        subject_id: t.subjectId || null,
        due_date: t.dueDate,
        priority: t.priority,
        status: t.status,
        estimated_minutes: t.estimatedMinutes ?? null,
        notes: t.notes ?? null,
      }),
    });
  } catch {
    // Non-blocking
  }
}

export async function syncUpdateTask(backendUrl: string, token: string | null, id: string, patch: Partial<Task>) {
  if (!token) return;
  try {
    await fetchWithTimeout(`${cleanBase(backendUrl)}/api/tasks/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: authHeaders(token, { 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        title: patch.title,
        status: patch.status,
        priority: patch.priority,
        due_date: patch.dueDate,
      }),
    });
  } catch {
    // Non-blocking
  }
}

export async function syncDeleteTask(backendUrl: string, token: string | null, id: string) {
  if (!token) return;
  try {
    await fetchWithTimeout(`${cleanBase(backendUrl)}/api/tasks/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: authHeaders(token),
    });
  } catch {
    // Non-blocking
  }
}

export async function syncCreateNote(backendUrl: string, token: string | null, n: Omit<StudyNote, 'chunkCount'>) {
  if (!token) return;
  try {
    await fetchWithTimeout(`${cleanBase(backendUrl)}/api/notes`, {
      method: 'POST',
      headers: authHeaders(token, { 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        id: n.id,
        title: n.title,
        subject_id: n.subjectId || null,
        content: n.content,
        source_type: n.sourceType,
        file_name: n.fileName ?? null,
        tags: n.tags,
      }),
    });
  } catch {
    // Non-blocking
  }
}

export async function syncDeleteNote(backendUrl: string, token: string | null, id: string) {
  if (!token) return;
  try {
    await fetchWithTimeout(`${cleanBase(backendUrl)}/api/notes/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: authHeaders(token),
    });
  } catch {
    // Non-blocking
  }
}

export async function askAssistant(params: {
  prompt: string;
  notes: StudyNote[];
  subjects: Subject[];
  tasks: Task[];
  settings: AISettings;
  token?: string | null;
  subjectId?: string;
}): Promise<Omit<ChatMessage, 'id' | 'role' | 'timestamp'>> {
  const shouldTryBackend = params.settings.provider === 'auto';

  if (shouldTryBackend) {
    try {
      const res = await fetchWithTimeout(
        `${cleanBase(params.settings.backendUrl)}/api/assistant/chat`,
        {
          method: 'POST',
          headers: authHeaders(params.token, { 'Content-Type': 'application/json' }),
          body: JSON.stringify({
            message: params.prompt,
            subject_id: params.subjectId ?? null,
            top_k: params.settings.ragTopK,
            notes_context: params.notes.map((n) => ({
              id: n.id,
              title: n.title,
              subject_id: n.subjectId,
              content: n.content,
            })),
            subjects_context: params.subjects.map((s) => ({
              id: s.id,
              name: s.name,
              progress: s.progress,
            })),
            tasks_context: params.tasks.map((t) => ({
              title: t.title,
              priority: t.priority,
              status: t.status,
              due_date: t.dueDate,
            })),
          }),
        },
        4500
      );
      if (res.ok) {
        const data = await res.json();
        return {
          content: data.answer,
          intent: data.intent,
          citations: (data.citations ?? []).map((c: any) => ({
            noteId: c.note_id,
            noteTitle: c.note_title,
            chunkIndex: c.chunk_index,
            excerpt: c.excerpt,
            score: c.score,
          })),
          workflowTrace: (data.workflow_trace ?? []).map((w: any) => ({
            node: w.node,
            label: w.label,
            status: w.status,
            durationMs: w.duration_ms,
            detail: w.detail,
          })),
          followUps: data.follow_ups ?? [],
          engineMode: 'fastapi',
        };
      }
    } catch {
      // Seamless local engine fallback
    }
  }

  return runLocalAssistantWorkflow(params);
}

export async function generateTimetable(params: {
  subjects: Subject[];
  tasks: Task[];
  hoursPerDay: number;
  peakWindow: PeakWindow;
  sessionMinutes: number;
  includeWeekend: boolean;
  focusSubjectIds?: string[];
  settings: AISettings;
  token?: string | null;
}): Promise<{ plan: TimetablePlan; engine: 'fastapi' | 'local' }> {
  if (params.settings.provider === 'auto') {
    try {
      const res = await fetchWithTimeout(
        `${cleanBase(params.settings.backendUrl)}/api/timetable/generate`,
        {
          method: 'POST',
          headers: authHeaders(params.token, { 'Content-Type': 'application/json' }),
          body: JSON.stringify({
            hours_per_day: params.hoursPerDay,
            peak_window: params.peakWindow,
            session_minutes: params.sessionMinutes,
            include_weekend: params.includeWeekend,
            subjects: params.subjects
              .filter((s) => !params.focusSubjectIds?.length || params.focusSubjectIds.includes(s.id))
              .map((s) => ({
                id: s.id,
                name: s.name,
                code: s.code,
                color: s.color,
                progress: s.progress,
                exam_date: s.examDate ?? null,
                weak_topics: s.weakTopics ?? [],
              })),
            tasks: params.tasks.map((t) => ({
              title: t.title,
              subject_id: t.subjectId,
              priority: t.priority,
              status: t.status,
            })),
          }),
        },
        4000
      );
      if (res.ok) {
        const data = await res.json();
        return {
          engine: 'fastapi',
          plan: {
            id: data.id,
            title: data.title,
            createdAt: data.created_at,
            hoursPerDay: data.hours_per_day,
            peakWindow: data.peak_window,
            sessionMinutes: data.session_minutes,
            rationale: data.rationale,
            blocks: (data.blocks ?? []).map((b: any) => ({
              id: b.id,
              day: b.day,
              startTime: b.start_time,
              endTime: b.end_time,
              subjectId: b.subject_id,
              subjectName: b.subject_name,
              topic: b.topic,
              method: b.method,
              priority: b.priority,
              color: b.color,
            })),
            workflowTrace: (data.workflow_trace ?? []).map((w: any) => ({
              node: w.node,
              label: w.label,
              status: w.status,
              durationMs: w.duration_ms,
              detail: w.detail,
            })),
          },
        };
      }
    } catch {
      // Fallback to local generator
    }
  }

  return {
    engine: 'local',
    plan: generatePersonalizedTimetable(params),
  };
}

export async function createQuiz(params: {
  notes: StudyNote[];
  subjects: Subject[];
  subjectId: string;
  sourceNoteId?: string;
  difficulty: DifficultyLevel;
  questionCount: number;
  settings: AISettings;
  token?: string | null;
}): Promise<{ quiz: Quiz; engine: 'fastapi' | 'local' }> {
  if (params.settings.provider === 'auto') {
    try {
      const targetNotes = params.sourceNoteId
        ? params.notes.filter((n) => n.id === params.sourceNoteId)
        : params.notes.filter((n) => n.subjectId === params.subjectId);
      const subject = params.subjects.find((s) => s.id === params.subjectId);

      const res = await fetchWithTimeout(
        `${cleanBase(params.settings.backendUrl)}/api/quizzes/generate`,
        {
          method: 'POST',
          headers: authHeaders(params.token, { 'Content-Type': 'application/json' }),
          body: JSON.stringify({
            subject_id: params.subjectId,
            subject_name: subject?.name ?? 'General',
            source_note_id: params.sourceNoteId ?? null,
            difficulty: params.difficulty,
            question_count: params.questionCount,
            notes_context: targetNotes.map((n) => ({ title: n.title, content: n.content })),
          }),
        },
        4500
      );
      if (res.ok) {
        const data = await res.json();
        return {
          engine: 'fastapi',
          quiz: {
            id: data.id,
            title: data.title,
            subjectId: data.subject_id,
            createdAt: data.created_at,
            difficulty: data.difficulty,
            sourceNoteId: data.source_note_id ?? undefined,
            questions: (data.questions ?? []).map((q: any) => ({
              id: q.id,
              question: q.question,
              options: q.options,
              correctIndex: q.correct_index,
              explanation: q.explanation,
              sourceNoteTitle: q.source_note_title ?? undefined,
              difficulty: q.difficulty,
            })),
          },
        };
      }
    } catch {
      // Fallback to local generator
    }
  }

  return {
    engine: 'local',
    quiz: generateQuizFromNotes(params),
  };
}

export { retrieveFromNotes };
