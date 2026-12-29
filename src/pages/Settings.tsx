import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User,
  Moon,
  Sun,
  Server,
  Download,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Loader2,
  LogOut,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useStore } from '@/store/useStore';
import { checkBackendHealth, type BackendHealth } from '@/lib/api';
import { deleteAccountRemoteOrLocal, updateAccountProfile } from '@/lib/auth';

export default function Settings() {
  const navigate = useNavigate();
  const {
    currentUser,
    authToken,
    profile,
    updateProfile,
    theme,
    setTheme,
    aiSettings,
    updateAISettings,
    subjects,
    tasks,
    sessions,
    notes,
    quizAttempts,
    resetDemoData,
    logout,
    clearCurrentAccountData,
  } = useStore();

  const [testing, setTesting] = useState(false);
  const [status, setStatus] = useState<BackendHealth | null>(null);

  const testConnection = async () => {
    setTesting(true);
    try {
      const res = await checkBackendHealth(aiSettings.backendUrl);
      setStatus(res);
      if (res.online) {
        toast.success(`Connected to FastAPI (${res.database ?? 'db'}, ${res.latencyMs}ms)`);
      } else {
        toast.info('Backend offline — StudyMate will use the local browser engine.');
      }
    } finally {
      setTesting(false);
    }
  };

  const exportJson = () => {
    const payload = JSON.stringify(
      { exportedAt: new Date().toISOString(), profile, subjects, tasks, sessions, notes, quizAttempts },
      null,
      2
    );
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `studymate-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Backup JSON downloaded.');
  };

  return (
    <div className="space-y-6 pb-12 max-w-4xl">
      <header className="border-b border-border pb-6">
        <p className="font-mono text-xs uppercase tracking-[0.14em] text-muted-foreground">
          Settings
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight mt-1">
          Workspace Preferences
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Configure your profile, theme, FastAPI/LangGraph backend, and RAG retrieval tuning.
        </p>
      </header>

      {/* Profile */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-3">
          <CardTitle className="flex items-center gap-2">
            <User className="w-4 h-4 text-primary" />
            Student Profile
          </CardTitle>
          {currentUser && (
            <Badge variant={currentUser.mode === 'server' ? 'success' : 'secondary'}>
              {currentUser.mode === 'server' ? 'Server Account' : 'Local Private Account'}
            </Badge>
          )}
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="prof-name" className="font-mono text-[10px] uppercase text-muted-foreground">
                Display Name
              </label>
              <input
                id="prof-name"
                value={profile.name}
                onChange={(e) => {
                  updateProfile({ name: e.target.value });
                  if (currentUser) {
                    updateAccountProfile({
                      user: currentUser,
                      token: authToken,
                      backendUrl: aiSettings.backendUrl,
                      patch: { name: e.target.value },
                    });
                  }
                }}
                className="w-full h-10 bg-background border border-border rounded-md px-3 text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="prof-role" className="font-mono text-[10px] uppercase text-muted-foreground">
                Program / Term
              </label>
              <input
                id="prof-role"
                value={profile.role}
                onChange={(e) => {
                  updateProfile({ role: e.target.value });
                  if (currentUser) {
                    updateAccountProfile({
                      user: currentUser,
                      token: authToken,
                      backendUrl: aiSettings.backendUrl,
                      patch: { role: e.target.value },
                    });
                  }
                }}
                className="w-full h-10 bg-background border border-border rounded-md px-3 text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="prof-goal" className="font-mono text-[10px] uppercase text-muted-foreground">
                Daily Focus Goal (h)
              </label>
              <input
                id="prof-goal"
                type="number"
                min={1}
                max={16}
                value={profile.dailyGoalHours}
                onChange={(e) => {
                  const val = Math.max(1, Number(e.target.value));
                  updateProfile({ dailyGoalHours: val });
                  if (currentUser) {
                    updateAccountProfile({
                      user: currentUser,
                      token: authToken,
                      backendUrl: aiSettings.backendUrl,
                      patch: { dailyGoalHours: val },
                    });
                  }
                }}
                className="w-full h-10 bg-background border border-border rounded-md px-3 text-sm tabular-nums"
              />
            </div>
          </div>
          {profile.email && (
            <p className="font-mono text-[11px] text-muted-foreground">
              Signed in as <span className="text-foreground">{profile.email}</span>
            </p>
          )}
        </CardContent>
      </Card>

      {/* Theme */}
      <Card>
        <CardHeader>
          <CardTitle>Appearance</CardTitle>
          <CardDescription>Choose between warm archival paper and late-night desk mode.</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setTheme('light')}
            className={`p-4 rounded-md border text-left flex items-center gap-3 transition-colors ${
              theme === 'light' ? 'border-primary bg-primary/5' : 'border-border bg-background hover:bg-accent/50'
            }`}
          >
            <Sun className="w-5 h-5 text-ochre" />
            <div>
              <p className="font-serif text-base font-semibold">Warm Paper</p>
              <p className="text-xs text-muted-foreground">Ivory canvas with terracotta ink accents</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setTheme('dark')}
            className={`p-4 rounded-md border text-left flex items-center gap-3 transition-colors ${
              theme === 'dark' ? 'border-primary bg-primary/5' : 'border-border bg-background hover:bg-accent/50'
            }`}
          >
            <Moon className="w-5 h-5 text-primary" />
            <div>
              <p className="font-serif text-base font-semibold">Late-Night Desk</p>
              <p className="text-xs text-muted-foreground">Warm walnut dark mode for night study</p>
            </div>
          </button>
        </CardContent>
      </Card>

      {/* AI & Backend */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Server className="w-4 h-4 text-sage" />
            AI Engine, FastAPI &amp; RAG
          </CardTitle>
          <CardDescription>
            In <strong>Auto</strong> mode, StudyMate calls your FastAPI + LangGraph server when running,
            and seamlessly falls back to the built-in browser RAG engine if offline.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="ai-url" className="font-mono text-[10px] uppercase text-muted-foreground">
                FastAPI Backend URL
              </label>
              <div className="flex gap-2">
                <input
                  id="ai-url"
                  value={aiSettings.backendUrl}
                  onChange={(e) => updateAISettings({ backendUrl: e.target.value })}
                  className="flex-1 h-10 bg-background border border-border rounded-md px-3 text-sm font-mono"
                />
                <Button variant="outline" onClick={testConnection} disabled={testing}>
                  {testing ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Ping'}
                </Button>
              </div>
              {status && (
                <p className="font-mono text-[11px] flex items-center gap-1.5 mt-1">
                  {status.online ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 text-sage" />
                      <span className="text-sage">
                        Online · {status.database} · LangGraph {status.langgraph ? 'on' : 'fallback'}
                      </span>
                    </>
                  ) : (
                    <>
                      <XCircle className="w-3.5 h-3.5 text-ochre" />
                      <span className="text-muted-foreground">Offline — using browser engine</span>
                    </>
                  )}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="ai-provider" className="font-mono text-[10px] uppercase text-muted-foreground">
                Provider Mode
              </label>
              <select
                id="ai-provider"
                value={aiSettings.provider}
                onChange={(e) =>
                  updateAISettings({ provider: e.target.value as typeof aiSettings.provider })
                }
                className="w-full h-10 bg-background border border-border rounded-md px-3 text-sm"
              >
                <option value="auto">Auto (FastAPI → Local RAG)</option>
                <option value="local">Local Browser Engine Only</option>
                <option value="gemini">Direct Gemini API (with key)</option>
                <option value="openai">Direct OpenAI API (with key)</option>
              </select>
            </div>
          </div>

          {(aiSettings.provider === 'gemini' || aiSettings.provider === 'openai') && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-md bg-background border border-border">
              <div className="space-y-1.5">
                <label htmlFor="ai-key" className="font-mono text-[10px] uppercase text-muted-foreground">
                  API Key (stored locally in browser)
                </label>
                <input
                  id="ai-key"
                  type="password"
                  value={aiSettings.apiKey}
                  onChange={(e) => updateAISettings({ apiKey: e.target.value })}
                  placeholder={aiSettings.provider === 'gemini' ? 'AIza…' : 'sk-…'}
                  className="w-full h-10 bg-card border border-border rounded-md px-3 text-sm font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="ai-model" className="font-mono text-[10px] uppercase text-muted-foreground">
                  Model Name
                </label>
                <input
                  id="ai-model"
                  value={aiSettings.model}
                  onChange={(e) => updateAISettings({ model: e.target.value })}
                  placeholder={aiSettings.provider === 'gemini' ? 'gemini-2.5-flash' : 'gpt-4o-mini'}
                  className="w-full h-10 bg-card border border-border rounded-md px-3 text-sm font-mono"
                />
              </div>
              <p className="sm:col-span-2 text-[11px] text-muted-foreground">
                Tip: For production deployments, keep API keys in <code className="font-mono">backend/.env</code> instead of browser storage.
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-border/70">
            <div className="space-y-1.5">
              <label htmlFor="rag-topk" className="font-mono text-[10px] uppercase text-muted-foreground">
                RAG Top-K Chunks: <strong className="text-foreground">{aiSettings.ragTopK}</strong>
              </label>
              <input
                id="rag-topk"
                type="range"
                min={2}
                max={8}
                value={aiSettings.ragTopK}
                onChange={(e) => updateAISettings({ ragTopK: Number(e.target.value) })}
                className="w-full accent-primary"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="rag-chunk" className="font-mono text-[10px] uppercase text-muted-foreground">
                Chunk Size: <strong className="text-foreground">{aiSettings.chunkSize} chars</strong>
              </label>
              <input
                id="rag-chunk"
                type="range"
                min={260}
                max={900}
                step={20}
                value={aiSettings.chunkSize}
                onChange={(e) => updateAISettings({ chunkSize: Number(e.target.value) })}
                className="w-full accent-primary"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Data & Account */}
      <Card>
        <CardHeader>
          <CardTitle>Account, Backup &amp; Reset</CardTitle>
          <CardDescription>
            Each account’s courses, notes, quizzes, and timetables are stored separately.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Button variant="outline" onClick={exportJson}>
            <Download className="w-4 h-4" />
            Export JSON Backup
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              resetDemoData();
              toast.success('Workspace reset to starter sample data.');
            }}
          >
            <RotateCcw className="w-4 h-4" />
            Reset to Samples
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              logout();
              navigate('/auth', { replace: true });
            }}
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </Button>
          <Button
            variant="outline"
            className="text-destructive hover:bg-destructive/10"
            onClick={async () => {
              if (!currentUser) return;
              const ok = window.confirm(
                `Permanently delete account "${currentUser.email}" and all of its study data?`
              );
              if (!ok) return;
              await deleteAccountRemoteOrLocal({
                user: currentUser,
                token: authToken,
                backendUrl: aiSettings.backendUrl,
              });
              clearCurrentAccountData();
              toast.success('Account deleted.');
              navigate('/auth', { replace: true });
            }}
          >
            <Trash2 className="w-4 h-4" />
            Delete Account
          </Button>
          <Badge variant="outline" className="ml-auto self-center">
            {subjects.length} courses · {notes.length} notes · {tasks.length} tasks
          </Badge>
        </CardContent>
      </Card>
    </div>
  );
}
