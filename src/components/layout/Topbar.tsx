import { Search, Bell, User } from 'lucide-react';
import { cn } from '@/lib/utils';

export function Topbar() {
  return (
    <header className="h-16 border-b bg-background/80 backdrop-blur-md sticky top-0 z-10 flex items-center justify-between px-8">
      <div className="flex-1 max-w-md">
        <div className="relative group">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground transition-colors group-focus-within:text-primary" />
          <input 
            type="text" 
            placeholder="Search tasks, subjects..." 
            className="w-full bg-accent/40 border-none rounded-full py-2 pl-10 pr-4 text-sm focus:ring-2 focus:ring-primary/20 transition-all outline-none"
          />
          <div className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-mono bg-muted px-1.5 py-0.5 rounded border border-border/50 text-muted-foreground">
            ⌘ K
          </div>
        </div>
      </div>
      
      <div className="flex items-center gap-4">
        <button className="p-2 rounded-full hover:bg-accent transition-colors relative">
          <Bell className="w-5 h-5 text-muted-foreground" />
          <span className="absolute top-2 right-2 w-2 h-2 bg-primary rounded-full border-2 border-background" />
        </button>
        <div className="h-8 w-[1px] bg-border mx-2" />
        <div className="flex items-center gap-3 pl-2">
          <div className="text-right hidden sm:block">
            <p className="text-sm font-semibold leading-none">Saurabh</p>
            <p className="text-[10px] text-muted-foreground mt-1">College Student</p>
          </div>
          <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-primary to-violet-500 flex items-center justify-center text-primary-foreground font-bold shadow-md">
            S
          </div>
        </div>
      </div>
    </header>
  );
}
