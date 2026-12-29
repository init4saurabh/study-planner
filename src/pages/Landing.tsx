import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CalendarRange,
  ClipboardCheck,
  FileSearch,
  GitBranch,
  Database,
} from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function Landing() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background text-foreground dot-grid-bg">
      {/* Top editorial bar */}
      <header className="border-b border-border bg-card/85 backdrop-blur-sm sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-baseline gap-1.5">
            <span className="font-serif text-2xl font-bold tracking-tight">
              StudyMate<span className="text-primary">.</span>
            </span>
            <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
              Edition 02
            </span>
          </div>

          <nav className="flex items-center gap-6 text-sm">
            <a href="#capabilities" className="hidden sm:inline text-muted-foreground hover:text-foreground transition-colors">
              Capabilities
            </a>
            <a href="#architecture" className="hidden sm:inline text-muted-foreground hover:text-foreground transition-colors">
              Architecture
            </a>
            <Button variant="ghost" size="sm" onClick={() => navigate('/auth', { state: { mode: 'login' } })}>
              Sign In
            </Button>
            <Button variant="primary" size="sm" onClick={() => navigate('/auth', { state: { mode: 'register' } })}>
              Create Account <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </nav>
        </div>
      </header>

      {/* Hero: Asymmetric editorial spread */}
      <section className="max-w-6xl mx-auto px-6 pt-16 pb-20 lg:pt-24 lg:pb-28">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-7 space-y-6">
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-primary flex items-center gap-2">
              <span className="w-6 h-px bg-primary" />
              Personal Academic Workspace
            </p>
            <h1 className="font-serif text-5xl sm:text-6xl lg:text-7xl font-semibold leading-[1.03] tracking-tight">
              Study from your <em className="font-normal italic text-primary">own notes</em>, not generic noise.
            </h1>
            <p className="text-base sm:text-lg text-muted-foreground max-w-xl leading-relaxed">
              StudyMate pairs a quiet, paper-inspired study planner with a cited RAG notes engine,
              adaptive timetable builder, interactive quizzes, and a FastAPI + LangGraph backend.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Button variant="primary" size="lg" onClick={() => navigate('/auth', { state: { mode: 'register' } })}>
                Create Free Account <ArrowRight className="w-4 h-4" />
              </Button>
              <Button variant="outline" size="lg" onClick={() => navigate('/auth', { state: { mode: 'login' } })}>
                Sign In
              </Button>
            </div>
            <div className="pt-6 border-t border-border/80 flex flex-wrap gap-x-8 gap-y-2 font-mono text-xs text-muted-foreground">
              <span>01 / RAG Cited Notes</span>
              <span>02 / Adaptive Timetables</span>
              <span>03 / Quiz Generation</span>
            </div>
          </div>

          {/* Right side: Tactile mock index card preview */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-card border border-border rounded-lg p-6 shadow-paper-lg">
              <div className="flex items-center justify-between pb-3 mb-4 border-b border-border font-mono text-[11px] text-muted-foreground">
                <span>INDEX CARD · CS-302</span>
                <span className="text-sage">● 2 SOURCES MATCHED</span>
              </div>
              <p className="font-serif text-lg font-medium mb-3">
                “When does BCNF differ from 3NF?”
              </p>
              <p className="text-sm text-muted-foreground leading-relaxed mb-4">
                In <span className="highlighter-mark text-foreground font-medium">Boyce-Codd Normal Form</span>,
                every non-trivial functional dependency X → Y requires X to be a superkey — stricter than
                3NF, which allows a prime attribute on the right-hand side.
              </p>
              <div className="bg-background border border-border rounded-md p-3 font-mono text-[11px] space-y-1">
                <div className="text-sage font-semibold">↳ DBMS Normalization &amp; ACID · §4</div>
                <div className="text-muted-foreground">Relevance score: 0.94 · Hybrid BM25 + Cosine</div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-card border border-border rounded-md p-4 shadow-paper">
                <p className="font-mono text-[10px] uppercase text-muted-foreground">Daily Schedule</p>
                <p className="font-serif text-xl font-semibold mt-1">07:00 – 09:00</p>
                <p className="text-xs text-muted-foreground mt-0.5">Deep Work · OS Deadlocks</p>
              </div>
              <div className="bg-card border border-border rounded-md p-4 shadow-paper">
                <p className="font-mono text-[10px] uppercase text-muted-foreground">Recall Check</p>
                <p className="font-serif text-xl font-semibold mt-1 text-sage">4 / 5 Correct</p>
                <p className="text-xs text-muted-foreground mt-0.5">Generated from notes</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities */}
      <section id="capabilities" className="border-t border-border bg-card/50">
        <div className="max-w-6xl mx-auto px-6 py-20">
          <div className="mb-12 max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-muted-foreground mb-2">
              Inside the Workspace
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold">
              Built like a sharp study companion, not a flashy gimmick.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              {
                num: '01',
                icon: FileSearch,
                title: 'RAG Over Student Notes',
                desc: 'Upload or paste lecture notes. Hybrid BM25 + vector cosine retrieval surfaces exact passages with relevance scores.',
              },
              {
                num: '02',
                icon: CalendarRange,
                title: 'AI Timetable Workflows',
                desc: 'Weights weak topics, exam proximity, and open deadlines to build interleaved study blocks you can push to your calendar.',
              },
              {
                num: '03',
                icon: ClipboardCheck,
                title: 'Interactive Quiz Studio',
                desc: 'Generates MCQs directly from your indexed notes, grades instantly, explains each answer, and tracks mastery over time.',
              },
              {
                num: '04',
                icon: GitBranch,
                title: 'LangGraph Agent Pipeline',
                desc: 'Stateful multi-node graph routes every query across intent detection, RAG retrieval, scheduling, and synthesis.',
              },
              {
                num: '05',
                icon: BookOpen,
                title: 'Task Board & Focus Clock',
                desc: 'Drag-and-drop Kanban planner, course progress shelves, Pomodoro sessions, and automatic streak logging.',
              },
              {
                num: '06',
                icon: Database,
                title: 'FastAPI & PostgreSQL Ready',
                desc: 'Includes a modular FastAPI REST API, SQLAlchemy 2.0 ORM, PostgreSQL DDL with pgvector readiness, and offline browser fallback.',
              },
            ].map((item) => (
              <div
                key={item.num}
                className="bg-card border border-border rounded-lg p-6 shadow-paper flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-5">
                    <div className="w-9 h-9 rounded-md bg-background border border-border flex items-center justify-center">
                      <item.icon className="w-4 h-4 text-primary" />
                    </div>
                    <span className="font-mono text-xs text-muted-foreground">{item.num}</span>
                  </div>
                  <h3 className="font-serif text-xl font-semibold mb-2">{item.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Architecture Strip */}
      <section id="architecture" className="border-t border-border">
        <div className="max-w-6xl mx-auto px-6 py-16 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1">
              System Architecture
            </p>
            <h3 className="font-serif text-2xl font-semibold">
              React + TypeScript → FastAPI → LangGraph → RAG → PostgreSQL
            </h3>
          </div>
          <Button variant="default" size="lg" onClick={() => navigate('/auth', { state: { mode: 'register' } })}>
            Get Started <ArrowRight className="w-4 h-4" />
          </Button>
        </div>
      </section>
    </div>
  );
}
