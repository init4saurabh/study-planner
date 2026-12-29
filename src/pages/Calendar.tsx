import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  format,
  addMonths,
  subMonths,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  isSameMonth,
  isSameDay,
  eachDayOfInterval,
} from 'date-fns';
import { ChevronLeft, ChevronRight, Plus, Clock, Trash2, CalendarRange } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { useStore } from '@/store/useStore';
import type { CalendarEvent } from '@/types';
import { cn } from '@/lib/utils';

export default function Calendar() {
  const navigate = useNavigate();
  const { events, tasks, subjects, addEvent, deleteEvent } = useStore();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [open, setOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [time, setTime] = useState('09:00 - 10:00');
  const [kind, setKind] = useState<CalendarEvent['kind']>('study');
  const [subjectId, setSubjectId] = useState(subjects[0]?.id ?? '');

  const daysInRange = useMemo(() => {
    const start = startOfWeek(startOfMonth(currentMonth));
    const end = endOfWeek(endOfMonth(currentMonth));
    return eachDayOfInterval({ start, end });
  }, [currentMonth]);

  const selectedIso = format(selectedDate, 'yyyy-MM-dd');
  const dayEvents = events.filter((e) => e.date === selectedIso);
  const dayTasks = tasks.filter((t) => t.dueDate === selectedIso && t.status !== 'done');

  const handleAddEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addEvent({
      id: `ev-${Date.now()}`,
      title: title.trim(),
      date: selectedIso,
      time: time.trim() || 'All day',
      subjectId: subjectId || undefined,
      kind,
    });
    setTitle('');
    setOpen(false);
    toast.success(`Scheduled for ${format(selectedDate, 'MMM d')}`);
  };

  return (
    <div className="space-y-6 pb-10">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border pb-6">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.14em] text-muted-foreground">
            04 / Calendar
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight mt-1">
            Study Schedule
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Exams, deadlines, and blocks pushed from your AI Timetable.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 bg-card border border-border rounded-md p-1">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
              aria-label="Previous month"
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <span className="font-mono text-xs font-semibold min-w-32 text-center uppercase">
              {format(currentMonth, 'MMM yyyy')}
            </span>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
              aria-label="Next month"
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
          <Button variant="outline" size="sm" onClick={() => navigate('/timetable')}>
            <CalendarRange className="w-4 h-4" />
            AI Timetable
          </Button>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <Card className="lg:col-span-3 overflow-hidden">
          <CardContent className="p-0">
            <div className="grid grid-cols-7 border-b border-border bg-muted/40">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <div
                  key={d}
                  className="py-2.5 text-center font-mono text-[10px] uppercase tracking-wider text-muted-foreground"
                >
                  {d}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7">
              {daysInRange.map((day, idx) => {
                const iso = format(day, 'yyyy-MM-dd');
                const evs = events.filter((e) => e.date === iso);
                const tks = tasks.filter((t) => t.dueDate === iso && t.status !== 'done');
                const isToday = isSameDay(day, new Date());
                const isSelected = isSameDay(day, selectedDate);
                const inMonth = isSameMonth(day, currentMonth);

                return (
                  <button
                    key={iso}
                    type="button"
                    onClick={() => setSelectedDate(day)}
                    className={cn(
                      'min-h-[96px] p-2 text-left border-b border-r border-border/70 flex flex-col gap-1 transition-colors hover:bg-accent/40',
                      !inMonth && 'opacity-40 bg-muted/20',
                      isSelected && 'bg-primary/5 ring-1 ring-inset ring-primary',
                      (idx + 1) % 7 === 0 && 'border-r-0'
                    )}
                  >
                    <span
                      className={cn(
                        'font-mono text-xs w-6 h-6 rounded-sm flex items-center justify-center tabular-nums',
                        isToday
                          ? 'bg-primary text-primary-foreground font-semibold'
                          : isSelected
                            ? 'bg-foreground text-background font-semibold'
                            : 'text-foreground'
                      )}
                    >
                      {format(day, 'd')}
                    </span>

                    <div className="space-y-1 w-full overflow-hidden">
                      {evs.slice(0, 2).map((ev) => (
                        <div
                          key={ev.id}
                          className={cn(
                            'text-[10px] px-1.5 py-0.5 rounded-sm truncate font-medium border',
                            ev.kind === 'exam' && 'bg-destructive/10 text-destructive border-destructive/20',
                            ev.kind === 'quiz' && 'bg-ochre/15 text-foreground border-ochre/30',
                            ev.kind === 'deadline' && 'bg-primary/10 text-primary border-primary/25',
                            ev.kind === 'study' && 'bg-sage/10 text-sage border-sage/25'
                          )}
                        >
                          {ev.title}
                        </div>
                      ))}
                      {tks.length > 0 && (
                        <div className="font-mono text-[9px] text-muted-foreground truncate">
                          +{tks.length} task{tks.length > 1 ? 's' : ''} due
                        </div>
                      )}
                      {evs.length > 2 && (
                        <div className="font-mono text-[9px] text-muted-foreground">
                          +{evs.length - 2} more
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card className="h-fit">
          <CardHeader className="pb-3 border-b border-border/70">
            <CardTitle className="text-lg">{format(selectedDate, 'EEEE, MMM d')}</CardTitle>
            <p className="font-mono text-[10px] text-muted-foreground">
              {dayEvents.length} event{dayEvents.length === 1 ? '' : 's'} · {dayTasks.length} task
              {dayTasks.length === 1 ? '' : 's'} due
            </p>
          </CardHeader>
          <CardContent className="p-4 space-y-3">
            {dayEvents.map((ev) => (
              <div
                key={ev.id}
                className="p-3 rounded-md bg-background border border-border flex items-start justify-between gap-2"
              >
                <div className="min-w-0">
                  <Badge variant="outline" className="text-[9px] uppercase mb-1">
                    {ev.kind}
                  </Badge>
                  <p className="text-sm font-medium leading-snug">{ev.title}</p>
                  <p className="font-mono text-[10px] text-muted-foreground flex items-center gap-1 mt-1">
                    <Clock className="w-3 h-3" /> {ev.time}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => deleteEvent(ev.id)}
                  aria-label={`Delete ${ev.title}`}
                  className="p-1 text-muted-foreground hover:text-destructive rounded"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}

            {dayTasks.map((t) => (
              <div key={t.id} className="p-3 rounded-md bg-muted/40 border border-border">
                <p className="font-mono text-[9px] uppercase text-muted-foreground mb-0.5">
                  Task Deadline
                </p>
                <p className="text-sm font-medium">{t.title}</p>
              </div>
            ))}

            {dayEvents.length === 0 && dayTasks.length === 0 && (
              <p className="text-xs text-muted-foreground text-center py-4">
                Nothing scheduled on this day yet.
              </p>
            )}

            <Button variant="primary" className="w-full" size="sm" onClick={() => setOpen(true)}>
              <Plus className="w-3.5 h-3.5" />
              Add Event
            </Button>
          </CardContent>
        </Card>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Event — {format(selectedDate, 'MMM d, yyyy')}</DialogTitle>
            <DialogDescription>Log an exam, study block, quiz, or submission deadline.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddEvent} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="ev-title" className="font-mono text-[11px] uppercase text-muted-foreground">
                Title
              </label>
              <input
                id="ev-title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., OS Unit 3 Revision"
                className="w-full h-10 bg-background border border-border rounded-md px-3 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="ev-time" className="font-mono text-[11px] uppercase text-muted-foreground">
                  Time
                </label>
                <input
                  id="ev-time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="w-full h-10 bg-background border border-border rounded-md px-3 text-sm font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="ev-kind" className="font-mono text-[11px] uppercase text-muted-foreground">
                  Type
                </label>
                <select
                  id="ev-kind"
                  value={kind}
                  onChange={(e) => setKind(e.target.value as CalendarEvent['kind'])}
                  className="w-full h-10 bg-background border border-border rounded-md px-3 text-sm"
                >
                  <option value="study">Study Block</option>
                  <option value="exam">Exam</option>
                  <option value="quiz">Quiz</option>
                  <option value="deadline">Deadline</option>
                </select>
              </div>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="ev-subj" className="font-mono text-[11px] uppercase text-muted-foreground">
                Course
              </label>
              <select
                id="ev-subj"
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="w-full h-10 bg-background border border-border rounded-md px-3 text-sm"
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} · {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary">
                Save Event
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
