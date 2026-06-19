import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { 
  Clock, 
  Flame, 
  CheckCircle2, 
  AlertCircle,
  TrendingUp,
  Plus
} from 'lucide-react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';
import { format } from 'date-fns';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useStore } from '@/store/useStore';

const dummyChartData = [
  { name: 'Mon', hours: 4 },
  { name: 'Tue', hours: 6 },
  { name: 'Wed', hours: 3 },
  { name: 'Thu', hours: 8 },
  { name: 'Fri', hours: 5 },
  { name: 'Sat', hours: 2 },
  { name: 'Sun', hours: 4 },
];

export default function Dashboard() {
  const { profile, tasks, sessions, subjects } = useStore();
  
  const completedTasks = tasks.filter(t => t.status === 'done').length;
  const pendingTasks = tasks.length - completedTasks;
  
  const todayStudyHours = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    const todaySessions = sessions.filter(s => s.startTime.startsWith(today) && s.type === 'work');
    return (todaySessions.reduce((acc, s) => acc + s.duration, 0) / 60).toFixed(1);
  }, [sessions]);

  return (
    <div className="space-y-8 pb-12">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <h1 className="text-4xl font-bold tracking-tight bg-gradient-to-r from-foreground to-foreground/50 bg-clip-text text-transparent">
            Welcome back, {profile.name}
          </h1>
          <p className="text-muted-foreground mt-1 font-medium">
            {format(new Date(), 'EEEE, MMMM do yyyy')}
          </p>
        </motion.div>
        
        <Button variant="premium" size="lg" className="h-12 shadow-primary/20">
          <Plus className="w-5 h-5 mr-2" />
          Start Study Session
        </Button>
      </header>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          icon={Clock} 
          label="Today's Study" 
          value={`${todayStudyHours}h`} 
          subValue="+12% from yesterday"
          color="indigo"
          delay={0.1}
        />
        <StatCard 
          icon={Flame} 
          label="Weekly Streak" 
          value={`${profile.streak} Days`} 
          subValue="Keep it up!"
          color="orange"
          delay={0.2}
        />
        <StatCard 
          icon={CheckCircle2} 
          label="Tasks Completed" 
          value={`${completedTasks}/${tasks.length}`} 
          subValue={`${pendingTasks} remaining`}
          color="emerald"
          delay={0.3}
        />
        <StatCard 
          icon={AlertCircle} 
          label="Upcoming Deadlines" 
          value="3" 
          subValue="2 highly urgent"
          color="rose"
          delay={0.4}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Chart */}
        <Card className="lg:col-span-2 overflow-hidden border-border/40 bg-card/50 backdrop-blur-sm">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-xl flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-primary" />
              Study Activity
            </CardTitle>
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" className="text-xs h-7">Week</Button>
              <Button variant="secondary" size="sm" className="text-xs h-7">Month</Button>
            </div>
          </CardHeader>
          <CardContent className="h-[350px] pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dummyChartData}>
                <defs>
                  <linearGradient id="colorHours" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                  dy={10}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--card))', 
                    borderColor: 'hsl(var(--border))',
                    borderRadius: '12px',
                    boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)'
                  }}
                  cursor={{ stroke: 'hsl(var(--primary))', strokeWidth: 2, strokeDasharray: '5 5' }}
                />
                <Area 
                  type="monotone" 
                  dataKey="hours" 
                  stroke="hsl(var(--primary))" 
                  strokeWidth={3}
                  fillOpacity={1} 
                  fill="url(#colorHours)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Upcoming Deadlines */}
        <Card className="border-border/40 bg-card/50 backdrop-blur-sm">
          <CardHeader>
            <CardTitle>Next Deadlines</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <DeadlineItem 
              title="Database Management Quiz" 
              date="Jun 22, 2026" 
              priority="high"
              subject="Computer Science"
            />
            <DeadlineItem 
              title="Algorithm Essay" 
              date="Jun 24, 2026" 
              priority="medium"
              subject="Adv. Algos"
            />
            <DeadlineItem 
              title="Physics Lab Report" 
              date="Jun 25, 2026" 
              priority="low"
              subject="Physics 101"
            />
            <Button variant="outline" className="w-full mt-4 rounded-xl border-dashed">
              View All Deadlines
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, subValue, color, delay }: any) {
  const colorMap: any = {
    indigo: "text-indigo-500 bg-indigo-50 dark:bg-indigo-500/10",
    orange: "text-orange-500 bg-orange-50 dark:bg-orange-500/10",
    emerald: "text-emerald-500 bg-emerald-50 dark:bg-emerald-500/10",
    rose: "text-rose-500 bg-rose-50 dark:bg-rose-500/10",
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.5 }}
    >
      <Card className="overflow-hidden border-border/40 bg-card/40 backdrop-blur-sm group hover:border-primary/20 transition-all cursor-default">
        <CardContent className="p-6">
          <div className="flex justify-between items-start mb-4">
            <div className={cn("p-2.5 rounded-xl transition-transform group-hover:scale-110 duration-200", colorMap[color])}>
              <Icon className="w-5 h-5" />
            </div>
          </div>
          <div className="space-y-1">
            <p className="text-sm font-medium text-muted-foreground">{label}</p>
            <h3 className="text-2xl font-bold tracking-tight">{value}</h3>
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <span className={cn(color === 'rose' ? 'text-rose-500' : 'text-emerald-500')}>
                {subValue}
              </span>
            </p>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

function DeadlineItem({ title, date, priority, subject }: any) {
  const priorityColors: any = {
    high: "bg-rose-500",
    medium: "bg-amber-500",
    low: "bg-emerald-500",
  };

  return (
    <div className="flex items-start gap-4 p-3 rounded-xl hover:bg-accent/50 transition-colors group">
      <div className={cn("w-1.5 h-10 rounded-full mt-1 shrink-0", priorityColors[priority])} />
      <div className="flex-1 min-w-0">
        <h4 className="text-sm font-semibold truncate group-hover:text-primary transition-colors">{title}</h4>
        <div className="flex items-center gap-2 mt-1">
          <span className="text-[10px] uppercase font-bold text-muted-foreground">{subject}</span>
          <span className="text-[10px] text-muted-foreground">•</span>
          <span className="text-[10px] text-muted-foreground">{date}</span>
        </div>
      </div>
    </div>
  );
}

function cn(...inputs: any) {
  return inputs.filter(Boolean).join(" ");
}
