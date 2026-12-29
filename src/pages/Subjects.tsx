import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Trash2, Clock, Calendar, ClipboardCheck, FileText, Pencil } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { useStore } from '@/store/useStore';
import type { Subject } from '@/types';

const INK_COLORS = [
  { label: 'Terracotta', hex: '#B94A2C' },
  { label: 'Cobalt', hex: '#2E5266' },
  { label: 'Sage', hex: '#315E51' },
  { label: 'Ochre', hex: '#C78A1E' },
  { label: 'Plum Ink', hex: '#6B4258' },
  { label: 'Charcoal', hex: '#3D3732' },
];

export default function Subjects() {
  const navigate = useNavigate();
  const { subjects, addSubject, updateSubject, deleteSubject, notes } = useStore();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Subject | null>(null);

  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [color, setColor] = useState(INK_COLORS[0].hex);
  const [targetHours, setTargetHours] = useState(30);
  const [progress, setProgress] = useState(0);
  const [examDate, setExamDate] = useState('');
  const [weakTopics, setWeakTopics] = useState('');

  const openCreate = () => {
    setEditing(null);
    setName('');
    setCode('');
    setColor(INK_COLORS[subjects.length % INK_COLORS.length].hex);
    setTargetHours(30);
    setProgress(0);
    setExamDate('');
    setWeakTopics('');
    setOpen(true);
  };

  const openEdit = (s: Subject) => {
    setEditing(s);
    setName(s.name);
    setCode(s.code);
    setColor(s.color);
    setTargetHours(s.targetHours);
    setProgress(s.progress);
    setExamDate(s.examDate ?? '');
    setWeakTopics((s.weakTopics ?? []).join(', '));
    setOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Please enter a course name.');
      return;
    }
    const parsedWeak = weakTopics
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    if (editing) {
      updateSubject(editing.id, {
        name: name.trim(),
        code: code.trim().toUpperCase() || editing.code,
        color,
        targetHours: Math.max(1, targetHours),
        progress: Math.min(100, Math.max(0, progress)),
        examDate: examDate || undefined,
        weakTopics: parsedWeak,
      });
      toast.success(`Updated ${name.trim()}`);
    } else {
      addSubject({
        id: `subj-${Date.now()}`,
        name: name.trim(),
        code: code.trim().toUpperCase() || `CRS-${Math.floor(100 + Math.random() * 900)}`,
        color,
        progress: Math.min(100, Math.max(0, progress)),
        totalHours: 0,
        targetHours: Math.max(1, targetHours),
        examDate: examDate || undefined,
        weakTopics: parsedWeak,
      });
      toast.success(`Added ${name.trim()} to your course shelf`);
    }
    setOpen(false);
  };

  return (
    <div className="space-y-8 pb-10">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border pb-6">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.14em] text-muted-foreground">
            02 / Course Shelf
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight mt-1">
            Your Subjects
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Track syllabus progress, exam dates, and weak topics used by the timetable planner.
          </p>
        </div>
        <Button variant="primary" onClick={openCreate}>
          <Plus className="w-4 h-4" />
          Add Course
        </Button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {subjects.map((subject) => {
          const noteCount = notes.filter((n) => n.subjectId === subject.id).length;
          return (
            <Card key={subject.id} className="overflow-hidden flex flex-col justify-between paper-card-hover">
              <div className="h-1.5 w-full" style={{ backgroundColor: subject.color }} />
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <Badge variant="outline" className="font-mono text-[10px]">
                    {subject.code}
                  </Badge>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(subject)}
                      aria-label={`Edit ${subject.name}`}
                      className="p-1.5 rounded-md hover:bg-accent text-muted-foreground hover:text-foreground"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        deleteSubject(subject.id);
                        toast.success(`Removed ${subject.name}`);
                      }}
                      aria-label={`Delete ${subject.name}`}
                      className="p-1.5 rounded-md hover:bg-destructive/10 text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <CardTitle className="mt-3 text-xl">{subject.name}</CardTitle>
              </CardHeader>

              <CardContent className="space-y-4 flex-1 flex flex-col justify-between">
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <div className="flex justify-between font-mono text-[11px]">
                      <span className="text-muted-foreground">SYLLABUS</span>
                      <span className="tabular-nums font-semibold">{subject.progress}%</span>
                    </div>
                    <Progress value={subject.progress} className="h-2" />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div className="bg-background border border-border rounded-md p-2.5">
                      <span className="font-mono text-[10px] uppercase text-muted-foreground flex items-center gap-1">
                        <Clock className="w-3 h-3" /> Logged
                      </span>
                      <p className="font-semibold tabular-nums mt-0.5">
                        {subject.totalHours} / {subject.targetHours}h
                      </p>
                    </div>
                    <div className="bg-background border border-border rounded-md p-2.5">
                      <span className="font-mono text-[10px] uppercase text-muted-foreground flex items-center gap-1">
                        <Calendar className="w-3 h-3" /> Exam
                      </span>
                      <p className="font-semibold tabular-nums mt-0.5">
                        {subject.examDate ?? 'Unset'}
                      </p>
                    </div>
                  </div>

                  {subject.weakTopics && subject.weakTopics.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {subject.weakTopics.map((topic) => (
                        <Badge key={topic} variant="warning" className="text-[10px]">
                          {topic}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-border/70 flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 text-xs"
                    onClick={() => navigate('/notes', { state: { subjectId: subject.id } })}
                  >
                    <FileText className="w-3.5 h-3.5" />
                    Notes ({noteCount})
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="flex-1 text-xs"
                    onClick={() => navigate('/quiz', { state: { subjectId: subject.id } })}
                  >
                    <ClipboardCheck className="w-3.5 h-3.5" />
                    Quiz
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}

        <button
          type="button"
          onClick={openCreate}
          className="border-2 border-dashed border-border rounded-lg p-8 min-h-[240px] flex flex-col items-center justify-center gap-3 text-muted-foreground hover:text-primary hover:border-primary/50 hover:bg-card/60 transition-colors"
        >
          <Plus className="w-7 h-7" />
          <span className="font-serif text-lg font-medium">Add another course</span>
        </button>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Course' : 'Add New Course'}</DialogTitle>
            <DialogDescription>
              Exam dates and weak topics directly guide AI timetable prioritization.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2 space-y-1.5">
                <label htmlFor="subj-name" className="font-mono text-[11px] uppercase text-muted-foreground">
                  Course Name
                </label>
                <input
                  id="subj-name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Computer Networks"
                  className="w-full h-10 bg-background border border-border rounded-md px-3 text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="subj-code" className="font-mono text-[11px] uppercase text-muted-foreground">
                  Code
                </label>
                <input
                  id="subj-code"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="CS-306"
                  className="w-full h-10 bg-background border border-border rounded-md px-3 text-sm font-mono uppercase"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="subj-progress" className="font-mono text-[11px] uppercase text-muted-foreground">
                  Progress (%)
                </label>
                <input
                  id="subj-progress"
                  type="number"
                  min={0}
                  max={100}
                  value={progress}
                  onChange={(e) => setProgress(Number(e.target.value))}
                  className="w-full h-10 bg-background border border-border rounded-md px-3 text-sm tabular-nums"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="subj-hours" className="font-mono text-[11px] uppercase text-muted-foreground">
                  Target Hours
                </label>
                <input
                  id="subj-hours"
                  type="number"
                  min={1}
                  max={500}
                  value={targetHours}
                  onChange={(e) => setTargetHours(Number(e.target.value))}
                  className="w-full h-10 bg-background border border-border rounded-md px-3 text-sm tabular-nums"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="subj-exam" className="font-mono text-[11px] uppercase text-muted-foreground">
                  Exam Date
                </label>
                <input
                  id="subj-exam"
                  type="date"
                  value={examDate}
                  onChange={(e) => setExamDate(e.target.value)}
                  className="w-full h-10 bg-background border border-border rounded-md px-3 text-sm"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="subj-weak" className="font-mono text-[11px] uppercase text-muted-foreground">
                Weak Topics (comma-separated)
              </label>
              <input
                id="subj-weak"
                value={weakTopics}
                onChange={(e) => setWeakTopics(e.target.value)}
                placeholder="TCP Congestion Control, Subnetting, Routing"
                className="w-full h-10 bg-background border border-border rounded-md px-3 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <span className="font-mono text-[11px] uppercase text-muted-foreground">Ink Swatch</span>
              <div className="flex gap-2.5">
                {INK_COLORS.map((swatch) => (
                  <button
                    key={swatch.hex}
                    type="button"
                    aria-label={swatch.label}
                    onClick={() => setColor(swatch.hex)}
                    className={`w-7 h-7 rounded-md border-2 transition-transform ${
                      color === swatch.hex ? 'border-foreground scale-110' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: swatch.hex }}
                  />
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary">
                {editing ? 'Save Changes' : 'Create Course'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
