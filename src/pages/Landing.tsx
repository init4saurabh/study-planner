import { motion } from 'framer-motion';
import { GraduationCap, ArrowRight, CheckCircle, Shield, Zap, Star, Clock, BarChart3, Brain } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';

export default function Landing() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      {/* Decorative gradients */}
      <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-primary/20 rounded-full blur-[120px] -z-10 animate-pulse" />
      <div className="absolute bottom-0 right-1/4 w-[600px] h-[600px] bg-violet-500/10 rounded-full blur-[120px] -z-10" />

      {/* Nav */}
      <nav className="container mx-auto px-6 py-8 flex items-center justify-between relative z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center shadow-lg shadow-primary/20">
            <GraduationCap className="text-primary-foreground w-6 h-6" />
          </div>
          <span className="font-extrabold text-2xl tracking-tighter">StudyFlow</span>
        </div>
        <div className="hidden md:flex items-center gap-8 text-sm font-semibold text-muted-foreground">
          <a href="#" className="hover:text-primary transition-colors">Features</a>
          <a href="#" className="hover:text-primary transition-colors">Testimonials</a>
          <a href="#" className="hover:text-primary transition-colors">Pricing</a>
          <Button variant="outline" className="rounded-full px-6" onClick={() => navigate('/dashboard')}>
            Sign In
          </Button>
          <Button variant="premium" className="rounded-full px-6" onClick={() => navigate('/dashboard')}>
            Get Started
          </Button>
        </div>
      </nav>

      {/* Hero */}
      <section className="container mx-auto px-6 pt-20 pb-32 relative z-10 text-center">
        <motion.div
           initial={{ opacity: 0, y: 30 }}
           animate={{ opacity: 1, y: 0 }}
           transition={{ duration: 0.6 }}
           className="max-w-4xl mx-auto space-y-8"
        >
          <Badge className="bg-primary/10 text-primary border-primary/20 py-2 px-6 rounded-full text-xs font-bold uppercase tracking-widest">
            The Future of Student Productivity
          </Badge>
          
          <h1 className="text-6xl md:text-8xl font-black tracking-tighter leading-[0.95]">
            Master Your <span className="bg-gradient-to-r from-primary to-violet-600 bg-clip-text text-transparent">Study Routine</span> Like Never Before.
          </h1>
          
          <p className="text-xl text-muted-foreground font-medium max-w-2xl mx-auto leading-relaxed">
            Beautifully designed, thoughtfully crafted. The all-in-one workspace for students who demand more from their tools.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
             <Button size="lg" className="h-16 px-10 rounded-2xl text-lg font-bold w-full sm:w-auto shadow-2xl shadow-primary/30" variant="premium" onClick={() => navigate('/dashboard')}>
                Get Started for Free
                <ArrowRight className="ml-2 w-5 h-5" />
             </Button>
             <Button size="lg" variant="outline" className="h-16 px-10 rounded-2xl text-lg font-bold w-full sm:w-auto">
                Watch Demo
             </Button>
          </div>

          <div className="pt-12 flex flex-wrap justify-center gap-8 items-center opacity-60">
             <div className="flex items-center gap-2"><Star className="w-4 h-4 fill-amber-500 text-amber-500" /> Rated 4.9/5 by 10k+ Students</div>
             <div className="flex items-center gap-2"><Shield className="w-4 h-4 text-emerald-500" /> End-to-end Encrypted</div>
             <div className="flex items-center gap-2"><Zap className="w-4 h-4 text-amber-500" /> Powered by Focus AI</div>
          </div>
        </motion.div>
      </section>

      {/* Feature Grid */}
      <section className="container mx-auto px-6 py-24 border-t border-border/40">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
           <FeatureCard 
              icon={Brain} 
              title="Intelligent Planning" 
              desc="Our algorithm helps you space out your study sessions for maximum retention."
           />
           <FeatureCard 
              icon={Clock} 
              title="Focus Architecture" 
              desc="Integrated Pomodoro timers and focus modes designed to eliminate distractions."
           />
           <FeatureCard 
              icon={BarChart3} 
              title="Deep Analytics" 
              desc="Understand your performance with beautiful, data-rich visualization of your progress."
           />
        </div>
      </section>
    </div>
  );
}

function FeatureCard({ icon: Icon, title, desc }: any) {
  return (
    <div className="p-8 rounded-3xl bg-accent/20 border border-border/40 group hover:border-primary/40 transition-all">
       <div className="w-14 h-14 bg-primary/10 rounded-2xl flex items-center justify-center mb-6 group-hover:bg-primary transition-colors">
          <Icon className="w-7 h-7 text-primary group-hover:text-primary-foreground transition-colors" />
       </div>
       <h3 className="text-xl font-bold mb-3">{title}</h3>
       <p className="text-muted-foreground font-medium leading-relaxed">{desc}</p>
    </div>
  );
}

function Badge({ className, children }: any) {
  return (
    <div className={cn("inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2", className)}>
      {children}
    </div>
  )
}
