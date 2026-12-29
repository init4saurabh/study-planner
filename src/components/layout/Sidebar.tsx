import { NavLink, Link, useNavigate } from 'react-router-dom';
import {
  LayoutGrid,
  BookMarked,
  KanbanSquare,
  CalendarDays,
  Timer,
  MessageSquareText,
  FileText,
  CalendarRange,
  ClipboardCheck,
  LineChart,
  Settings,
  Flame,
  LogOut,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useStore } from '@/store/useStore';
import type { BackendHealth } from '@/lib/api';

const deskItems = [
  { num: '01', icon: LayoutGrid, label: 'Overview', href: '/dashboard' },
  { num: '02', icon: BookMarked, label: 'Courses', href: '/subjects' },
  { num: '03', icon: KanbanSquare, label: 'Task Board', href: '/planner' },
  { num: '04', icon: CalendarDays, label: 'Calendar', href: '/calendar' },
  { num: '05', icon: Timer, label: 'Focus Clock', href: '/timer' },
];

const intelligenceItems = [
  { num: '06', icon: MessageSquareText, label: 'Study Assistant', href: '/assistant' },
  { num: '07', icon: FileText, label: 'Notes & RAG', href: '/notes' },
  { num: '08', icon: CalendarRange, label: 'Timetable', href: '/timetable' },
  { num: '09', icon: ClipboardCheck, label: 'Quiz Studio', href: '/quiz' },
  { num: '10', icon: LineChart, label: 'Insights', href: '/analytics' },
];

interface SidebarProps {
  health: BackendHealth;
  onNavigate?: () => void;
}

export function Sidebar({ health, onNavigate }: SidebarProps) {
  const navigate = useNavigate();
  const { profile, notes, logout } = useStore();
  const streakPct = Math.min(100, Math.round((profile.streak / 14) * 100));

  const renderLink = (item: (typeof deskItems)[number]) => (
    <NavLink
      key={item.href}
      to={item.href}
      onClick={onNavigate}
      className={({ isActive }) =>
        cn(
          'relative flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors group',
          isActive
            ? 'bg-accent text-foreground font-semibold'
            : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground'
        )
      }
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <span
              aria-hidden="true"
              className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-primary"
            />
          )}
          <span
            className={cn(
              'font-mono text-[10px] w-4 tabular-nums',
              isActive ? 'text-primary' : 'text-muted-foreground/70'
            )}
          >
            {item.num}
          </span>
          <item.icon className="w-4 h-4 shrink-0" />
          <span className="truncate">{item.label}</span>
        </>
      )}
    </NavLink>
  );

  return (
    <aside className="w-64 border-r border-border bg-card flex flex-col h-screen sticky top-0 select-none">
      {/* Brand header */}
      <div className="h-16 px-5 border-b border-border flex items-center justify-between">
        <Link
          to="/dashboard"
          onClick={onNavigate}
          className="flex items-baseline gap-1.5 group"
        >
          <span className="font-serif text-2xl font-bold tracking-tight text-foreground">
            StudyMate<span className="text-primary">.</span>
          </span>
          <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
            AI
          </span>
        </Link>
        {onNavigate && (
          <button
            type="button"
            onClick={onNavigate}
            aria-label="Close sidebar"
            className="lg:hidden p-1.5 rounded-md hover:bg-accent text-muted-foreground"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Index navigation */}
      <nav aria-label="Primary navigation" className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
        <div>
          <p className="px-3 mb-2 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
            Study Desk
          </p>
          <div className="space-y-0.5">{deskItems.map(renderLink)}</div>
        </div>

        <div>
          <p className="px-3 mb-2 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
            AI & Notes
          </p>
          <div className="space-y-0.5">{intelligenceItems.map(renderLink)}</div>
        </div>

        <div className="pt-2 border-t border-border/70">
          <NavLink
            to="/settings"
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors',
                isActive
                  ? 'bg-accent text-foreground font-semibold'
                  : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground'
              )
            }
          >
            <Settings className="w-4 h-4 ml-7" />
            <span>Settings</span>
          </NavLink>
        </div>
      </nav>

      {/* Footer status */}
      <div className="p-4 border-t border-border space-y-3">
        <div className="rounded-md bg-background border border-border p-3">
          <div className="flex items-center justify-between mb-1.5">
            <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              Study Streak
            </span>
            <Flame className="w-3.5 h-3.5 text-ochre" />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="font-serif text-2xl font-bold tabular-nums leading-none">
              {profile.streak}
            </span>
            <span className="text-xs text-muted-foreground">
              {profile.streak === 1 ? 'day' : 'days'} active
            </span>
          </div>
          <div className="mt-2.5 h-1.5 w-full bg-muted rounded-full overflow-hidden">
            <div
              className="h-full bg-ochre transition-all duration-300"
              style={{ width: `${streakPct}%` }}
            />
          </div>
          <p className="mt-1.5 font-mono text-[10px] text-muted-foreground">
            {notes.length} note{notes.length === 1 ? '' : 's'} indexed for RAG
          </p>
        </div>

        <div className="flex items-center justify-between px-1 font-mono text-[10px] text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span
              className={cn(
                'w-2 h-2 rounded-full',
                health.online ? 'bg-sage' : 'bg-ochre'
              )}
            />
            {health.online ? 'FastAPI Connected' : 'Local AI Engine'}
          </span>
          {health.online && health.latencyMs != null && (
            <span className="tabular-nums">{health.latencyMs}ms</span>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            logout();
            onNavigate?.();
            navigate('/auth', { replace: true });
          }}
          className="w-full flex items-center justify-center gap-2 h-8 rounded-md border border-border bg-background hover:bg-accent text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </div>
    </aside>
  );
}
