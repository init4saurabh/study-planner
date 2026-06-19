import { useMemo } from 'react';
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
  LineChart,
  Line
} from 'recharts';
import { 
  TrendingUp, 
  Calendar, 
  CheckCircle2, 
  Clock, 
  Target,
  Award,
  Zap
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

const subjectData = [
  { name: 'CS 101', value: 45, color: 'hsl(var(--primary))' },
  { name: 'Math', value: 25, color: '#a855f7' },
  { name: 'Physics', value: 20, color: '#10b981' },
  { name: 'History', value: 10, color: '#f59e0b' },
];

const weeklyData = [
  { day: 'Mon', h: 4.2 },
  { day: 'Tue', h: 3.8 },
  { day: 'Wed', h: 6.5 },
  { day: 'Thu', h: 5.0 },
  { day: 'Fri', h: 4.5 },
  { day: 'Sat', h: 8.2 },
  { day: 'Sun', h: 2.1 },
];

export default function Analytics() {
  return (
    <div className="space-y-8 pb-12">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">Learning Analytics</h1>
        <p className="text-muted-foreground mt-1">Detailed insights into your study habits and progress.</p>
      </header>

      {/* Overview Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <AnalyticsStatCard 
          icon={Clock} 
          label="Total Study Time" 
          value="156.4h" 
          change="+12.5h this month"
          color="indigo"
        />
        <AnalyticsStatCard 
          icon={Target} 
          label="Topic Accuracy" 
          value="84%" 
          change="+3% from last quiz"
          color="emerald"
        />
        <AnalyticsStatCard 
          icon={Award} 
          label="Achievement Points" 
          value="1,250" 
          change="Top 5% of students"
          color="amber"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Weekly Trend */}
        <Card className="border-border/40 bg-card/50 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-primary" />
              Focus Trend
            </CardTitle>
            <CardDescription>Daily study hours over the last 7 days</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                <XAxis 
                  dataKey="day" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                />
                <Tooltip 
                  cursor={{ fill: 'hsl(var(--primary)/0.05)', radius: 8 }}
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--card))', 
                    borderRadius: '12px',
                    borderColor: 'hsl(var(--border))'
                  }}
                />
                <Bar 
                  dataKey="h" 
                  fill="hsl(var(--primary))" 
                  radius={[6, 6, 0, 0]} 
                  barSize={32}
                />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Subject Distribution */}
        <Card className="border-border/40 bg-card/50 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="text-lg">Study Distribution</CardTitle>
            <CardDescription>Time spent per subject this week</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px] flex items-center flex-col sm:flex-row">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={subjectData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={8}
                  dataKey="value"
                >
                  {subjectData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip 
                   contentStyle={{ 
                    backgroundColor: 'hsl(var(--card))', 
                    borderRadius: '12px',
                    borderColor: 'hsl(var(--border))'
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="w-full sm:w-48 space-y-3 mt-4 sm:mt-0">
              {subjectData.map((item) => (
                <div key={item.name} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                    <span className="font-medium">{item.name}</span>
                  </div>
                  <span className="text-muted-foreground">{item.value}%</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Heatmap Placeholder */}
      <Card className="border-border/40 bg-card/50 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Zap className="w-5 h-5 text-amber-500" />
             Consistency Graph
          </CardTitle>
          <CardDescription>Visual map of your daily study activity</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-1.5 justify-center">
            {Array.from({ length: 52 }).map((_, i) => (
              <div key={i} className="flex flex-col gap-1.5">
                {Array.from({ length: 7 }).map((_, j) => {
                  const intensity = Math.random();
                  return (
                    <div 
                      key={j} 
                      className={cn(
                        "w-3 h-3 rounded-sm transition-colors",
                        intensity > 0.8 ? "bg-primary" : 
                        intensity > 0.5 ? "bg-primary/60" : 
                        intensity > 0.2 ? "bg-primary/20" : "bg-accent"
                      )} 
                    />
                  );
                })}
              </div>
            ))}
          </div>
          <div className="mt-6 flex items-center justify-end gap-2 text-[10px] text-muted-foreground font-bold uppercase tracking-widest">
            <span>Less</span>
            <div className="w-3 h-3 rounded-sm bg-accent" />
            <div className="w-3 h-3 rounded-sm bg-primary/20" />
            <div className="w-3 h-3 rounded-sm bg-primary/60" />
            <div className="w-3 h-3 rounded-sm bg-primary" />
            <span>More</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function AnalyticsStatCard({ icon: Icon, label, value, change, color }: any) {
  const colors: any = {
    indigo: "text-indigo-500 bg-indigo-50 dark:bg-indigo-500/10",
    emerald: "text-emerald-500 bg-emerald-50 dark:bg-emerald-500/10",
    amber: "text-amber-500 bg-amber-50 dark:bg-amber-500/10",
  };

  return (
    <Card className="border-border/40 bg-card/40 backdrop-blur-sm">
      <CardContent className="p-6 flex items-center gap-4">
        <div className={cn("p-3 rounded-2xl", colors[color])}>
          <Icon className="w-6 h-6" />
        </div>
        <div>
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">{label}</p>
          <h3 className="text-2xl font-bold">{value}</h3>
          <p className="text-[10px] font-medium text-emerald-500 mt-0.5">{change}</p>
        </div>
      </CardContent>
    </Card>
  );
}
