import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Send,
  Trash2,
  GitBranch,
  ChevronDown,
  ChevronUp,
  FileText,
  ArrowUpRight,
  Loader2,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { MarkdownBlock } from '@/components/MarkdownBlock';
import { useStore } from '@/store/useStore';
import { askAssistant } from '@/lib/api';
import { cn } from '@/lib/utils';

const STARTER_PROMPTS = [
  'What is the difference between BCNF and 3NF?',
  'Explain the four Coffman conditions for deadlock',
  'How does hybrid retrieval improve RAG?',
  'Build a weekly study plan for my weakest subjects',
  'Quiz me on ACID transactions',
];

export default function Assistant() {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    chatMessages,
    addChatMessage,
    clearChat,
    notes,
    subjects,
    tasks,
    aiSettings,
    authToken,
  } = useStore();

  const [input, setInput] = useState('');
  const [subjectScope, setSubjectScope] = useState<string>('all');
  const [loading, setLoading] = useState(false);
  const [expandedTrace, setExpandedTrace] = useState<Record<string, boolean>>({});
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const prefill = (location.state as { prefill?: string } | null)?.prefill;
    if (prefill) {
      setInput(prefill);
    }
  }, [location.state]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages.length, loading]);

  const sendPrompt = async (text: string) => {
    const prompt = text.trim();
    if (!prompt || loading) return;

    addChatMessage({
      id: `u-${Date.now()}`,
      role: 'user',
      content: prompt,
      timestamp: new Date().toISOString(),
    });
    setInput('');
    setLoading(true);

    try {
      const reply = await askAssistant({
        prompt,
        notes,
        subjects,
        tasks,
        settings: aiSettings,
        token: authToken,
        subjectId: subjectScope === 'all' ? undefined : subjectScope,
      });

      const msgId = `a-${Date.now()}`;
      addChatMessage({
        id: msgId,
        role: 'assistant',
        timestamp: new Date().toISOString(),
        ...reply,
      });
      if (reply.workflowTrace && reply.workflowTrace.length > 0) {
        setExpandedTrace((prev) => ({ ...prev, [msgId]: false }));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)] min-h-[580px] gap-4">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-border pb-4 shrink-0">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.14em] text-muted-foreground">
            06 / LangGraph Study Agent
          </p>
          <h1 className="font-serif text-3xl font-semibold tracking-tight mt-0.5">
            Study Assistant
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Scope answers to course"
            value={subjectScope}
            onChange={(e) => setSubjectScope(e.target.value)}
            className="h-9 px-3 bg-card border border-border rounded-md text-xs font-medium"
          >
            <option value="all">All indexed notes ({notes.length})</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.code} · {s.name}
              </option>
            ))}
          </select>
          <Button variant="outline" size="sm" onClick={() => navigate('/notes')}>
            <FileText className="w-3.5 h-3.5" />
            Manage Notes
          </Button>
          <Button variant="ghost" size="sm" onClick={clearChat} aria-label="Clear conversation">
            <Trash2 className="w-3.5 h-3.5" />
          </Button>
        </div>
      </header>

      {/* Messages area */}
      <Card className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 bg-card/85">
        {chatMessages.map((msg) => (
          <article
            key={msg.id}
            className={cn(
              'flex flex-col gap-2 max-w-3xl',
              msg.role === 'user' ? 'ml-auto items-end' : 'mr-auto items-start'
            )}
          >
            <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              <span>{msg.role === 'user' ? 'You' : 'StudyMate'}</span>
              {msg.intent && msg.role === 'assistant' && (
                <Badge variant="outline" className="text-[9px] py-0">
                  {msg.intent.replace('_', ' ')}
                </Badge>
              )}
              {msg.engineMode && msg.role === 'assistant' && (
                <Badge
                  variant={msg.engineMode === 'fastapi' ? 'success' : 'secondary'}
                  className="text-[9px] py-0"
                >
                  {msg.engineMode === 'fastapi'
                    ? 'FastAPI · LangGraph'
                    : msg.engineMode === 'local'
                      ? 'Local RAG Engine'
                      : msg.engineMode.toUpperCase()}
                </Badge>
              )}
            </div>

            <div
              className={cn(
                'rounded-lg border px-4 py-3.5 w-full',
                msg.role === 'user'
                  ? 'bg-foreground text-background border-foreground text-sm'
                  : 'bg-background border-border'
              )}
            >
              {msg.role === 'user' ? (
                <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
              ) : (
                <MarkdownBlock content={msg.content} />
              )}
            </div>

            {/* Grounded RAG Citations */}
            {msg.citations && msg.citations.length > 0 && (
              <div className="w-full space-y-1.5 pt-1">
                <p className="font-mono text-[10px] uppercase tracking-wider text-sage flex items-center gap-1.5">
                  <FileText className="w-3 h-3" />
                  Sources cited ({msg.citations.length})
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {msg.citations.map((c, idx) => (
                    <div
                      key={`${c.noteId}-${c.chunkIndex}-${idx}`}
                      className="rounded-md border border-sage/30 bg-sage/5 p-2.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-mono text-[10px] font-semibold text-sage truncate">
                          {c.noteTitle} · §{c.chunkIndex}
                        </span>
                        <span className="font-mono text-[10px] text-muted-foreground tabular-nums shrink-0">
                          {Math.round(c.score * 100)}%
                        </span>
                      </div>
                      <p className="text-[11px] text-muted-foreground line-clamp-2 leading-relaxed">
                        {c.excerpt}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Collapsible LangGraph Workflow Run Sheet */}
            {msg.workflowTrace && msg.workflowTrace.length > 0 && (
              <div className="w-full">
                <button
                  type="button"
                  onClick={() =>
                    setExpandedTrace((prev) => ({ ...prev, [msg.id]: !prev[msg.id] }))
                  }
                  className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground hover:text-foreground transition-colors"
                >
                  <GitBranch className="w-3 h-3 text-primary" />
                  Workflow trace ({msg.workflowTrace.length} nodes ·{' '}
                  {msg.workflowTrace.reduce((s, t) => s + t.durationMs, 0)}ms)
                  {expandedTrace[msg.id] ? (
                    <ChevronUp className="w-3 h-3" />
                  ) : (
                    <ChevronDown className="w-3 h-3" />
                  )}
                </button>

                {expandedTrace[msg.id] && (
                  <div className="mt-2 rounded-md border border-border bg-card p-3 space-y-2">
                    {msg.workflowTrace.map((step, i) => (
                      <div
                        key={`${step.node}-${i}`}
                        className="flex items-start gap-2.5 text-xs border-b border-border/50 last:border-0 pb-2 last:pb-0"
                      >
                        <span className="font-mono text-[10px] text-muted-foreground w-4 mt-0.5">
                          {i + 1}.
                        </span>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[11px] font-semibold">
                              {step.label}
                            </span>
                            <span className="font-mono text-[10px] text-muted-foreground tabular-nums">
                              {step.status === 'skipped' ? 'skipped' : `${step.durationMs}ms`}
                            </span>
                          </div>
                          <p className="text-[11px] text-muted-foreground mt-0.5">{step.detail}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Follow-up suggestions */}
            {msg.followUps && msg.followUps.length > 0 && msg.role === 'assistant' && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {msg.followUps.map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => sendPrompt(f)}
                    className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-sm border border-border bg-card hover:border-primary/50 hover:text-primary transition-colors"
                  >
                    {f}
                    <ArrowUpRight className="w-3 h-3" />
                  </button>
                ))}
              </div>
            )}
          </article>
        ))}

        {loading && (
          <div className="flex items-center gap-2 font-mono text-xs text-muted-foreground">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
            Running intent router &amp; RAG retrieval…
          </div>
        )}
        <div ref={endRef} />
      </Card>

      {/* Prompt bar */}
      <div className="shrink-0 space-y-2">
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {STARTER_PROMPTS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => sendPrompt(p)}
              className="whitespace-nowrap px-2.5 py-1 rounded-sm border border-border bg-card text-[11px] text-muted-foreground hover:text-foreground hover:border-foreground/30 transition-colors"
            >
              {p}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendPrompt(input);
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a question about your notes, request a quiz, or plan your week…"
            aria-label="Message StudyMate assistant"
            className="flex-1 h-11 px-4 rounded-md bg-card border border-border text-sm shadow-paper focus:outline-none focus:ring-2 focus:ring-ring/40"
          />
          <Button type="submit" variant="primary" size="lg" className="h-11 px-5" disabled={loading}>
            <Send className="w-4 h-4" />
            Ask
          </Button>
        </form>
      </div>
    </div>
  );
}
