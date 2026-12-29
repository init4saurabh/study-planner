import { useMemo } from 'react';
import { format, subDays } from 'date-fns';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { Clock, Target, CheckCircle2, FileText } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useStore } from '@/store/useStore';

export default function Analytics() {
  const { subjects, sessions, tasks, quizAttempts, notes } = useStore();

  const totalHours = useMemo(
    () =>
      (
        sessions.filter((s) => s.type === 'work').reduce((acc, s) => acc + s.duration, 0) / 60
      ).toFixed(1),
    [sessions]
  );

  const avgQuiz = useMemo(() => {
    if (quizAttempts.length === 0) return 0;
    return Math.round(quizAttempts.reduce((acc, a) => acc + a.percentage, 0) / quizAttempts.length);
  }, [quizAttempts]);

  const weeklyData = useMemo(() => {
    return Array.from({ length: 7 }).map((_, i) => {
      const d = subDays(new Date(), 6 - i);
      const iso = d.toISOString().split('T')[0];
      const mins = sessions
        .filter((s) => s.startTime.startsWith(iso) && s.type === 'work')
        .reduce((a, s) => a + s.duration, 0);
      return { day: format(d, 'EEE'), hours: Number((mins / 60).toFixed(1)) };
    });
  }, [sessions]);

  const distribution = useMemo(() => {
    return subjects
      .map((s) => ({
        name: s.code,
        fullName: s.name,
        hours: s.totalHours,
        color: s.color,
      }))
      .filter((d) => d.hours > 0);
  }, [subjects]);

  const heatmapDays = useMemo(() => {
    return Array.from({ length: 84 }).map((_, i) => {
      const d = subDays(new Date(), 83 - i);
      const iso = d.toISOString().split('T')[0];
      const mins = sessions
        .filter((s) => s.startTime.startsWith(iso) && s.type === 'work')
        .reduce((a, s) => a + s.duration, 0);
      return { iso, mins };
    });
  }, [sessions]);

  const completedTasks = tasks.filter((t) => t.status === 'done').length;

  return (
    <div className="space-y-8 pb-10">
      <header className="border-b border-border pb-6">
        <p className="font-mono text-xs uppercase tracking-[0.14em] text-muted-foreground">
          10 / Insights
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight mt-1">
          Learning Analytics
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Live metrics computed from your logged study blocks, task board, and quiz attempts.
        </p>
      </header>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { icon: Clock, label: 'Session Hours', value: `${totalHours}h`, sub: `${sessions.length} blocks logged` },
          { icon: Target, label: 'Avg Quiz Score', value: `${avgQuiz}%`, sub: `${quizAttempts.length} quizzes taken` },
          { icon: CheckCircle2, label: 'Tasks Closed', value: `${completedTasks}/${tasks.length}`, sub: 'From task board' },
          { icon: FileText, label: 'Knowledge Base', value: `${notes.length}`, sub: `${notes.reduce((a, n) => a + n.chunkCount, 0)} RAG chunks` },
        ].map((stat) => (
          <Card key={stat.label}>
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-3">
                <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                  {stat.label}
                </span>
                <stat.icon className="w-4 h-4 text-primary" />
              </div>
              <p className="font-serif text-3xl font-semibold tabular-nums">{stat.value}</p>
              <p className="font-mono text-[10px] text-muted-foreground mt-1">{stat.sub}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Daily Focus Hours</CardTitle>
            <CardDescription>Past 7 days of completed study blocks</CardDescription>
          </CardHeader>
          <CardContent className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyData}>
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
                  }}
                />
                <Bar dataKey="hours" fill="hsl(var(--primary))" radius={[3, 3, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Course Allocation</CardTitle>
            <CardDescription>Cumulative hours logged per subject</CardDescription>
          </CardHeader>
          <CardContent className="h-[280px] flex flex-col sm:flex-row items-center gap-4">
            {distribution.length === 0 ? (
              <p className="text-sm text-muted-foreground mx-auto">Log study hours to visualize allocation.</p>
            ) : (
              <>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={distribution}
                      dataKey="hours"
                      nameKey="fullName"
                      innerRadius={56}
                      outerRadius={92}
                      paddingAngle={4}
                    >
                      {distribution.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'hsl(var(--card))',
                        borderColor: 'hsl(var(--border))',
                        borderRadius: '6px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="w-full sm:w-44 space-y-2.5">
                  {distribution.map((d) => (
                    <div key={d.name} className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: d.color }} />
                        <span className="font-mono font-medium">{d.name}</span>
                      </span>
                      <span className="font-mono tabular-nums text-muted-foreground">{d.hours}h</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Consistency grid (real session data over last 12 weeks) */}
      <Card>
        <CardHeader>
          <CardTitle>12-Week Study Consistency</CardTitle>
          <CardDescription>Each square reflects minutes logged on that calendar day.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-12 sm:grid-cols-21 gap-1.5" style={{ gridTemplateColumns: 'repeat(14, minmax(0, 1fr))' }}>
            {heatmapDays.map((d) => (
              <div
                key={d.iso}
                title={`${d.iso}: ${d.mins} min`}
                className="aspect-square rounded-sm border border-border/50"
                style={{
                  backgroundColor:
                    d.mins >= 90
                      ? 'hsl(var(--primary))'
                      : d.mins >= 45
                        ? 'hsl(var(--primary) / 0.55)'
                        : d.mins > 0
                          ? 'hsl(var(--primary) / 0.25)'
                          : 'hsl(var(--muted))',
                }}
              />
            ))}
          </div>
          <div className="mt-4 flex items-center justify-end gap-2 font-mono text-[10px] text-muted-foreground">
            <span>0m</span>
            <span className="w-3 h-3 rounded-sm bg-muted border border-border" />
            <span className="w-3 h-3 rounded-sm bg-primary/25" />
            <span className="w-3 h-3 rounded-sm bg-primary/55" />
            <span className="w-3 h-3 rounded-sm bg-primary" />
            <span>90m+</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
