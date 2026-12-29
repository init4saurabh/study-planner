import { useState, useEffect, useCallback } from 'react';
import { format } from 'date-fns';
import { Play, Pause, RotateCcw, Volume2, VolumeX, Check, History } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useStore } from '@/store/useStore';
import { cn } from '@/lib/utils';

const PRESETS = [
  { id: 'classic', label: '25 / 5', work: 25, breakMin: 5 },
  { id: 'deep', label: '50 / 10', work: 50, breakMin: 10 },
  { id: 'sprint', label: '15 / 3', work: 15, breakMin: 3 },
];

function playBell() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(528, ctx.currentTime);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.2);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 1.25);
  } catch {
    // Audio optional
  }
}

export default function Timer() {
  const { subjects, sessions, addSession, profile } = useStore();
  const [presetId, setPresetId] = useState('classic');
  const preset = PRESETS.find((p) => p.id === presetId) ?? PRESETS[0];

  const [mode, setMode] = useState<'work' | 'break'>('work');
  const [selectedSubjectId, setSelectedSubjectId] = useState(subjects[0]?.id ?? '');
  const [timeLeft, setTimeLeft] = useState(preset.work * 60);
  const [isActive, setIsActive] = useState(false);
  const [isMuted, setIsMuted] = useState(false);

  const totalTime = (mode === 'work' ? preset.work : preset.breakMin) * 60;
  const elapsedFraction = 1 - timeLeft / totalTime;
  const radius = 122;
  const circumference = 2 * Math.PI * radius;

  const completeSession = useCallback(() => {
    if (!isMuted) playBell();
    if (mode === 'work') {
      addSession({
        id: `sess-${Date.now()}`,
        subjectId: selectedSubjectId || subjects[0]?.id || '',
        startTime: new Date().toISOString(),
        duration: preset.work,
        type: 'work',
      });
      toast.success(`Logged ${preset.work}m focus session.`);
    } else {
      toast.success('Break complete — ready for your next block.');
    }
  }, [isMuted, mode, addSession, selectedSubjectId, subjects, preset.work]);

  useEffect(() => {
    if (!isActive) return;
    const id = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setIsActive(false);
          completeSession();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [isActive, completeSession]);

  const applyPreset = (id: string) => {
    const next = PRESETS.find((p) => p.id === id) ?? PRESETS[0];
    setPresetId(id);
    setIsActive(false);
    setTimeLeft((mode === 'work' ? next.work : next.breakMin) * 60);
  };

  const switchMode = (m: 'work' | 'break') => {
    setMode(m);
    setIsActive(false);
    setTimeLeft((m === 'work' ? preset.work : preset.breakMin) * 60);
  };

  const reset = () => {
    setIsActive(false);
    setTimeLeft(totalTime);
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const today = new Date().toISOString().split('T')[0];
  const todayMins = sessions
    .filter((s) => s.startTime.startsWith(today) && s.type === 'work')
    .reduce((sum, s) => sum + s.duration, 0);
  const dailyPct = Math.min(100, Math.round((todayMins / (Math.max(1, profile.dailyGoalHours) * 60)) * 100));

  const recentSessions = [...sessions].reverse().slice(0, 6);

  return (
    <div className="space-y-8 pb-10">
      <header className="border-b border-border pb-6">
        <p className="font-mono text-xs uppercase tracking-[0.14em] text-muted-foreground">
          05 / Focus Clock
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight mt-1">
          Desk Timer
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Completed sessions automatically update your course hours, analytics, and daily streak.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Dial */}
        <Card className="lg:col-span-7 p-8 flex flex-col items-center gap-6">
          <div className="flex flex-wrap items-center justify-center gap-2">
            {PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyPreset(p.id)}
                className={cn(
                  'px-3 py-1 rounded-sm font-mono text-xs border transition-colors',
                  presetId === p.id
                    ? 'bg-foreground text-background border-foreground'
                    : 'bg-background text-muted-foreground border-border hover:text-foreground'
                )}
              >
                {p.label} min
              </button>
            ))}
          </div>

          <div className="relative w-72 h-72 flex items-center justify-center">
            <svg viewBox="0 0 280 280" className="w-full h-full -rotate-90">
              <circle
                cx="140"
                cy="140"
                r={radius}
                fill="none"
                stroke="hsl(var(--border))"
                strokeWidth="8"
              />
              <circle
                cx="140"
                cy="140"
                r={radius}
                fill="none"
                stroke={mode === 'work' ? 'hsl(var(--primary))' : 'hsl(var(--sage))'}
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={circumference * elapsedFraction}
                className="transition-[stroke-dashoffset] duration-700 ease-linear"
              />
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-mono text-5xl sm:text-6xl font-semibold tabular-nums tracking-tight">
                {formatTime(timeLeft)}
              </span>
              <Badge variant={mode === 'work' ? 'primary' : 'success'} className="mt-3 uppercase">
                {mode === 'work' ? 'Deep Focus' : 'Recovery Break'}
              </Badge>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Button variant="outline" size="icon" onClick={reset} aria-label="Reset timer">
              <RotateCcw className="w-4 h-4" />
            </Button>
            <Button
              variant={mode === 'work' ? 'primary' : 'sage'}
              size="lg"
              className="px-8"
              onClick={() => setIsActive((v) => !v)}
            >
              {isActive ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {isActive ? 'Pause' : 'Start'}
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={() => setIsMuted((v) => !v)}
              aria-label={isMuted ? 'Unmute bell' : 'Mute bell'}
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </Button>
          </div>

          <div className="flex gap-2 p-1 rounded-md bg-muted border border-border">
            <button
              type="button"
              onClick={() => switchMode('work')}
              className={cn(
                'px-5 py-1.5 rounded-sm text-xs font-semibold transition-colors',
                mode === 'work' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground'
              )}
            >
              Study Session
            </button>
            <button
              type="button"
              onClick={() => switchMode('break')}
              className={cn(
                'px-5 py-1.5 rounded-sm text-xs font-semibold transition-colors',
                mode === 'break' ? 'bg-card text-sage shadow-sm' : 'text-muted-foreground'
              )}
            >
              Short Break
            </button>
          </div>
        </Card>

        {/* Controls & log */}
        <div className="lg:col-span-5 space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>Active Course</CardTitle>
              <CardDescription>Choose where this focus block gets credited.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <select
                aria-label="Course for focus session"
                value={selectedSubjectId}
                onChange={(e) => setSelectedSubjectId(e.target.value)}
                className="w-full h-10 bg-background border border-border rounded-md px-3 text-sm"
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} · {s.name}
                  </option>
                ))}
              </select>

              <div className="space-y-1.5">
                <div className="flex justify-between font-mono text-[11px] text-muted-foreground">
                  <span>TODAY’S GOAL</span>
                  <span className="tabular-nums">
                    {(todayMins / 60).toFixed(1)} / {profile.dailyGoalHours}h ({dailyPct}%)
                  </span>
                </div>
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div className="h-full bg-sage transition-all" style={{ width: `${dailyPct}%` }} />
                </div>
              </div>

              <Button
                variant="outline"
                size="sm"
                className="w-full"
                onClick={() => {
                  addSession({
                    id: `sess-${Date.now()}`,
                    subjectId: selectedSubjectId || subjects[0]?.id || '',
                    startTime: new Date().toISOString(),
                    duration: preset.work,
                    type: 'work',
                  });
                  toast.success(`Manually logged ${preset.work}m block.`);
                }}
              >
                <Check className="w-3.5 h-3.5" />
                Log Completed {preset.work}m Block
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <History className="w-4 h-4 text-muted-foreground" />
                Recent Sessions
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {recentSessions.length === 0 ? (
                <p className="text-xs text-muted-foreground py-3">No sessions recorded yet.</p>
              ) : (
                recentSessions.map((sess) => {
                  const subj = subjects.find((s) => s.id === sess.subjectId);
                  return (
                    <div
                      key={sess.id}
                      className="flex items-center justify-between py-2 border-b border-border/60 last:border-0 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="font-medium truncate">{subj?.name ?? 'General Study'}</p>
                        <p className="font-mono text-[10px] text-muted-foreground">
                          {format(new Date(sess.startTime), 'MMM d · HH:mm')}
                        </p>
                      </div>
                      <Badge variant="outline" className="tabular-nums shrink-0">
                        {sess.duration}m
                      </Badge>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
