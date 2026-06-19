import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Play, 
  Pause, 
  RotateCcw, 
  Coffee, 
  Brain, 
  Volume2, 
  VolumeX,
  History,
  TrendingDown
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useStore } from '@/store/useStore';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

const WORK_TIME = 25 * 60;
const BREAK_TIME = 5 * 60;

export default function Timer() {
  const { addSession } = useStore();
  const [timeLeft, setTimeLeft] = useState(WORK_TIME);
  const [isActive, setIsActive] = useState(false);
  const [mode, setMode] = useState<'work' | 'break'>('work');
  const [isMuted, setIsMuted] = useState(false);

  const totalTime = mode === 'work' ? WORK_TIME : BREAK_TIME;
  const progress = (timeLeft / totalTime) * 100;

  const toggleTimer = () => setIsActive(!isActive);

  const resetTimer = useCallback(() => {
    setIsActive(false);
    setTimeLeft(mode === 'work' ? WORK_TIME : BREAK_TIME);
  }, [mode]);

  const switchMode = (newMode: 'work' | 'break') => {
    setMode(newMode);
    setTimeLeft(newMode === 'work' ? WORK_TIME : BREAK_TIME);
    setIsActive(false);
  };

  useEffect(() => {
    let interval: any = null;
    if (isActive && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (timeLeft === 0) {
      clearInterval(interval);
      setIsActive(false);
      
      // Notify
      if (!isMuted) {
        const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3');
        audio.play().catch(() => {});
      }
      
      toast.success(mode === 'work' ? "Focus session complete! Take a break." : "Break over! Time to focus.");
      
      if (mode === 'work') {
        addSession({
          id: Date.now().toString(),
          subjectId: '1', // Default or selected
          startTime: new Date().toISOString(),
          duration: 25,
          type: 'work'
        });
      }
    }
    return () => clearInterval(interval);
  }, [isActive, timeLeft, mode, isMuted, addSession]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-12">
      <header className="text-center space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Focus Timer</h1>
        <p className="text-muted-foreground">Master your time with the Pomodoro technique.</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
        {/* Timer UI */}
        <div className="flex flex-col items-center justify-center space-y-8">
          <div className="relative w-72 h-72 sm:w-80 sm:h-80 flex items-center justify-center">
            {/* Background Ring */}
            <svg className="absolute w-full h-full -rotate-90 origin-center overflow-visible">
              <circle
                cx="50%"
                cy="50%"
                r="48%"
                className="stroke-muted fill-none"
                strokeWidth="8"
              />
              <motion.circle
                cx="50%"
                cy="50%"
                r="48%"
                className={cn(
                  "fill-none transition-stroke duration-500",
                  mode === 'work' ? "stroke-primary" : "stroke-emerald-500"
                )}
                strokeWidth="8"
                strokeLinecap="round"
                initial={{ pathLength: 1 }}
                animate={{ pathLength: timeLeft / totalTime }}
                transition={{ duration: 1, ease: "linear" }}
              />
            </svg>

            <div className="relative z-10 flex flex-col items-center">
              <motion.span 
                key={timeLeft}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-6xl font-black font-mono tracking-tighter"
              >
                {formatTime(timeLeft)}
              </motion.span>
              <Badge variant="secondary" className="mt-2 uppercase tracking-widest text-[10px] font-bold px-3">
                {mode === 'work' ? 'Focusing' : 'Resting'}
              </Badge>
            </div>
          </div>

          <div className="flex items-center gap-4">
             <Button 
                variant="outline" 
                size="icon" 
                className="w-12 h-12 rounded-full"
                onClick={resetTimer}
             >
               <RotateCcw className="w-5 h-5" />
             </Button>
             
             <Button 
                variant={mode === 'work' ? 'premium' : 'default'} 
                size="lg" 
                className={cn(
                  "h-16 w-16 rounded-full shadow-xl transition-all active:scale-90",
                  mode === 'break' && "bg-emerald-500 hover:bg-emerald-600"
                )}
                onClick={toggleTimer}
             >
               {isActive ? <Pause className="w-8 h-8 fill-current" /> : <Play className="w-8 h-8 fill-current ml-1" />}
             </Button>

             <Button 
                variant="outline" 
                size="icon" 
                className="w-12 h-12 rounded-full"
                onClick={() => setIsMuted(!isMuted)}
             >
               {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
             </Button>
          </div>

          <div className="flex bg-accent/40 p-1.5 rounded-2xl gap-2 border border-border/50">
            <button
              onClick={() => switchMode('work')}
              className={cn(
                "px-6 py-2 rounded-xl text-sm font-bold transition-all",
                mode === 'work' ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:bg-card/50"
              )}
            >
              Study
            </button>
            <button
              onClick={() => switchMode('break')}
              className={cn(
                "px-6 py-2 rounded-xl text-sm font-bold transition-all",
                mode === 'break' ? "bg-card text-emerald-500 shadow-sm" : "text-muted-foreground hover:bg-card/50"
              )}
            >
              Break
            </button>
          </div>
        </div>

        {/* Settings & Info */}
        <div className="space-y-6">
          <Card className="border-border/40 bg-card/50 backdrop-blur-sm overflow-hidden">
            <CardHeader className="bg-primary/5 py-4">
              <CardTitle className="text-sm font-bold uppercase tracking-wider flex items-center gap-2">
                <Brain className="w-4 h-4 text-primary" />
                Focus Mode
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <p className="text-sm text-muted-foreground">
                Currently focusing on <span className="font-bold text-foreground">Computer Science</span>. 
                You've completed <span className="font-bold text-primary">3</span> sessions today.
              </p>
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-bold text-muted-foreground">
                  <span>DAILY GOAL</span>
                  <span>75%</span>
                </div>
                <div className="h-2 w-full bg-accent rounded-full overflow-hidden">
                  <div className="h-full bg-primary w-3/4" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/40 bg-card/50 backdrop-blur-sm overflow-hidden">
            <CardHeader className="bg-emerald-500/5 py-4">
              <CardTitle className="text-sm font-bold uppercase tracking-wider flex items-center gap-2">
                <History className="w-4 h-4 text-emerald-500" />
                History
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex items-center justify-between group">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-accent/60 flex items-center justify-center">
                        <TrendingDown className="w-4 h-4 text-muted-foreground" />
                      </div>
                      <div>
                        <p className="text-xs font-bold">25m Work Session</p>
                        <p className="text-[10px] text-muted-foreground">10:45 AM • Comp Sci</p>
                      </div>
                    </div>
                    <Badge variant="outline" className="text-[10px] group-hover:bg-primary group-hover:text-primary-foreground transition-colors">+50 XP</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
