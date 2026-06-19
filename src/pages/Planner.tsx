import { useState, useMemo } from 'react';
import { 
  DndContext, 
  DragOverlay, 
  closestCorners, 
  KeyboardSensor, 
  PointerSensor, 
  useSensor, 
  useSensors,
} from '@dnd-kit/core';
import type {
  DragStartEvent,
  DragOverEvent,
  DragEndEvent,
} from '@dnd-kit/core';
import { 
  arrayMove, 
  SortableContext, 
  sortableKeyboardCoordinates, 
  verticalListSortingStrategy 
} from '@dnd-kit/sortable';
import { Plus, Filter, Search, MoreHorizontal, Calendar, Flag } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useStore } from '@/store/useStore';
import type { Task, TaskStatus, Priority } from '@/types';
import { cn } from '@/lib/utils';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

const COLUMNS: { id: TaskStatus; label: string }[] = [
  { id: 'todo', label: 'To Do' },
  { id: 'in-progress', label: 'In Progress' },
  { id: 'done', label: 'Done' },
];

const dummyTasks: Task[] = [
  { id: 't1', title: 'Review Database Chapter 4', subjectId: '1', dueDate: '2026-06-22', priority: 'high', status: 'todo' },
  { id: 't2', title: 'Complete Physics Practice Set', subjectId: '3', dueDate: '2026-06-21', priority: 'medium', status: 'todo' },
  { id: 't3', title: 'Draft History Essay Outline', subjectId: '6', dueDate: '2026-06-25', priority: 'low', status: 'in-progress' },
  { id: 't4', title: 'Math Problem Set 5', subjectId: '2', dueDate: '2026-06-20', priority: 'high', status: 'done' },
];

export default function Planner() {
  const { tasks, reorderTasks, updateTask } = useStore();
  const [activeId, setActiveId] = useState<string | null>(null);
  
  const displayTasks = useMemo(() => tasks.length > 0 ? tasks : dummyTasks, [tasks]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  };

  const handleDragOver = (event: DragOverEvent) => {
    const { active, over } = event;
    if (!over) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    const activeTask = displayTasks.find((t) => t.id === activeId);
    if (!activeTask) return;

    // Check if over a column
    const isOverAColumn = COLUMNS.some((col) => col.id === overId);
    
    if (isOverAColumn) {
      if (activeTask.status !== overId) {
        updateTask(activeId, { status: overId as TaskStatus });
      }
      return;
    }

    const overTask = displayTasks.find((t) => t.id === overId);
    if (overTask && activeTask.status !== overTask.status) {
      updateTask(activeId, { status: overTask.status });
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveId(null);
    const { active, over } = event;
    if (!over) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    if (activeId !== overId) {
        const oldIndex = displayTasks.findIndex((t) => t.id === activeId);
        const newIndex = displayTasks.findIndex((t) => t.id === overId);
        
        if (newIndex !== -1) {
            reorderTasks(arrayMove(displayTasks, oldIndex, newIndex));
        }
    }
  };

  return (
    <div className="space-y-8 h-[calc(100vh-12rem)] flex flex-col">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 shrink-0">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Study Planner</h1>
          <p className="text-muted-foreground mt-1 text-sm font-medium">Organize your tasks and stay ahead of deadlines.</p>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input 
              type="text" 
              placeholder="Filter tasks..." 
              className="bg-accent/50 border-border/20 rounded-xl py-2 pl-10 pr-4 text-sm w-64 focus:ring-2 focus:ring-primary/20 transition-all outline-none"
            />
          </div>
          <Button variant="outline" size="icon" className="rounded-xl">
            <Filter className="w-4 h-4" />
          </Button>
          <Button variant="premium" className="rounded-xl">
            <Plus className="w-4 h-4 mr-2" />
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
        <div className="flex gap-6 h-full overflow-x-auto pb-4">
          {COLUMNS.map((col) => (
            <Column 
              key={col.id} 
              id={col.id} 
              label={col.label} 
              tasks={displayTasks.filter((t) => t.status === col.id)} 
            />
          ))}
        </div>

        <DragOverlay>
          {activeId ? (
            <TaskCard 
              task={displayTasks.find((t) => t.id === activeId)!} 
              isOverlay 
            />
          ) : null}
        </DragOverlay>
      </DndContext>
    </div>
  );
}

function Column({ id, label, tasks }: { id: string; label: string; tasks: Task[] }) {
  return (
    <div className="flex flex-col flex-1 min-w-[320px] bg-accent/20 rounded-2xl p-4 border border-border/50">
      <div className="flex items-center justify-between mb-4 px-2">
        <div className="flex items-center gap-2">
          <h3 className="font-bold text-sm uppercase tracking-wider">{label}</h3>
          <Badge variant="secondary" className="rounded-md font-bold px-1.5 h-5 min-w-5 flex items-center justify-center">
            {tasks.length}
          </Badge>
        </div>
        <Button variant="ghost" size="icon" className="h-8 w-8">
          <MoreHorizontal className="w-4 h-4" />
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto space-y-4 pr-1 custom-scrollbar">
        <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
          {tasks.map((task) => (
            <SortableTaskCard key={task.id} task={task} />
          ))}
        </SortableContext>
        
        {tasks.length === 0 && (
          <div className="h-32 border-2 border-dashed border-border/40 rounded-xl flex flex-col items-center justify-center text-muted-foreground gap-2">
            <p className="text-xs font-medium">No tasks yet</p>
            <Button variant="ghost" size="sm" className="text-[10px] h-7">
              <Plus className="w-3 h-3 mr-1" /> Add Task
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

function SortableTaskCard({ task }: { task: Task }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id: task.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.3 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <TaskCard task={task} />
    </div>
  );
}

function TaskCard({ task, isOverlay }: { task: Task; isOverlay?: boolean }) {
  const priorityInfo = {
    high: { color: 'error', label: 'High' },
    medium: { color: 'warning', label: 'Medium' },
    low: { color: 'success', label: 'Low' },
  }[task.priority];

  return (
    <Card className={cn(
      "border-border/40 hover:border-primary/30 transition-all cursor-grab active:cursor-grabbing group shadow-sm",
      isOverlay && "rotate-3 shadow-xl scale-105"
    )}>
      <CardContent className="p-4 space-y-4">
        <div className="flex justify-between items-start gap-2">
          <h4 className="font-semibold text-sm leading-snug group-hover:text-primary transition-colors">
            {task.title}
          </h4>
        </div>

        <div className="flex flex-wrap gap-2">
          <Badge variant="secondary" className="rounded-md font-medium text-[10px] px-1.5">
            CS 101
          </Badge>
          <Badge variant={priorityInfo.color as any} className="rounded-md font-bold text-[10px] px-1.5">
            <Flag className="w-2 h-2 mr-1" />
            {priorityInfo.label}
          </Badge>
        </div>

        <div className="pt-2 border-t border-border/50 flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <Calendar className="w-3 h-3" />
            <span className="text-[11px] font-medium">{task.dueDate}</span>
          </div>
          <div className="flex -space-x-2">
             <div className="w-6 h-6 rounded-full bg-indigo-500 border-2 border-background ring-1 ring-border/20 flex items-center justify-center text-[8px] text-white font-bold">
               S
             </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
