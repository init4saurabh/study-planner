import { useState, useMemo } from 'react';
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
  addDays, 
  eachDayOfInterval 
} from 'date-fns';
import { 
  ChevronLeft, 
  ChevronRight, 
  Calendar as CalendarIcon, 
  Plus,
  Clock,
  MoreVertical
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';

export default function Calendar() {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());

  const daysInRange = useMemo(() => {
    const start = startOfWeek(startOfMonth(currentMonth));
    const end = endOfWeek(endOfMonth(currentMonth));
    return eachDayOfInterval({ start, end });
  }, [currentMonth]);

  const nextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));
  const prevMonth = () => setCurrentMonth(subMonths(currentMonth, 1));

  return (
    <div className="space-y-8 pb-12">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Study Calendar</h1>
          <p className="text-muted-foreground mt-1">Schedule your sessions and track upcoming deadlines.</p>
        </div>
        
        <div className="flex items-center gap-3 bg-accent/40 p-1 rounded-xl border border-border/50">
          <Button variant="ghost" size="icon" onClick={prevMonth} className="h-8 w-8 rounded-lg">
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <span className="text-sm font-bold min-w-32 text-center uppercase tracking-widest">
            {format(currentMonth, 'MMMM yyyy')}
          </span>
          <Button variant="ghost" size="icon" onClick={nextMonth} className="h-8 w-8 rounded-lg">
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Calendar Grid */}
        <Card className="lg:col-span-3 border-border/40 bg-card/50 backdrop-blur-sm overflow-hidden">
          <CardContent className="p-0">
            <div className="grid grid-cols-7 border-b border-border/50">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                <div key={day} className="py-4 text-center text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                  {day}
                </div>
              ))}
            </div>
            
            <div className="grid grid-cols-7">
              {daysInRange.map((day, i) => {
                const isSelected = isSameDay(day, selectedDate);
                const isToday = isSameDay(day, new Date());
                const isCurrentMonth = isSameMonth(day, currentMonth);
                
                return (
                  <div 
                    key={day.toString()}
                    onClick={() => setSelectedDate(day)}
                    className={cn(
                      "min-h-32 p-2 border-r border-b border-border/50 transition-all cursor-pointer hover:bg-accent/30",
                      !isCurrentMonth && "bg-accent/10 opacity-40",
                      isSelected && "bg-primary/5 ring-1 ring-inset ring-primary/20",
                      (i + 1) % 7 === 0 && "border-r-0"
                    )}
                  >
                    <div className="flex justify-between items-start mb-2">
                       <span className={cn(
                         "flex items-center justify-center w-7 h-7 text-xs font-bold rounded-lg transition-colors",
                         isToday && "bg-primary text-primary-foreground shadow-lg shadow-primary/20",
                         isSelected && !isToday && "bg-accent text-accent-foreground",
                         !isToday && !isSelected && "text-muted-foreground"
                       )}>
                         {format(day, 'd')}
                       </span>
                    </div>
                    
                    {/* Event indicators */}
                    <div className="space-y-1">
                      {isSameDay(day, new Date()) && (
                        <div className="bg-indigo-500/10 text-indigo-500 text-[9px] font-extrabold px-1.5 py-0.5 rounded border border-indigo-500/20 truncate">
                          MATH QUIZ
                        </div>
                      )}
                      {i % 5 === 0 && (
                        <div className="bg-emerald-500/10 text-emerald-500 text-[9px] font-extrabold px-1.5 py-0.5 rounded border border-emerald-500/20 truncate">
                          STUDY SESSION
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Selected Day Sidebar */}
        <div className="space-y-6">
          <Card className="border-border/40 bg-card/50 backdrop-blur-sm">
            <CardHeader className="pb-4">
              <CardTitle className="text-sm font-bold uppercase tracking-wider flex items-center gap-2">
                <CalendarIcon className="w-4 h-4 text-primary" />
                {format(selectedDate, 'MMM d, yyyy')}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-4 rounded-2xl bg-accent/40 border border-border/10 space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="text-sm font-bold">Algorithms Review</h4>
                    <p className="text-[10px] text-muted-foreground flex items-center gap-1 mt-0.5">
                      <Clock className="w-3 h-3" /> 02:00 PM - 04:00 PM
                    </p>
                  </div>
                  <Button variant="ghost" size="icon" className="h-6 w-6">
                    <MoreVertical className="w-3 h-3" />
                  </Button>
                </div>
                <Badge variant="secondary" className="text-[9px] font-bold">In 2 hours</Badge>
              </div>

               <Button variant="outline" className="w-full rounded-xl border-dashed py-6 h-auto flex flex-col gap-1 hover:bg-primary/5 hover:border-primary/30 group">
                  <div className="p-2 rounded-full bg-accent group-hover:bg-primary/10 transition-colors">
                    <Plus className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-bold text-muted-foreground group-hover:text-primary">Add Event</span>
               </Button>
            </CardContent>
          </Card>
          
          <Card className="border-border/40 bg-card/50 backdrop-blur-sm shadow-xl shadow-primary/5">
            <CardContent className="p-6 text-center space-y-4">
              <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto">
                <CalendarIcon className="w-8 h-8 text-primary" />
              </div>
              <div>
                <h3 className="font-bold">Month Overview</h3>
                <p className="text-xs text-muted-foreground mt-1">You have 12 deadlines this month. Stay focused!</p>
              </div>
              <Button variant="premium" className="w-full">Download PDF</Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
