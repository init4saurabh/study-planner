import { useState } from 'react';
import { 
  User, 
  Bell, 
  Moon, 
  Sun, 
  Monitor, 
  Download, 
  Upload, 
  Shield, 
  CreditCard,
  LogOut,
  ChevronRight
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useStore } from '@/store/useStore';
import { cn } from '@/lib/utils';

export default function Settings() {
  const { profile, updateProfile } = useStore();
  const [activeTab, setActiveTab] = useState('profile');

  const tabs = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'theme', label: 'Appearance', icon: Moon },
    { id: 'security', label: 'Security', icon: Shield },
    { id: 'data', label: 'Data & Privacy', icon: Download },
  ];

  return (
    <div className="space-y-8 pb-12">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground mt-1">Manage your account preferences and app settings.</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
        {/* Sidebar Tabs */}
        <div className="space-y-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-sm font-medium",
                activeTab === tab.id 
                  ? "bg-primary text-primary-foreground shadow-lg shadow-primary/10" 
                  : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
              )}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
          <div className="pt-4 mt-4 border-t border-border/50">
             <button className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-all text-sm font-medium">
                <LogOut className="w-4 h-4" />
                Sign Out
             </button>
          </div>
        </div>

        {/* Content Area */}
        <div className="md:col-span-3 space-y-6">
          {activeTab === 'profile' && (
            <Card className="border-border/40 bg-card/50 backdrop-blur-sm">
              <CardHeader>
                <CardTitle>Profile Information</CardTitle>
                <CardDescription>Update your personal details and how others see you.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center gap-6 pb-6 border-b border-border/50">
                  <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-primary to-violet-500 flex items-center justify-center text-primary-foreground text-2xl font-bold shadow-xl ring-4 ring-background">
                    S
                  </div>
                  <div className="space-y-2">
                    <Button variant="outline" size="sm">Change Avatar</Button>
                    <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">JPG, GIF or PNG. Max size 2MB</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Display Name</label>
                    <input 
                      type="text" 
                      value={profile.name} 
                      onChange={(e) => updateProfile({ name: e.target.value })}
                      className="w-full bg-accent/40 border-border/20 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-primary/20 transition-all outline-none"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Email Address</label>
                    <input 
                      type="email" 
                      value="saurabh@example.com" 
                      disabled
                      className="w-full bg-accent/20 border-border/10 rounded-xl px-4 py-2.5 text-sm cursor-not-allowed opacity-60"
                    />
                  </div>
                </div>

                <Button variant="premium" className="rounded-xl px-8">Save Changes</Button>
              </CardContent>
            </Card>
          )}

          {activeTab === 'theme' && (
            <Card className="border-border/40 bg-card/50 backdrop-blur-sm">
              <CardHeader>
                <CardTitle>Appearance</CardTitle>
                <CardDescription>Customize the interface to match your preference.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-8">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                   <ThemeCard icon={Sun} label="Light" active={false} />
                   <ThemeCard icon={Moon} label="Dark" active={true} />
                   <ThemeCard icon={Monitor} label="System" active={false} />
                </div>

                <div className="space-y-4">
                   <h4 className="text-sm font-bold flex items-center gap-2">
                     <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                     Accent Color
                   </h4>
                   <div className="flex gap-4">
                      {['indigo', 'violet', 'rose', 'emerald', 'amber'].map((c) => (
                        <button 
                          key={c}
                          className={cn(
                            "w-10 h-10 rounded-full border-4 border-background ring-1 ring-border transition-transform hover:scale-110",
                            c === 'indigo' && "bg-indigo-500 ring-primary shadow-lg scale-110"
                          )}
                          style={{ backgroundColor: c === 'indigo' ? undefined : c }}
                        />
                      ))}
                   </div>
                </div>
              </CardContent>
            </Card>
          )}

          {activeTab === 'data' && (
            <div className="space-y-6">
              <Card className="border-border/40 bg-card/50 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle>Export Data</CardTitle>
                  <CardDescription>Back up your study plans and session history.</CardDescription>
                </CardHeader>
                <CardContent>
                  <Button variant="outline" className="gap-2 rounded-xl h-12 px-6">
                    <Download className="w-4 h-4" />
                    Export as JSON
                  </Button>
                </CardContent>
              </Card>

              <Card className="border-border/40 bg-card/50 backdrop-blur-sm border-dashed border-2">
                <CardHeader>
                  <CardTitle>Delete Account</CardTitle>
                  <CardDescription>Permanently erase all your data. This action is irreversible.</CardDescription>
                </CardHeader>
                <CardContent>
                  <Button variant="destructive" className="rounded-xl px-8">Delete Forever</Button>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ThemeCard({ icon: Icon, label, active }: any) {
  return (
    <button className={cn(
      "flex flex-col items-center gap-3 p-6 rounded-2xl border-2 transition-all group",
      active 
        ? "border-primary bg-primary/5 shadow-lg shadow-primary/5" 
        : "border-border/40 bg-accent/20 hover:border-primary/20 hover:bg-accent/40"
    )}>
      <Icon className={cn("w-6 h-6", active ? "text-primary" : "text-muted-foreground group-hover:text-foreground")} />
      <span className={cn("text-xs font-bold uppercase tracking-widest", active ? "text-primary" : "text-muted-foreground")}>
        {label}
      </span>
    </button>
  );
}
