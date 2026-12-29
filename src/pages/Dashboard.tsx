import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { format, subDays } from 'date-fns';
import {
  ArrowRight,
  Clock,
  CheckCircle2,
  FileText,
  CalendarRange,
  ClipboardCheck,
  MessageSquareText,
  Flame,
  Play,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useStore } from '@/store/useStore';

export default function Dashboard() {
  const navigate = useNavigate();
  const { profile, tasks, sessions, subjects, notes, quizAttempts, events } = useStore();

  const today = new Date().toISOString().split('T')[0];

  const todayHours = useMemo(() => {
    const mins = sessions
      .filter((s) => s.startTime.startsWith(today) && s.type === 'work')
      .reduce((sum, s) => sum + s.duration, 0);
    return (mins / 60).toFixed(1);
  }, [sessions, today]);

  const weeklyChart = useMemo(() => {
    return Array.from({ length: 7 }).map((_, idx) => {
      const date = subDays(new Date(), 6 - idx);
      const iso = date.toISOString().split('T')[0];
      const mins = sessions
        .filter((s) => s.startTime.startsWith(iso) && s.type === 'work')
        .reduce((sum, s) => sum + s.duration, 0);
      return {
        day: format(date, 'EEE'),
        hours: Number((mins / 60).toFixed(1)),
      };
    });
  }, [sessions]);

  const completedTasks = tasks.filter((t) => t.status === 'done').length;
  const openTasks = tasks.filter((t) => t.status !== 'done');
  const avgQuiz = useMemo(() => {
    if (quizAttempts.length === 0) return 0;
    return Math.round(quizAttempts.reduce((sum, a) => sum + a.percentage, 0) / quizAttempts.length);
  }, [quizAttempts]);

  const prioritySubject = useMemo(
    () => [...subjects].sort((a, b) => a.progress - b.progress)[0],
    [subjects]
  );

  const upcomingItems = useMemo(() => {
    const taskItems = openTasks.map((t) => ({
      id: t.id,
      title: t.title,
      date: t.dueDate,
      priority: t.priority,
      subject: subjects.find((s) => s.id === t.subjectId)?.code ?? 'TASK',
      href: '/planner',
    }));
    const eventItems = events
      .filter((e) => e.date >= today)
      .map((e) => ({
        id: e.id,
        title: e.title,
        date: e.date,
        priority: e.kind === 'exam' ? 'high' : 'medium',
        subject: e.kind.toUpperCase(),
        href: '/calendar',
      }));
    return [...taskItems, ...eventItems]
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 5);
  }, [openTasks, events, subjects, today]);

  const goalPct = Math.min(100, Math.round((Number(todayHours) / Math.max(1, profile.dailyGoalHours)) * 100));

  return (
    <div className="space-y-8 pb-10">
      {/* Editorial Briefing Header */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-border pb-6">
        <div className="space-y-1">
          <p className="font-mono text-xs uppercase tracking-[0.14em] text-muted-foreground">
            {format(new Date(), 'EEEE, MMMM d, yyyy')}
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight">
            Good to see you, {profile.name}.
          </h1>
          <p className="text-sm text-muted-foreground">
            {prioritySubject ? (
              <>
                Focus recommendation:{' '}
                <span className="highlighter-mark text-foreground font-medium">
                  {prioritySubject.name}
                </span>{' '}
                is at {prioritySubject.progress}% progress.
              </>
            ) : (
              'Add your first course to unlock personalized scheduling and RAG notes.'
            )}
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Button variant="outline" onClick={() => navigate('/assistant')}>
            <MessageSquareText className="w-4 h-4" />
            Ask StudyMate
          </Button>
          <Button variant="primary" onClick={() => navigate('/timer')}>
            <Play className="w-4 h-4" />
            Start Focus Block
          </Button>
        </div>
      </header>

      {/* Stat Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                Today’s Focus
              </span>
              <Clock className="w-4 h-4 text-primary" />
            </div>
            <p className="font-serif text-3xl font-semibold tabular-nums">{todayHours}h</p>
            <p className="font-mono text-[11px] text-muted-foreground mt-1">
              {goalPct}% of {profile.dailyGoalHours}h daily goal
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                Tasks Done
              </span>
              <CheckCircle2 className="w-4 h-4 text-sage" />
            </div>
            <p className="font-serif text-3xl font-semibold tabular-nums">
              {completedTasks}
              <span className="text-lg text-muted-foreground font-normal">/{tasks.length}</span>
            </p>
            <p className="font-mono text-[11px] text-muted-foreground mt-1">
              {openTasks.length} remaining open
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                Quiz Accuracy
              </span>
              <ClipboardCheck className="w-4 h-4 text-cobalt" />
            </div>
            <p className="font-serif text-3xl font-semibold tabular-nums">{avgQuiz}%</p>
            <p className="font-mono text-[11px] text-muted-foreground mt-1">
              Across {quizAttempts.length} attempt{quizAttempts.length === 1 ? '' : 's'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                Active Streak
              </span>
              <Flame className="w-4 h-4 text-ochre" />
            </div>
            <p className="font-serif text-3xl font-semibold tabular-nums">
              {profile.streak}
              <span className="text-base font-sans text-muted-foreground font-normal ml-1">days</span>
            </p>
            <p className="font-mono text-[11px] text-muted-foreground mt-1">
              {notes.length} RAG note{notes.length === 1 ? '' : 's'} indexed
            </p>
          </CardContent>
        </Card>
      </section>

      {/* Quick AI Tools Row */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          {
            label: 'Notes & RAG',
            title: 'Query your lecture notes',
            meta: `${notes.reduce((a, n) => a + n.chunkCount, 0)} indexed chunks`,
            icon: FileText,
            href: '/notes',
            accent: 'text-sage',
          },
          {
            label: 'AI Timetable',
            title: 'Generate this week’s plan',
            meta: `${subjects.length} courses balanced`,
            icon: CalendarRange,
            href: '/timetable',
            accent: 'text-cobalt',
          },
          {
            label: 'Quiz Studio',
            title: 'Test recall from notes',
            meta: 'Instant grading & review',
            icon: ClipboardCheck,
            href: '/quiz',
            accent: 'text-primary',
          },
        ].map((tile) => (
          <button
            key={tile.href}
            type="button"
            onClick={() => navigate(tile.href)}
            className="text-left bg-card border border-border rounded-lg p-5 shadow-paper paper-card-hover group flex flex-col justify-between"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                {tile.label}
              </span>
              <tile.icon className={`w-4 h-4 ${tile.accent}`} />
            </div>
            <div>
              <h2 className="font-serif text-lg font-semibold group-hover:text-primary transition-colors">
                {tile.title}
              </h2>
              <div className="flex items-center justify-between mt-2">
                <span className="font-mono text-[11px] text-muted-foreground">{tile.meta}</span>
                <ArrowRight className="w-3.5 h-3.5 text-muted-foreground group-hover:translate-x-0.5 group-hover:text-primary transition-all" />
              </div>
            </div>
          </button>
        ))}
      </section>

      {/* Main Chart + Deadlines */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div>
              <CardTitle>Seven-Day Study Log</CardTitle>
              <CardDescription>Logged hours from your Focus Clock sessions</CardDescription>
            </div>
            <Badge variant="outline">
              {weeklyChart.reduce((s, d) => s + d.hours, 0).toFixed(1)}h total
            </Badge>
          </CardHeader>
          <CardContent className="h-[290px] pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weeklyChart}>
                <defs>
                  <linearGradient id="studyInkFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                <XAxis
                  dataKey="day"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  unit="h"
                  tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'hsl(var(--card))',
                    borderColor: 'hsl(var(--border))',
                    borderRadius: '6px',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="hours"
                  stroke="hsl(var(--primary))"
                  strokeWidth={2.5}
                  fill="url(#studyInkFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Upcoming Queue</CardTitle>
            <CardDescription>Nearest tasks and calendar dates</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {upcomingItems.length === 0 ? (
              <p className="text-sm text-muted-foreground py-6 text-center">
                All clear — no open deadlines.
              </p>
            ) : (
              upcomingItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.href)}
                  className="w-full text-left flex items-start gap-3 p-2.5 rounded-md border border-transparent hover:border-border hover:bg-background transition-colors"
                >
                  <span
                    className={`w-1.5 h-9 rounded-full shrink-0 mt-0.5 ${
                      item.priority === 'high'
                        ? 'bg-primary'
                        : item.priority === 'medium'
                          ? 'bg-ochre'
                          : 'bg-sage'
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium truncate">{item.title}</p>
                    <p className="font-mono text-[10px] text-muted-foreground mt-0.5">
                      {item.subject} · {item.date}
                    </p>
                  </div>
                </button>
              ))
            )}
            <Button
              variant="outline"
              className="w-full mt-2"
              size="sm"
              onClick={() => navigate('/planner')}
            >
              Open Task Board
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
