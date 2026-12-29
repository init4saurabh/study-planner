import { useMemo, useState } from 'react';
import {
  DndContext,
  DragOverlay,
  closestCorners,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  useDroppable,
} from '@dnd-kit/core';
import type { DragStartEvent, DragOverEvent, DragEndEvent } from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Plus, Search, Calendar, Flag, Trash2, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { useStore } from '@/store/useStore';
import type { Task, TaskStatus, Priority } from '@/types';
import { cn } from '@/lib/utils';

const COLUMNS: { id: TaskStatus; label: string; hint: string }[] = [
  { id: 'todo', label: 'To Do', hint: 'Queued work' },
  { id: 'in-progress', label: 'In Progress', hint: 'Active focus' },
  { id: 'done', label: 'Done', hint: 'Completed' },
];

export default function Planner() {
  const { tasks, subjects, addTask, updateTask, deleteTask, reorderTasks } = useStore();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [filterText, setFilterText] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<'all' | Priority>('all');
  const [open, setOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState(subjects[0]?.id ?? '');
  const [dueDate, setDueDate] = useState(new Date().toISOString().split('T')[0]);
  const [priority, setPriority] = useState<Priority>('medium');
  const [status, setStatus] = useState<TaskStatus>('todo');

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const visibleTasks = useMemo(() => {
    return tasks.filter((t) => {
      const matchText = t.title.toLowerCase().includes(filterText.trim().toLowerCase());
      const matchPriority = priorityFilter === 'all' || t.priority === priorityFilter;
      return matchText && matchPriority;
    });
  }, [tasks, filterText, priorityFilter]);

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  };

  const handleDragOver = (event: DragOverEvent) => {
    const { active, over } = event;
    if (!over) return;
    const activeTask = tasks.find((t) => t.id === active.id);
    if (!activeTask) return;

    const overCol = COLUMNS.find((c) => c.id === over.id);
    if (overCol && activeTask.status !== overCol.id) {
      updateTask(activeTask.id, { status: overCol.id });
      return;
    }

    const overTask = tasks.find((t) => t.id === over.id);
    if (overTask && activeTask.status !== overTask.status) {
      updateTask(activeTask.id, { status: overTask.status });
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveId(null);
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = tasks.findIndex((t) => t.id === active.id);
    const newIndex = tasks.findIndex((t) => t.id === over.id);
    if (oldIndex !== -1 && newIndex !== -1) {
      reorderTasks(arrayMove(tasks, oldIndex, newIndex));
    }
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addTask({
      id: `task-${Date.now()}`,
      title: title.trim(),
      subjectId: subjectId || subjects[0]?.id || '',
      dueDate,
      priority,
      status,
    });
    setTitle('');
    setOpen(false);
    toast.success('Task added to board');
  };

  const openNewInColumn = (col: TaskStatus) => {
    setStatus(col);
    setSubjectId(subjects[0]?.id ?? '');
    setOpen(true);
  };

  const activeTask = activeId ? tasks.find((t) => t.id === activeId) : null;

  return (
    <div className="space-y-6 pb-10">
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-border pb-6">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.14em] text-muted-foreground">
            03 / Task Board
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight mt-1">
            Study Planner
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Drag cards across columns to update status, or filter by priority.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder="Filter tasks…"
              aria-label="Filter tasks"
              className="h-9 pl-9 pr-3 w-52 bg-card border border-border rounded-md text-sm"
            />
          </div>
          <select
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as 'all' | Priority)}
            className="h-9 px-3 bg-card border border-border rounded-md text-sm"
          >
            <option value="all">All priorities</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
          <Button variant="primary" onClick={() => openNewInColumn('todo')}>
            <Plus className="w-4 h-4" />
            New Task
          </Button>
        </div>
      </header>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
      >
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
          {COLUMNS.map((col) => (
            <Column
              key={col.id}
              id={col.id}
              label={col.label}
              hint={col.hint}
              tasks={visibleTasks.filter((t) => t.status === col.id)}
              subjects={subjects}
              onAdd={() => openNewInColumn(col.id)}
              onDelete={(id) => {
                deleteTask(id);
                toast.success('Task deleted');
              }}
              onToggleDone={(task) =>
                updateTask(task.id, { status: task.status === 'done' ? 'todo' : 'done' })
              }
            />
          ))}
        </div>

        <DragOverlay>
          {activeTask ? (
            <TaskCard
              task={activeTask}
              subjectCode={subjects.find((s) => s.id === activeTask.subjectId)?.code}
              subjectColor={subjects.find((s) => s.id === activeTask.subjectId)?.color}
              isOverlay
            />
          ) : null}
        </DragOverlay>
      </DndContext>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New Study Task</DialogTitle>
            <DialogDescription>Add an actionable assignment or revision item.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="task-title" className="font-mono text-[11px] uppercase text-muted-foreground">
                Title
              </label>
              <input
                id="task-title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Solve 10 SQL join exercises"
                className="w-full h-10 bg-background border border-border rounded-md px-3 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="task-subj" className="font-mono text-[11px] uppercase text-muted-foreground">
                  Course
                </label>
                <select
                  id="task-subj"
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
              <div className="space-y-1.5">
                <label htmlFor="task-due" className="font-mono text-[11px] uppercase text-muted-foreground">
                  Due Date
                </label>
                <input
                  id="task-due"
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full h-10 bg-background border border-border rounded-md px-3 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="task-prio" className="font-mono text-[11px] uppercase text-muted-foreground">
                  Priority
                </label>
                <select
                  id="task-prio"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as Priority)}
                  className="w-full h-10 bg-background border border-border rounded-md px-3 text-sm"
                >
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="task-status" className="font-mono text-[11px] uppercase text-muted-foreground">
                  Column
                </label>
                <select
                  id="task-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as TaskStatus)}
                  className="w-full h-10 bg-background border border-border rounded-md px-3 text-sm"
                >
                  {COLUMNS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary">
                Add Task
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Column({
  id,
  label,
  hint,
  tasks,
  subjects,
  onAdd,
  onDelete,
  onToggleDone,
}: {
  id: TaskStatus;
  label: string;
  hint: string;
  tasks: Task[];
  subjects: { id: string; code: string; color: string }[];
  onAdd: () => void;
  onDelete: (id: string) => void;
  onToggleDone: (task: Task) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id });

  return (
    <div
      ref={setNodeRef}
      className={cn(
        'rounded-lg border border-border bg-card/70 p-4 min-h-[420px] flex flex-col gap-3 transition-colors',
        isOver && 'border-primary bg-primary/5'
      )}
    >
      <div className="flex items-center justify-between pb-2 border-b border-border/70">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-serif text-base font-semibold">{label}</h2>
            <Badge variant="secondary" className="tabular-nums">
              {tasks.length}
            </Badge>
          </div>
          <p className="font-mono text-[10px] text-muted-foreground">{hint}</p>
        </div>
        <Button variant="ghost" size="icon" onClick={onAdd} aria-label={`Add task to ${label}`}>
          <Plus className="w-4 h-4" />
        </Button>
      </div>

      <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
        <div className="space-y-3 flex-1">
          {tasks.map((task) => {
            const subj = subjects.find((s) => s.id === task.subjectId);
            return (
              <SortableTaskCard
                key={task.id}
                task={task}
                subjectCode={subj?.code}
                subjectColor={subj?.color}
                onDelete={() => onDelete(task.id)}
                onToggleDone={() => onToggleDone(task)}
              />
            );
          })}
          {tasks.length === 0 && (
            <div className="border border-dashed border-border rounded-md py-10 text-center text-xs text-muted-foreground">
              Drop tasks here
            </div>
          )}
        </div>
      </SortableContext>
    </div>
  );
}

function SortableTaskCard({
  task,
  subjectCode,
  subjectColor,
  onDelete,
  onToggleDone,
}: {
  task: Task;
  subjectCode?: string;
  subjectColor?: string;
  onDelete: () => void;
  onToggleDone: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.35 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <TaskCard
        task={task}
        subjectCode={subjectCode}
        subjectColor={subjectColor}
        onDelete={onDelete}
        onToggleDone={onToggleDone}
      />
    </div>
  );
}

function TaskCard({
  task,
  subjectCode,
  subjectColor,
  isOverlay,
  onDelete,
  onToggleDone,
}: {
  task: Task;
  subjectCode?: string;
  subjectColor?: string;
  isOverlay?: boolean;
  onDelete?: () => void;
  onToggleDone?: () => void;
}) {
  const badgeVariant =
    task.priority === 'high' ? 'error' : task.priority === 'medium' ? 'warning' : 'success';

  return (
    <Card
      className={cn(
        'cursor-grab active:cursor-grabbing group',
        isOverlay && 'shadow-paper-lg rotate-1 border-primary'
      )}
    >
      <CardContent className="p-3.5 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <p
            className={cn(
              'text-sm font-medium leading-snug',
              task.status === 'done' && 'line-through text-muted-foreground'
            )}
          >
            {task.title}
          </p>
          <div className="flex items-center gap-0.5 shrink-0">
            {onToggleDone && (
              <button
                type="button"
                aria-label="Toggle done"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleDone();
                }}
                onPointerDown={(e) => e.stopPropagation()}
                className="p-1 rounded hover:bg-accent text-muted-foreground hover:text-sage"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                aria-label="Delete task"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete();
                }}
                onPointerDown={(e) => e.stopPropagation()}
                className="p-1 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {subjectCode && (
            <Badge variant="outline" className="gap-1.5 text-[10px]">
              <span
                className="w-1.5 h-1.5 rounded-full"
                style={{ backgroundColor: subjectColor ?? 'hsl(var(--primary))' }}
              />
              {subjectCode}
            </Badge>
          )}
          <Badge variant={badgeVariant} className="text-[10px] capitalize">
            <Flag className="w-2.5 h-2.5 mr-1" />
            {task.priority}
          </Badge>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-border/60 font-mono text-[10px] text-muted-foreground">
          <span className="flex items-center gap-1">
            <Calendar className="w-3 h-3" />
            {task.dueDate}
          </span>
          {task.estimatedMinutes && <span>{task.estimatedMinutes}m est.</span>}
        </div>
      </CardContent>
    </Card>
  );
}
