import type {
  AISettings,
  ChatMessage,
  Citation,
  DifficultyLevel,
  PeakWindow,
  Quiz,
  QuizQuestion,
  StudyNote,
  Subject,
  Task,
  TimetableBlock,
  TimetablePlan,
  WorkflowStepTrace,
} from '@/types';

const STOP_WORDS = new Set([
  'the', 'is', 'in', 'at', 'of', 'a', 'an', 'and', 'or', 'to', 'for', 'on', 'with',
  'by', 'from', 'as', 'that', 'this', 'it', 'be', 'are', 'was', 'were', 'been',
  'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'can', 'could',
  'should', 'may', 'might', 'what', 'which', 'who', 'whom', 'how', 'when', 'where',
  'why', 'about', 'into', 'than', 'then', 'so', 'such', 'if', 'not', 'no', 'but',
  'we', 'you', 'they', 'he', 'she', 'our', 'your', 'their', 'my', 'me', 'us', 'them',
  'also', 'very', 'more', 'most', 'some', 'any', 'each', 'every', 'all', 'both',
  'tell', 'explain', 'give', 'please', 'help', 'notes', 'note', 'study',
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 1 && !STOP_WORDS.has(t));
}

function estimateTokens(text: string): number {
  return Math.max(1, Math.ceil(text.trim().split(/\s+/).length * 1.3));
}

/**
 * Recursive paragraph + sentence aware text chunker with overlap.
 */
export function chunkText(text: string, chunkSize = 480, overlap = 80): string[] {
  const clean = text.replace(/\r\n/g, '\n').trim();
  if (!clean) return [];
  if (clean.length <= chunkSize) return [clean];

  const paragraphs = clean.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  const chunks: string[] = [];
  let buffer = '';

  const flushBuffer = () => {
    if (buffer.trim()) {
      chunks.push(buffer.trim());
    }
  };

  for (const para of paragraphs) {
    if ((buffer + '\n\n' + para).trim().length <= chunkSize) {
      buffer = buffer ? `${buffer}\n\n${para}` : para;
      continue;
    }

    flushBuffer();
    if (para.length <= chunkSize) {
      const tail = buffer.slice(Math.max(0, buffer.length - overlap)).trim();
      buffer = tail && tail.length < para.length ? `${tail}\n${para}` : para;
    } else {
      const sentences = para.match(/[^.!?]+[.!?]+|[^.!?]+$/g) ?? [para];
      let sub = '';
      for (const s of sentences) {
        if ((sub + ' ' + s).trim().length <= chunkSize) {
          sub = sub ? `${sub} ${s.trim()}` : s.trim();
        } else {
          if (sub.trim()) chunks.push(sub.trim());
          sub = s.trim();
        }
      }
      if (sub.trim()) buffer = sub.trim();
      else buffer = '';
    }
  }

  flushBuffer();
  return chunks;
}

/**
 * Real Hybrid RAG Retrieval (TF-IDF Cosine + BM25-style length-normalized term overlap).
 */
export function retrieveFromNotes(
  query: string,
  notes: StudyNote[],
  options: { topK?: number; chunkSize?: number; subjectId?: string } = {}
): Citation[] {
  const topK = options.topK ?? 4;
  const chunkSize = options.chunkSize ?? 480;

  const filteredNotes = options.subjectId
    ? notes.filter((n) => n.subjectId === options.subjectId)
    : notes;

  if (filteredNotes.length === 0) return [];

  const docs: { noteId: string; noteTitle: string; chunkIndex: number; text: string; tokens: string[] }[] = [];
  for (const note of filteredNotes) {
    const pieces = chunkText(note.content, chunkSize, 80);
    pieces.forEach((piece, idx) => {
      docs.push({
        noteId: note.id,
        noteTitle: note.title,
        chunkIndex: idx + 1,
        text: piece,
        tokens: tokenize(`${note.title} ${note.tags.join(' ')} ${piece}`),
      });
    });
  }

  if (docs.length === 0) return [];

  const queryTokens = tokenize(query);
  if (queryTokens.length === 0) return [];

  const df = new Map<string, number>();
  let totalLen = 0;
  for (const doc of docs) {
    totalLen += doc.tokens.length;
    const unique = new Set(doc.tokens);
    unique.forEach((term) => df.set(term, (df.get(term) ?? 0) + 1));
  }
  const avgLen = Math.max(1, totalLen / docs.length);
  const N = docs.length;

  const idf = (term: string) => {
    const count = df.get(term) ?? 0;
    return Math.log(1 + (N - count + 0.5) / (count + 0.5));
  };

  const k1 = 1.4;
  const b = 0.72;
  const qLower = query.toLowerCase();

  const scored = docs.map((doc) => {
    const tf = new Map<string, number>();
    for (const t of doc.tokens) tf.set(t, (tf.get(t) ?? 0) + 1);

    let bm25 = 0;
    let dot = 0;
    let docNorm = 0;
    let qNorm = 0;

    tf.forEach((count) => {
      docNorm += count * count;
    });

    for (const qt of queryTokens) {
      const f = tf.get(qt) ?? 0;
      const w = idf(qt);
      qNorm += w * w;
      if (f > 0) {
        bm25 += (w * f * (k1 + 1)) / (f + k1 * (1 - b + (b * doc.tokens.length) / avgLen));
        dot += f * w;
      } else {
        // Substring / prefix bonus for technical abbreviations (e.g. "bcnf", "acid", "bfs")
        const prefixHit = doc.tokens.some((dt) => dt.startsWith(qt) || (qt.length > 3 && dt.includes(qt)));
        if (prefixHit) {
          bm25 += w * 0.45;
          dot += 0.45 * w;
        }
      }
    }

    const cosine = docNorm > 0 && qNorm > 0 ? dot / (Math.sqrt(docNorm) * Math.sqrt(qNorm)) : 0;
    const phraseBonus = doc.text.toLowerCase().includes(qLower) && qLower.length > 4 ? 0.25 : 0;
    const rawScore = bm25 * 0.22 + cosine * 0.7 + phraseBonus;
    return { doc, rawScore };
  });

  const maxScore = Math.max(...scored.map((s) => s.rawScore), 0.0001);

  return scored
    .filter((s) => s.rawScore > 0.05)
    .sort((a, b2) => b2.rawScore - a.rawScore)
    .slice(0, topK)
    .map((s) => ({
      noteId: s.doc.noteId,
      noteTitle: s.doc.noteTitle,
      chunkIndex: s.doc.chunkIndex,
      excerpt: s.doc.text.length > 320 ? `${s.doc.text.slice(0, 317).trim()}…` : s.doc.text,
      score: Math.min(0.98, Math.max(0.18, Number((s.rawScore / Math.max(maxScore, 0.75)).toFixed(2)))),
    }));
}

export function classifyIntent(
  prompt: string
): 'rag_qa' | 'timetable_plan' | 'quiz_gen' | 'study_coach' | 'general_qa' {
  const p = prompt.toLowerCase();
  if (/timetable|schedule|plan my week|study plan|routine|time table|slot/.test(p)) {
    return 'timetable_plan';
  }
  if (/quiz|mcq|test me|practice question|mock test|flashcard/.test(p)) {
    return 'quiz_gen';
  }
  if (/burnout|procrastinat|focus|motivat|pomodoro|revision strategy|how should i study|priorit|behind/.test(p)) {
    return 'study_coach';
  }
  if (/note|summary|summarize|explain|what is|define|difference between|compare|acidity|normal|deadlock|bfs|dfs|tree|graph|theorem|formula|law/.test(p)) {
    return 'rag_qa';
  }
  return 'general_qa';
}

function extractKeySentences(citations: Citation[], query: string, maxSentences = 5): string[] {
  const qTokens = new Set(tokenize(query));
  const candidates: { sentence: string; score: number; ref: string }[] = [];

  for (const c of citations) {
    const sentences = c.excerpt
      .replace(/\n+/g, ' ')
      .match(/[^.!?]+[.!?]+|[^.!?]+$/g) ?? [c.excerpt];
    for (const s of sentences) {
      const clean = s.trim();
      if (clean.length < 22) continue;
      const st = tokenize(clean);
      const overlap = st.filter((t) => qTokens.has(t)).length;
      const score = overlap * 2 + c.score * 1.5;
      candidates.push({
        sentence: clean,
        score,
        ref: `[${c.noteTitle} · §${c.chunkIndex}]`,
      });
    }
  }

  return candidates
    .sort((a, b) => b.score - a.score)
    .slice(0, maxSentences)
    .map((x) => `${x.sentence} \`${x.ref}\``);
}

/**
 * Optional direct LLM call (Gemini or OpenAI) when the user explicitly provides an API key in Settings.
 */
async function callExternalLLM(
  settings: AISettings,
  systemPrompt: string,
  userPrompt: string
): Promise<string | null> {
  if (!settings.apiKey.trim()) return null;

  if (settings.provider === 'gemini') {
    const model = settings.model || 'gemini-2.5-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(settings.apiKey.trim())}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: { temperature: 0.4, maxOutputTokens: 900 },
      }),
    });
    if (!res.ok) throw new Error(`Gemini API error (${res.status})`);
    const data = await res.json();
    return data?.candidates?.[0]?.content?.parts?.[0]?.text ?? null;
  }

  if (settings.provider === 'openai') {
    const model = settings.model || 'gpt-4o-mini';
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${settings.apiKey.trim()}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.4,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }),
    });
    if (!res.ok) throw new Error(`OpenAI API error (${res.status})`);
    const data = await res.json();
    return data?.choices?.[0]?.message?.content ?? null;
  }

  return null;
}

/**
 * Local 5-node LangGraph-equivalent execution pipeline.
 * Runs cleanly offline/in-browser with authentic RAG retrieval and execution trace.
 */
export async function runLocalAssistantWorkflow(params: {
  prompt: string;
  notes: StudyNote[];
  subjects: Subject[];
  tasks: Task[];
  settings: AISettings;
  subjectId?: string;
}): Promise<Omit<ChatMessage, 'id' | 'role' | 'timestamp'>> {
  const trace: WorkflowStepTrace[] = [];
  const t0 = performance.now();

  // Node 1: Intent router
  const intent = classifyIntent(params.prompt);
  trace.push({
    node: 'classify_intent',
    label: 'Intent Router',
    status: 'completed',
    durationMs: Math.max(1, Math.round(performance.now() - t0)),
    detail: `Routed query to "${intent}" branch.`,
  });

  // Node 2: RAG Note Retriever
  const t1 = performance.now();
  const shouldRetrieve =
    intent === 'rag_qa' || intent === 'quiz_gen' || intent === 'general_qa' || intent === 'study_coach';
  const citations = shouldRetrieve
    ? retrieveFromNotes(params.prompt, params.notes, {
        topK: params.settings.ragTopK,
        chunkSize: params.settings.chunkSize,
        subjectId: params.subjectId,
      })
    : [];
  trace.push({
    node: 'retrieve_notes',
    label: 'Hybrid RAG Retrieval',
    status: shouldRetrieve ? 'completed' : 'skipped',
    durationMs: Math.max(1, Math.round(performance.now() - t1)),
    detail: shouldRetrieve
      ? `Scored ${params.notes.length} note(s); matched ${citations.length} relevant chunk(s).`
      : 'Skipped retrieval for schedule-only request.',
  });

  // Node 3: Domain tool node
  const t2 = performance.now();
  const pendingHigh = params.tasks.filter((t) => t.status !== 'done' && t.priority === 'high');
  const lowestSubject = [...params.subjects].sort((a, b) => a.progress - b.progress)[0];
  trace.push({
    node:
      intent === 'timetable_plan'
        ? 'plan_timetable'
        : intent === 'quiz_gen'
          ? 'generate_quiz'
          : 'context_grounding',
    label:
      intent === 'timetable_plan'
        ? 'Scheduler Context'
        : intent === 'quiz_gen'
          ? 'Quiz Concept Extractor'
          : 'Context Grounding',
    status: 'completed',
    durationMs: Math.max(1, Math.round(performance.now() - t2)),
    detail:
      intent === 'timetable_plan'
        ? `Loaded ${params.subjects.length} subject(s) & ${pendingHigh.length} urgent task(s).`
        : `Assembled ${citations.length} citation(s) and progress metrics.`,
  });

  // Node 4: Synthesize via optional external LLM OR local grounded engine
  const t3 = performance.now();
  let engineMode: 'local' | 'gemini' | 'openai' = 'local';
  let content = '';

  const contextBlock = citations.length
    ? citations
        .map((c) => `[${c.noteTitle} · §${c.chunkIndex} (score ${c.score})]: ${c.excerpt}`)
        .join('\n\n')
    : 'No directly matching note chunks found.';

  const systemPrompt = [
    'You are AI StudyMate, a sharp, concise academic tutor.',
    'Ground factual answers strictly in the retrieved student notes when provided, citing [Note Title · §Chunk].',
    'Never sound robotic or overly verbose. Structure with crisp headings or bullet points.',
  ].join(' ');

  if ((params.settings.provider === 'gemini' || params.settings.provider === 'openai') && params.settings.apiKey.trim()) {
    try {
      const llmReply = await callExternalLLM(
        params.settings,
        systemPrompt,
        `Student question: ${params.prompt}\n\nRetrieved study notes:\n${contextBlock}\n\nActive subjects: ${params.subjects
          .map((s) => `${s.name} (${s.progress}%)`)
          .join(', ')}`
      );
      if (llmReply) {
        content = llmReply;
        engineMode = params.settings.provider;
      }
    } catch {
      // Gracefully fall back to local engine
    }
  }

  if (!content) {
    if (intent === 'timetable_plan') {
      const focusSubject = lowestSubject?.name ?? 'your priority course';
      const urgentList = pendingHigh.slice(0, 3).map((t) => `• **${t.title}** (due ${t.dueDate})`).join('\n');
      content = [
        `### Recommended Study Split`,
        `Based on your current progress, prioritize **${focusSubject}** first (${lowestSubject?.progress ?? 0}% complete) before switching to maintenance review.`,
        urgentList ? `\n**High-priority tasks to block first:**\n${urgentList}` : '',
        `\n**Suggested daily cadence:**`,
        `• **Block 1 (50 min):** Deep work on hardest weak topic — phone away, active problem solving.`,
        `• **Break (10 min):** Step away from the screen.`,
        `• **Block 2 (40 min):** Active recall / flashcards from notes.`,
        `• **Block 3 (30 min):** 5–8 quiz questions to verify retention.`,
        `\nOpen the **Timetable** tab to generate a full 7-day plan tailored to your peak focus window and push blocks directly to your Calendar.`,
      ].filter(Boolean).join('\n');
    } else if (intent === 'quiz_gen') {
      const matched = citations[0];
      if (matched) {
        const previewQuiz = generateQuizFromNotes({
          notes: params.notes,
          subjects: params.subjects,
          subjectId: params.subjectId ?? params.subjects[0]?.id ?? '1',
          sourceNoteId: matched.noteId,
          difficulty: 'intermediate',
          questionCount: 3,
        });
        content = [
          `### Quick Practice Check — *${matched.noteTitle}*`,
          ...previewQuiz.questions.map(
            (q, i) =>
              `**Q${i + 1}.** ${q.question}\n${q.options.map((o, idx) => `   ${String.fromCharCode(65 + idx)}) ${o}`).join('\n')}`
          ),
          `\nHead to **Quiz Studio** to take the full interactive graded quiz with explanations and score tracking.`,
        ].join('\n\n');
      } else {
        content = `I couldn't find matching notes for that topic yet. Paste or upload your lecture notes in **Notes & RAG**, or open **Quiz Studio** to generate a curated quiz by subject.`;
      }
    } else if (citations.length > 0) {
      const keyLines = extractKeySentences(citations, params.prompt, 4);
      const primaryRef = citations[0];
      content = [
        `### Answer from your notes`,
        keyLines.length > 0
          ? keyLines.map((line) => `• ${line}`).join('\n')
          : `${primaryRef.excerpt} \`[${primaryRef.noteTitle} · §${primaryRef.chunkIndex}]\``,
        `\n**Top source matched:** *${primaryRef.noteTitle}* (relevance ${(primaryRef.score * 100).toFixed(0)}%) — inspect all retrieved excerpts below.`,
      ].join('\n\n');
    } else if (intent === 'study_coach') {
      const done = params.tasks.filter((t) => t.status === 'done').length;
      content = [
        `### Study Strategy Check-in`,
        `You've completed **${done}/${params.tasks.length}** tasks${lowestSubject ? `, and **${lowestSubject.name}** currently needs the most attention (${lowestSubject.progress}%)` : ''}.`,
        `1. **Rule of 1**: Pick the single hardest unfinished task and commit to just 15 minutes to break inertia.`,
        `2. **Active recall over rereading**: Close your notes and write 3 bullet points from memory before checking.`,
        `3. **Interleave subjects**: Avoid 4-hour single-topic marathons; switch after 90 minutes to boost retrieval.`,
        `4. **End with a 5-question check**: Use **Quiz Studio** to convert passive notes into memory cues.`,
      ].join('\n\n');
    } else {
      content = [
        `I searched your indexed notes (**${params.notes.length} document${params.notes.length === 1 ? '' : 's'}**) and didn't find a strong direct match for *"${params.prompt}"*.`,
        `**What you can do next:**`,
        `• Paste or upload the relevant chapter notes in **Notes & RAG** for grounded cited answers.`,
        `• Configure a **Gemini** or **OpenAI** API key (or run the included **FastAPI backend**) for open-domain LLM Q&A.`,
        `• Ask about your current subjects: ${params.subjects.map((s) => `*${s.name}*`).join(', ') || 'add a subject first'}.`,
      ].join('\n\n');
    }
  }

  trace.push({
    node: 'synthesize_answer',
    label: engineMode === 'local' ? 'Grounded Synthesizer' : `LLM (${engineMode})`,
    status: 'completed',
    durationMs: Math.max(1, Math.round(performance.now() - t3)),
    detail: `Generated response (${estimateTokens(content)} est. tokens) with ${citations.length} citation(s).`,
  });

  const followUps =
    citations.length > 0
      ? [
          `Quiz me on ${citations[0].noteTitle}`,
          `Summarize the key takeaways from ${citations[0].noteTitle}`,
          `Build a study timetable focusing on my weakest subject`,
        ]
      : [
          `Plan my study timetable for this week`,
          `How should I prioritize my pending tasks?`,
          `Explain BCNF vs 3NF from my DBMS notes`,
        ];

  return {
    content,
    intent,
    citations,
    workflowTrace: trace,
    followUps,
    engineMode,
  };
}

/**
 * Constraint-aware AI Timetable Generator (mirrors backend FastAPI workflow).
 */
export function generatePersonalizedTimetable(params: {
  subjects: Subject[];
  tasks: Task[];
  hoursPerDay: number;
  peakWindow: PeakWindow;
  sessionMinutes: number;
  includeWeekend: boolean;
  focusSubjectIds?: string[];
}): TimetablePlan {
  const t0 = performance.now();
  const days = params.includeWeekend
    ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
    : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

  const activeSubjects = (
    params.focusSubjectIds && params.focusSubjectIds.length > 0
      ? params.subjects.filter((s) => params.focusSubjectIds!.includes(s.id))
      : params.subjects
  ).slice();

  if (activeSubjects.length === 0) {
    return {
      id: `tt-${Date.now()}`,
      title: 'Empty Timetable',
      createdAt: new Date().toISOString(),
      hoursPerDay: params.hoursPerDay,
      peakWindow: params.peakWindow,
      sessionMinutes: params.sessionMinutes,
      rationale: 'Add at least one subject on the Course Shelf to generate a schedule.',
      blocks: [],
    };
  }

  // Weight subjects inversely by progress + urgency of exam date & open tasks
  const weighted = activeSubjects.map((subj) => {
    const openHigh = params.tasks.filter(
      (t) => t.subjectId === subj.id && t.status !== 'done' && t.priority === 'high'
    ).length;
    const daysToExam = subj.examDate
      ? Math.max(1, Math.ceil((new Date(subj.examDate).getTime() - Date.now()) / 86400000))
      : 30;
    const urgencyBoost = daysToExam <= 7 ? 3.0 : daysToExam <= 14 ? 2.0 : 1.0;
    const weakness = Math.max(0.25, (100 - subj.progress) / 100);
    const weight = weakness * 2.2 + urgencyBoost + openHigh * 0.7;
    return { subj, weight };
  });

  weighted.sort((a, b) => b.weight - a.weight);

  const startHourByWindow: Record<PeakWindow, number> = {
    morning: 7,
    afternoon: 13,
    evening: 17,
    night: 20,
  };

  const methods: TimetableBlock['method'][] = [
    'Deep Work',
    'Active Recall',
    'Pomodoro',
    'Spaced Revision',
    'Mock Practice',
  ];

  const blocks: TimetableBlock[] = [];
  const totalSlotsPerDay = Math.max(1, Math.floor((params.hoursPerDay * 60) / (params.sessionMinutes + 10)));

  const formatHHMM = (totalMins: number) => {
    const norm = ((totalMins % 1440) + 1440) % 1440;
    const h = Math.floor(norm / 60);
    const m = norm % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  };

  // Build weighted rotation pool
  const pool: Subject[] = [];
  weighted.forEach(({ subj, weight }) => {
    const reps = Math.max(1, Math.round(weight * 2));
    for (let i = 0; i < reps; i++) pool.push(subj);
  });

  let cursor = 0;
  days.forEach((day, dIdx) => {
    let currentMin = startHourByWindow[params.peakWindow] * 60;
    const usedToday = new Set<string>();

    for (let slot = 0; slot < totalSlotsPerDay; slot++) {
      // Interleave subjects so consecutive slots differ when possible
      let chosen = pool[cursor % pool.length];
      let attempts = 0;
      while (usedToday.has(chosen.id) && attempts < pool.length && pool.length > 1) {
        cursor += 1;
        chosen = pool[cursor % pool.length];
        attempts += 1;
      }
      cursor += 1;
      usedToday.add(chosen.id);

      const weakTopic =
        chosen.weakTopics && chosen.weakTopics.length > 0
          ? chosen.weakTopics[(dIdx + slot) % chosen.weakTopics.length]
          : undefined;
      const openTask = params.tasks.find(
        (t) => t.subjectId === chosen.id && t.status !== 'done'
      );

      const method =
        dIdx === days.length - 1
          ? 'Mock Practice'
          : slot === 0
            ? 'Deep Work'
            : methods[(dIdx + slot) % methods.length];

      const topic =
        method === 'Mock Practice'
          ? `${chosen.code || chosen.name} Timed Quiz & Review`
          : weakTopic
            ? weakTopic
            : openTask
              ? openTask.title
              : `Core Concepts — ${chosen.name}`;

      const startTime = formatHHMM(currentMin);
      const endTime = formatHHMM(currentMin + params.sessionMinutes);
      currentMin += params.sessionMinutes + 15; // Built-in break

      blocks.push({
        id: `blk-${dIdx}-${slot}-${Date.now()}`,
        day,
        startTime,
        endTime,
        subjectId: chosen.id,
        subjectName: chosen.name,
        topic,
        method,
        priority: weighted.find((w) => w.subj.id === chosen.id)?.weight! > 3.2 ? 'high' : slot === 0 ? 'high' : 'medium',
        color: chosen.color,
      });
    }
  });

  const topNames = weighted.slice(0, 2).map((w) => w.subj.name).join(' and ');
  const trace: WorkflowStepTrace[] = [
    {
      node: 'analyze_load',
      label: 'Progress & Urgency Scorer',
      status: 'completed',
      durationMs: 2,
      detail: `Weighted ${weighted.length} subject(s); highest load on ${topNames}.`,
    },
    {
      node: 'allocate_slots',
      label: 'Interleaved Slot Allocator',
      status: 'completed',
      durationMs: Math.max(1, Math.round(performance.now() - t0)),
      detail: `Scheduled ${blocks.length} focus block(s) across ${days.length} day(s) with 15m recovery breaks.`,
    },
    {
      node: 'assign_methods',
      label: 'Active Recall Sequencer',
      status: 'completed',
      durationMs: 1,
      detail: `Peak "${params.peakWindow}" slot locked for Deep Work; final day reserved for Mock Practice.`,
    },
  ];

  return {
    id: `tt-${Date.now()}`,
    title: `${days.length}-Day ${params.peakWindow.charAt(0).toUpperCase() + params.peakWindow.slice(1)} Study Plan`,
    createdAt: new Date().toISOString(),
    hoursPerDay: params.hoursPerDay,
    peakWindow: params.peakWindow,
    sessionMinutes: params.sessionMinutes,
    rationale: `Prioritizes ${topNames} using inverse progress weighting, exam proximity, and open high-priority tasks. Each ${params.sessionMinutes}-minute block includes a 15-minute reset break and alternates subjects to improve memory retention.`,
    blocks,
    workflowTrace: trace,
  };
}

/**
 * Generates real interactive quizzes parsed from the student's actual uploaded/pasted notes
 * (with fallback curated academic question banks so every subject works seamlessly).
 */
export function generateQuizFromNotes(params: {
  notes: StudyNote[];
  subjects: Subject[];
  subjectId: string;
  sourceNoteId?: string;
  difficulty: DifficultyLevel;
  questionCount?: number;
}): Quiz {
  const count = params.questionCount ?? 5;
  const targetNotes = params.sourceNoteId
    ? params.notes.filter((n) => n.id === params.sourceNoteId)
    : params.notes.filter((n) => n.subjectId === params.subjectId);

  const subject = params.subjects.find((s) => s.id === params.subjectId);
  const questions: QuizQuestion[] = [];

  // Extract factual statements containing definitions ("is", "are", "means", "refers to", "ensures", "uses")
  const factPool: { subjectTerm: string; definition: string; noteTitle: string; raw: string }[] = [];
  for (const note of targetNotes) {
    const sentences = note.content
      .replace(/[#*`]/g, '')
      .split(/(?<=[.!?])\s+|\n+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 30 && s.length <= 240);

    for (const sentence of sentences) {
      const colonMatch = sentence.match(/^([A-Z][A-Za-z0-9\s/()&-]{2,42}):\s+(.{20,})$/);
      if (colonMatch) {
        factPool.push({
          subjectTerm: colonMatch[1].trim(),
          definition: colonMatch[2].trim().replace(/\.$/, ''),
          noteTitle: note.title,
          raw: sentence,
        });
        continue;
      }
      const defMatch = sentence.match(
        /^([A-Za-z0-9\s/()-]{3,38}?)\s+(?:is|are|refers to|means|ensures|guarantees|eliminates|prevents)\s+(.{18,})$/i
      );
      if (defMatch && defMatch[1].split(' ').length <= 5) {
        factPool.push({
          subjectTerm: defMatch[1].trim(),
          definition: defMatch[2].trim().replace(/\.$/, ''),
          noteTitle: note.title,
          raw: sentence,
        });
      }
    }
  }

  // Deduplicate terms
  const uniqueFacts = factPool.filter(
    (f, idx, arr) =>
      arr.findIndex((x) => x.subjectTerm.toLowerCase() === f.subjectTerm.toLowerCase()) === idx
  );

  const allTerms = uniqueFacts.map((f) => f.subjectTerm);
  const fallbackDistractors = [
    'Heap Allocation',
    'Round-Robin Scheduling',
    'Serializability',
    'Spatial Locality',
    'Functional Dependency',
    'Deadlock Prevention',
    'B-Tree Indexing',
    'Virtual Paging',
  ];

  uniqueFacts.slice(0, count).forEach((fact, idx) => {
    const distractors = allTerms
      .filter((t) => t.toLowerCase() !== fact.subjectTerm.toLowerCase())
      .slice(0, 3);
    let dCursor = 0;
    while (distractors.length < 3) {
      const cand = fallbackDistractors[(idx + dCursor) % fallbackDistractors.length];
      if (!distractors.includes(cand) && cand.toLowerCase() !== fact.subjectTerm.toLowerCase()) {
        distractors.push(cand);
      }
      dCursor += 1;
    }

    const correctPos = idx % 4;
    const options = [...distractors];
    options.splice(correctPos, 0, fact.subjectTerm);

    questions.push({
      id: `q-${Date.now()}-${idx}`,
      question: `According to "${fact.noteTitle}", which concept ${fact.raw.includes(':') ? 'matches this description' : 'is defined as follows'}: "${fact.definition}"?`,
      options,
      correctIndex: correctPos,
      explanation: `Source note "${fact.noteTitle}": ${fact.raw}`,
      sourceNoteTitle: fact.noteTitle,
      difficulty: params.difficulty,
    });
  });

  // Top up with curated CS/academic questions if notes had fewer extractable definitions
  const curatedBank: QuizQuestion[] = [
    {
      id: `q-bank-1-${Date.now()}`,
      question: 'Which normal form eliminates transitive dependencies of non-prime attributes on candidate keys?',
      options: ['1NF', '2NF', '3NF', 'Unnormalized Form'],
      correctIndex: 2,
      explanation: 'Third Normal Form (3NF) removes transitive dependencies so non-prime attributes depend directly on a superkey.',
      difficulty: 'intermediate',
    },
    {
      id: `q-bank-2-${Date.now()}`,
      question: 'In ACID transactions, which property ensures partial updates are rolled back if a failure occurs mid-transaction?',
      options: ['Atomicity', 'Consistency', 'Isolation', 'Durability'],
      correctIndex: 0,
      explanation: 'Atomicity enforces an "all-or-nothing" execution boundary for every database transaction.',
      difficulty: 'beginner',
    },
    {
      id: `q-bank-3-${Date.now()}`,
      question: 'Which of the four Coffman conditions for deadlock is violated by forcing processes to request resources in ascending global order?',
      options: ['Mutual Exclusion', 'Hold and Wait', 'No Preemption', 'Circular Wait'],
      correctIndex: 3,
      explanation: 'Imposing a strict global ordering breaks the cycle in the resource allocation graph, eliminating Circular Wait.',
      difficulty: 'advanced',
    },
    {
      id: `q-bank-4-${Date.now()}`,
      question: 'Which graph traversal algorithm guarantees the shortest path in an unweighted graph?',
      options: ['Depth-First Search (DFS)', 'Breadth-First Search (BFS)', 'Kruskal’s Algorithm', 'Topological Sort'],
      correctIndex: 1,
      explanation: 'BFS explores vertices level by level, so the first time it reaches a target vertex is guaranteed to use the fewest edges.',
      difficulty: 'beginner',
    },
    {
      id: `q-bank-5-${Date.now()}`,
      question: 'What is the time complexity of looking up a key in a balanced B+ tree with N entries?',
      options: ['O(1)', 'O(log N)', 'O(N)', 'O(N log N)'],
      correctIndex: 1,
      explanation: 'A balanced B+ tree maintains logarithmic height proportional to log_M(N), giving O(log N) search.',
      difficulty: 'intermediate',
    },
  ];

  let bankIdx = 0;
  while (questions.length < count && bankIdx < curatedBank.length) {
    questions.push(curatedBank[bankIdx]);
    bankIdx += 1;
  }

  return {
    id: `quiz-${Date.now()}`,
    title:
      params.sourceNoteId && targetNotes[0]
        ? `${targetNotes[0].title} — Recall Check`
        : `${subject?.name ?? 'General'} Practice Quiz`,
    subjectId: params.subjectId,
    createdAt: new Date().toISOString(),
    difficulty: params.difficulty,
    sourceNoteId: params.sourceNoteId,
    questions,
  };
}
