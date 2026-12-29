import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Moon, Sun, Menu, BookOpen, FileText, CheckSquare, ArrowRight } from 'lucide-react';
import { useStore } from '@/store/useStore';
import type { BackendHealth } from '@/lib/api';

interface TopbarProps {
  health: BackendHealth;
  onMenuClick: () => void;
}

export function Topbar({ health, onMenuClick }: TopbarProps) {
  const navigate = useNavigate();
  const { profile, theme, toggleTheme, subjects, tasks, notes } = useStore();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      } else if (e.key === 'Escape') {
        setOpen(false);
        inputRef.current?.blur();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const out: { id: string; label: string; sub: string; href: string; kind: 'course' | 'task' | 'note' }[] = [];
    subjects.forEach((s) => {
      if (s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q)) {
        out.push({ id: s.id, label: s.name, sub: `${s.code} · ${s.progress}%`, href: '/subjects', kind: 'course' });
      }
    });
    tasks.forEach((t) => {
      if (t.title.toLowerCase().includes(q)) {
        out.push({ id: t.id, label: t.title, sub: `Due ${t.dueDate}`, href: '/planner', kind: 'task' });
      }
    });
    notes.forEach((n) => {
      if (n.title.toLowerCase().includes(q) || n.tags.some((tg) => tg.toLowerCase().includes(q))) {
        out.push({ id: n.id, label: n.title, sub: `${n.chunkCount} chunks`, href: '/notes', kind: 'note' });
      }
    });
    return out.slice(0, 7);
  }, [query, subjects, tasks, notes]);

  const initial = (profile.name || 'S').charAt(0).toUpperCase();

  return (
    <header className="h-16 border-b border-border bg-card/90 backdrop-blur-sm sticky top-0 z-20 flex items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
      <div className="flex items-center gap-3 flex-1 max-w-lg">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 rounded-md border border-border hover:bg-accent"
        >
          <Menu className="w-4 h-4" />
        </button>

        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onFocus={() => setOpen(true)}
            onBlur={() => setTimeout(() => setOpen(false), 160)}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            placeholder="Search courses, tasks, notes…"
            aria-label="Search courses, tasks, and notes"
            className="w-full h-9 bg-background border border-border rounded-md pl-9 pr-14 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring/40 focus:border-primary/50"
          />
          <kbd className="hidden sm:inline-flex items-center gap-0.5 absolute right-2.5 top-1/2 -translate-y-1/2 font-mono text-[10px] px-1.5 py-0.5 rounded-sm bg-muted border border-border text-muted-foreground pointer-events-none">
            ⌘K
          </kbd>

          {open && query.trim().length > 0 && (
            <div className="absolute top-11 left-0 right-0 bg-card border border-border rounded-md shadow-paper-lg overflow-hidden z-30">
              {results.length === 0 ? (
                <div className="p-4 text-center">
                  <p className="text-xs text-muted-foreground">No direct matches for “{query}”.</p>
                  <button
                    type="button"
                    onMouseDown={() => {
                      navigate('/assistant', { state: { prefill: query } });
                      setQuery('');
                      setOpen(false);
                    }}
                    className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
                  >
                    Ask StudyMate about it <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              ) : (
                <ul className="divide-y divide-border/70">
                  {results.map((r) => (
                    <li key={`${r.kind}-${r.id}`}>
                      <button
                        type="button"
                        onMouseDown={() => {
                          navigate(r.href);
                          setQuery('');
                          setOpen(false);
                        }}
                        className="w-full px-3.5 py-2.5 flex items-center gap-3 text-left hover:bg-accent/60 transition-colors"
                      >
                        {r.kind === 'course' && <BookOpen className="w-4 h-4 text-primary shrink-0" />}
                        {r.kind === 'task' && <CheckSquare className="w-4 h-4 text-ochre shrink-0" />}
                        {r.kind === 'note' && <FileText className="w-4 h-4 text-sage shrink-0" />}
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium truncate">{r.label}</p>
                          <p className="font-mono text-[10px] text-muted-foreground">{r.sub}</p>
                        </div>
                        <span className="font-mono text-[10px] uppercase text-muted-foreground">
                          {r.kind}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <span
          className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm border border-border bg-background font-mono text-[10px] uppercase tracking-wider text-muted-foreground"
          title={
            health.online
              ? `Connected to FastAPI (${health.database ?? 'db'})`
              : 'Running local RAG & workflow engine in browser'
          }
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${health.online ? 'bg-sage' : 'bg-ochre'}`}
          />
          {health.online ? 'API Live' : 'Offline Smart Mode'}
        </span>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
          className="p-2 rounded-md border border-border bg-background hover:bg-accent transition-colors"
          title={theme === 'light' ? 'Late-night lamp mode' : 'Warm paper mode'}
        >
          {theme === 'light' ? (
            <Moon className="w-4 h-4 text-foreground" />
          ) : (
            <Sun className="w-4 h-4 text-ochre" />
          )}
        </button>

        <div className="h-6 w-px bg-border hidden sm:block" />

        <button
          type="button"
          onClick={() => navigate('/settings')}
          className="flex items-center gap-2.5 pl-1 pr-1.5 py-1 rounded-md hover:bg-accent transition-colors"
        >
          <div className="text-right hidden sm:block">
            <p className="text-sm font-semibold leading-none">{profile.name}</p>
            <p className="font-mono text-[10px] text-muted-foreground mt-1">{profile.role}</p>
          </div>
          <div className="w-8 h-8 rounded-md bg-foreground text-background flex items-center justify-center font-serif font-bold text-sm border border-foreground">
            {initial}
          </div>
        </button>
      </div>
    </header>
  );
}
