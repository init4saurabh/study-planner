import { motion } from 'framer-motion';
import { Plus, Book, MoreVertical, Trash2, Edit2, Clock, BarChart } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { useStore } from '@/store/useStore';
import { cn } from '@/lib/utils';

const dummySubjects = [
  { id: '1', name: 'Computer Science', color: 'bg-indigo-500', progress: 65, totalHours: 42, topics: 12 },
  { id: '2', name: 'Advanced Mathematics', color: 'bg-violet-500', progress: 40, totalHours: 28, topics: 8 },
  { id: '3', name: 'Physics 101', color: 'bg-emerald-500', progress: 85, totalHours: 56, topics: 15 },
  { id: '4', name: 'Economics', color: 'bg-amber-500', progress: 20, totalHours: 12, topics: 5 },
  { id: '5', name: 'Organic Chemistry', color: 'bg-rose-500', progress: 30, totalHours: 18, topics: 10 },
  { id: '6', name: 'World History', color: 'bg-cyan-500', progress: 55, totalHours: 34, topics: 14 },
];

export default function Subjects() {
  const { subjects, deleteSubject } = useStore();
  
  // Use dummy if store empty for demo
  const displaySubjects = subjects.length > 0 ? subjects : dummySubjects;

  return (
    <div className="space-y-8 pb-12">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Your Subjects</h1>
          <p className="text-muted-foreground mt-1">Manage your courses and track long-term progress.</p>
        </div>
        <Button variant="premium">
          <Plus className="w-4 h-4 mr-2" />
          Add New Subject
        </Button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {displaySubjects.map((subject, index) => (
          <motion.div
            key={subject.id}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: index * 0.05, duration: 0.3 }}
          >
            <Card className="overflow-hidden border-border/40 hover:border-primary/30 transition-all group">
              <CardHeader className="pb-4">
                <div className="flex justify-between items-start">
                  <div className={cn("p-2 rounded-xl text-white shadow-lg shadow-current/20", subject.color)}>
                    <Book className="w-5 h-5" />
                  </div>
                  <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity">
                    <MoreVertical className="w-4 h-4" />
                  </Button>
                </div>
                <CardTitle className="mt-4 text-xl">{subject.name}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm font-medium">
                    <span className="text-muted-foreground">Progress</span>
                    <span>{subject.progress}%</span>
                  </div>
                  <Progress value={subject.progress} className="h-2" />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-accent/40 rounded-xl p-3 border border-border/10">
                    <div className="flex items-center gap-2 text-muted-foreground mb-1">
                      <Clock className="w-3 h-3" />
                      <span className="text-[10px] font-bold uppercase tracking-wider">Hours</span>
                    </div>
                    <p className="text-lg font-bold">{subject.totalHours}h</p>
                  </div>
                  <div className="bg-accent/40 rounded-xl p-3 border border-border/10">
                    <div className="flex items-center gap-2 text-muted-foreground mb-1">
                      <BarChart className="w-3 h-3" />
                      <span className="text-[10px] font-bold uppercase tracking-wider">Topics</span>
                    </div>
                    <p className="text-lg font-bold">{(subject as any).topics || 0}</p>
                  </div>
                </div>
                
                <div className="pt-2 flex gap-2">
                  <Button variant="secondary" className="flex-1 text-xs h-9 rounded-lg">
                    View Details
                  </Button>
                  <Button variant="outline" size="icon" className="h-9 w-9 rounded-lg text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 border-none">
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
        
        <button className="border-2 border-dashed border-border/40 rounded-2xl p-8 flex flex-col items-center justify-center gap-4 text-muted-foreground hover:text-primary hover:border-primary/40 hover:bg-primary/5 transition-all group">
          <div className="p-4 rounded-full bg-accent group-hover:bg-primary/10 transition-colors">
            <Plus className="w-8 h-8" />
          </div>
          <p className="font-semibold">Add excitement to your study</p>
        </button>
      </div>
    </div>
  );
}
