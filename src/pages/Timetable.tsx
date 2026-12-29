import { useState } from 'react';
import { addDays, format, startOfWeek } from 'date-fns';
import { CalendarPlus, RefreshCw, Trash2, GitBranch, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useStore } from '@/store/useStore';
import { generateTimetable } from '@/lib/api';
import type { PeakWindow, TimetablePlan } from '@/types';

const DAY_INDEX: Record<string, number> = {
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
  Sun: 0,
};

export default function Timetable() {
  const {
    subjects,
    tasks,
    aiSettings,
    authToken,
    timetablePlans,
    saveTimetablePlan,
    deleteTimetablePlan,
    addEventsBulk,
  } = useStore();

  const [hoursPerDay, setHoursPerDay] = useState(4);
  const [peakWindow, setPeakWindow] = useState<PeakWindow>('morning');
  const [sessionMinutes, setSessionMinutes] = useState(50);
  const [includeWeekend, setIncludeWeekend] = useState(true);
  const [selectedIds, setSelectedIds] = useState<string[]>(subjects.map((s) => s.id));
  const [loading, setLoading] = useState(false);
  const [activePlan, setActivePlan] = useState<TimetablePlan | null>(timetablePlans[0] ?? null);
  const [lastEngine, setLastEngine] = useState<'fastapi' | 'local' | null>(null);

  const toggleCourse = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleGenerate = async () => {
    if (selectedIds.length === 0) {
      toast.error('Select at least one course to schedule.');
      return;
    }
    setLoading(true);
    try {
      const { plan, engine } = await generateTimetable({
        subjects,
        tasks,
        hoursPerDay,
        peakWindow,
        sessionMinutes,
        includeWeekend,
        focusSubjectIds: selectedIds,
        settings: aiSettings,
        token: authToken,
      });
      saveTimetablePlan(plan);
      setActivePlan(plan);
      setLastEngine(engine);
      toast.success(`Generated ${plan.blocks.length} study blocks (${engine === 'fastapi' ? 'FastAPI' : 'Local Engine'}).`);
    } finally {
      setLoading(false);
    }
  };

  const pushToCalendar = (plan: TimetablePlan) => {
    const monday = startOfWeek(new Date(), { weekStartsOn: 1 });
    const newEvents = plan.blocks.map((b, i) => {
      const dayOffset = b.day === 'Sun' ? 6 : (DAY_INDEX[b.day] ?? 1) - 1;
      const dateIso = format(addDays(monday, dayOffset), 'yyyy-MM-dd');
      return {
        id: `tt-ev-${Date.now()}-${i}`,
        title: `${b.subjectName}: ${b.topic}`,
        date: dateIso,
        time: `${b.startTime} - ${b.endTime}`,
        subjectId: b.subjectId,
        kind: b.method === 'Mock Practice' ? ('quiz' as const) : ('study' as const),
      };
    });
    addEventsBulk(newEvents);
    toast.success(`Added ${newEvents.length} blocks to your Calendar.`);
  };

  const days = activePlan
    ? Array.from(new Set(activePlan.blocks.map((b) => b.day)))
    : [];

  return (
    <div className="space-y-6 pb-10">
      <header className="border-b border-border pb-6">
        <p className="font-mono text-xs uppercase tracking-[0.14em] text-muted-foreground">
          08 / AI Scheduling Workflow
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight mt-1">
          Personalized Timetable
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Balances syllabus weakness, exam proximity, and interleaved active recall across your week.
        </p>
      </header>

      {/* Builder Controls */}
      <Card>
        <CardHeader className="pb-4">
          <CardTitle>Schedule Constraints</CardTitle>
          <CardDescription>
            Adjust capacity and peak concentration window, then run the planner workflow.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="tt-hours" className="font-mono text-[11px] uppercase text-muted-foreground">
                Hours / Day: <strong className="text-foreground">{hoursPerDay}h</strong>
              </label>
              <input
                id="tt-hours"
                type="range"
                min={1}
                max={10}
                step={1}
                value={hoursPerDay}
                onChange={(e) => setHoursPerDay(Number(e.target.value))}
                className="w-full accent-primary"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="tt-peak" className="font-mono text-[11px] uppercase text-muted-foreground">
                Peak Focus Window
              </label>
              <select
                id="tt-peak"
                value={peakWindow}
                onChange={(e) => setPeakWindow(e.target.value as PeakWindow)}
                className="w-full h-9 bg-background border border-border rounded-md px-3 text-sm"
              >
                <option value="morning">Morning (07:00+)</option>
                <option value="afternoon">Afternoon (13:00+)</option>
                <option value="evening">Evening (17:00+)</option>
                <option value="night">Night (20:00+)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="tt-session" className="font-mono text-[11px] uppercase text-muted-foreground">
                Block Length
              </label>
              <select
                id="tt-session"
                value={sessionMinutes}
                onChange={(e) => setSessionMinutes(Number(e.target.value))}
                className="w-full h-9 bg-background border border-border rounded-md px-3 text-sm"
              >
                <option value={25}>25 min Pomodoro</option>
                <option value={45}>45 min Standard</option>
                <option value={50}>50 min Deep Focus</option>
                <option value={75}>75 min Marathon</option>
              </select>
            </div>

            <div className="flex items-end">
              <label className="flex items-center gap-2.5 text-sm h-9 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeWeekend}
                  onChange={(e) => setIncludeWeekend(e.target.checked)}
                  className="w-4 h-4 accent-primary rounded"
                />
                Include Sat &amp; Sun
              </label>
            </div>
          </div>

          <div className="space-y-2">
            <span className="font-mono text-[11px] uppercase text-muted-foreground">
              Courses to Include
            </span>
            <div className="flex flex-wrap gap-2">
              {subjects.map((s) => {
                const active = selectedIds.includes(s.id);
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => toggleCourse(s.id)}
                    className={`px-3 py-1.5 rounded-md border text-xs font-medium flex items-center gap-2 transition-colors ${
                      active
                        ? 'bg-card border-foreground text-foreground shadow-paper'
                        : 'bg-muted/40 border-border text-muted-foreground opacity-60'
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: s.color }} />
                    {s.code} · {s.name} ({s.progress}%)
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Button variant="primary" onClick={handleGenerate} disabled={loading}>
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
              Generate Timetable
            </Button>
            {activePlan && activePlan.blocks.length > 0 && (
              <Button variant="sage" onClick={() => pushToCalendar(activePlan)}>
                <CalendarPlus className="w-4 h-4" />
                Push Week to Calendar
              </Button>
            )}
            {lastEngine && (
              <Badge variant={lastEngine === 'fastapi' ? 'success' : 'secondary'}>
                {lastEngine === 'fastapi' ? 'FastAPI Workflow' : 'Local Workflow'}
              </Badge>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Active Plan Output */}
      {activePlan ? (
        <div className="space-y-4">
          <Card className="border-cobalt/30 bg-card">
            <CardContent className="p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-serif text-2xl font-semibold">{activePlan.title}</h2>
                <Badge variant="cobalt">{activePlan.blocks.length} blocks scheduled</Badge>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">{activePlan.rationale}</p>
              {activePlan.workflowTrace && (
                <div className="pt-2 border-t border-border/70 flex flex-wrap gap-3 font-mono text-[10px] text-muted-foreground">
                  {activePlan.workflowTrace.map((step) => (
                    <span key={step.node} className="inline-flex items-center gap-1">
                      <GitBranch className="w-3 h-3 text-cobalt" />
                      {step.label} ({step.durationMs}ms)
                    </span>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {days.map((day) => {
              const dayBlocks = activePlan.blocks.filter((b) => b.day === day);
              return (
                <Card key={day} className="overflow-hidden">
                  <div className="px-4 py-2.5 bg-muted/60 border-b border-border flex items-center justify-between">
                    <span className="font-serif text-base font-semibold">{day}</span>
                    <span className="font-mono text-[10px] text-muted-foreground">
                      {dayBlocks.length} blocks
                    </span>
                  </div>
                  <CardContent className="p-3 space-y-2.5">
                    {dayBlocks.map((b) => (
                      <div
                        key={b.id}
                        className="rounded-md bg-background border border-border p-3 border-l-4 space-y-1.5"
                        style={{ borderLeftColor: b.color }}
                      >
                        <div className="flex items-center justify-between font-mono text-[10px] text-muted-foreground">
                          <span className="tabular-nums">
                            {b.startTime}–{b.endTime}
                          </span>
                          <Badge variant="outline" className="text-[9px] py-0">
                            {b.method}
                          </Badge>
                        </div>
                        <p className="text-xs font-semibold">{b.subjectName}</p>
                        <p className="text-[11px] text-muted-foreground leading-snug">{b.topic}</p>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="rounded-lg border-2 border-dashed border-border p-12 text-center">
          <p className="font-serif text-xl font-medium">No timetable generated yet</p>
          <p className="text-sm text-muted-foreground mt-1">
            Click “Generate Timetable” above to build your personalized weekly schedule.
          </p>
        </div>
      )}

      {/* Saved plans */}
      {timetablePlans.length > 1 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Previous Plans</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {timetablePlans.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between p-3 rounded-md bg-background border border-border"
              >
                <button
                  type="button"
                  onClick={() => setActivePlan(p)}
                  className="text-left flex-1 min-w-0"
                >
                  <p className="text-sm font-medium">{p.title}</p>
                  <p className="font-mono text-[10px] text-muted-foreground">
                    {p.blocks.length} blocks · {p.hoursPerDay}h/day · {p.sessionMinutes}m sessions
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    deleteTimetablePlan(p.id);
                    if (activePlan?.id === p.id) setActivePlan(null);
                  }}
                  aria-label={`Delete ${p.title}`}
                  className="p-1.5 text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
