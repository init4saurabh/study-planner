import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Lock, Mail, User, GraduationCap, Loader2, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useStore } from '@/store/useStore';
import { loginAccount, registerAccount } from '@/lib/auth';
import { checkBackendHealth, fetchServerWorkspace } from '@/lib/api';

export default function Auth() {
  const navigate = useNavigate();
  const location = useLocation();
  const { currentUser, aiSettings, setAuthenticatedSession } = useStore();

  const initialMode = (location.state as { mode?: 'login' | 'register' } | null)?.mode ?? 'login';
  const redirectTo = (location.state as { from?: string } | null)?.from ?? '/dashboard';

  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('');
  const [password, setPassword] = useState('');
  const [includeSamples, setIncludeSamples] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [backendOnline, setBackendOnline] = useState<boolean | null>(null);

  useEffect(() => {
    if (currentUser) navigate('/dashboard', { replace: true });
  }, [currentUser, navigate]);

  useEffect(() => {
    let active = true;
    checkBackendHealth(aiSettings.backendUrl).then((res) => {
      if (active) setBackendOnline(res.online);
    });
    return () => {
      active = false;
    };
  }, [aiSettings.backendUrl]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === 'register') {
        const { user, token } = await registerAccount({
          name,
          email,
          password,
          role: role || 'Student',
          backendUrl: aiSettings.backendUrl,
        });
        setAuthenticatedSession(user, token, { includeStarterSamples: includeSamples });
        toast.success(`Welcome to StudyMate, ${user.name}!`);
      } else {
        const { user, token } = await loginAccount({
          email,
          password,
          backendUrl: aiSettings.backendUrl,
        });
        const remoteData =
          user.mode === 'server' && token
            ? (await fetchServerWorkspace(aiSettings.backendUrl, token)) ?? undefined
            : undefined;
        setAuthenticatedSession(user, token, { remoteData });
        toast.success(`Welcome back, ${user.name}.`);
      }
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground dot-grid-bg flex flex-col">
      <header className="border-b border-border bg-card/85 backdrop-blur-sm">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-baseline gap-1.5">
            <span className="font-serif text-2xl font-bold tracking-tight">
              StudyMate<span className="text-primary">.</span>
            </span>
            <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
              AI
            </span>
          </Link>
          <Badge variant={backendOnline ? 'success' : 'secondary'} className="gap-1.5">
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                backendOnline ? 'bg-sage' : 'bg-ochre'
              }`}
            />
            {backendOnline === null
              ? 'Checking server…'
              : backendOnline
                ? 'PostgreSQL / FastAPI Sync'
                : 'Local Private Accounts'}
          </Badge>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left editorial column */}
          <div className="lg:col-span-6 space-y-5">
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-primary flex items-center gap-2">
              <span className="w-6 h-px bg-primary" />
              Your Own Study Desk
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl font-semibold leading-[1.08] tracking-tight">
              Every student gets a <em className="italic font-normal text-primary">separate</em> workspace.
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
              Create an account to keep your courses, tasks, lecture notes, RAG index, AI timetables,
              and quiz scores completely isolated from everyone else.
            </p>
            <ul className="space-y-2.5 pt-2 text-sm text-foreground/90">
              <li className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-sage shrink-0" />
                Salted PBKDF2-SHA256 password hashing (never stored in plain text)
              </li>
              <li className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-sage shrink-0" />
                Isolated per-account courses, notes, timetables &amp; quiz history
              </li>
              <li className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-sage shrink-0" />
                Automatic sync with FastAPI + PostgreSQL when backend is online
              </li>
            </ul>
          </div>

          {/* Right auth card */}
          <Card className="lg:col-span-6 p-6 sm:p-7 shadow-paper-lg">
            <div className="grid grid-cols-2 gap-1 p-1 rounded-md bg-muted border border-border mb-6">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`py-2 rounded-sm text-xs font-semibold transition-colors ${
                  mode === 'login' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError(null);
                }}
                className={`py-2 rounded-sm text-xs font-semibold transition-colors ${
                  mode === 'register' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground'
                }`}
              >
                Create Account
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <>
                  <div className="space-y-1.5">
                    <label htmlFor="auth-name" className="font-mono text-[10px] uppercase text-muted-foreground">
                      Full Name
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        id="auth-name"
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g., Ananya Sharma"
                        className="w-full h-10 pl-9 pr-3 bg-background border border-border rounded-md text-sm"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="auth-role" className="font-mono text-[10px] uppercase text-muted-foreground">
                      Program / Class (optional)
                    </label>
                    <div className="relative">
                      <GraduationCap className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        id="auth-role"
                        type="text"
                        value={role}
                        onChange={(e) => setRole(e.target.value)}
                        placeholder="e.g., B.Tech CSE · Sem IV"
                        className="w-full h-10 pl-9 pr-3 bg-background border border-border rounded-md text-sm"
                      />
                    </div>
                  </div>
                </>
              )}

              <div className="space-y-1.5">
                <label htmlFor="auth-email" className="font-mono text-[10px] uppercase text-muted-foreground">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="auth-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@college.edu"
                    className="w-full h-10 pl-9 pr-3 bg-background border border-border rounded-md text-sm"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="auth-password" className="font-mono text-[10px] uppercase text-muted-foreground">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="auth-password"
                    type="password"
                    required
                    minLength={mode === 'register' ? 6 : 1}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'register' ? 'Minimum 6 characters' : 'Your password'}
                    className="w-full h-10 pl-9 pr-3 bg-background border border-border rounded-md text-sm"
                  />
                </div>
              </div>

              {mode === 'register' && (
                <label className="flex items-start gap-2.5 text-xs text-muted-foreground pt-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeSamples}
                    onChange={(e) => setIncludeSamples(e.target.checked)}
                    className="mt-0.5 w-4 h-4 accent-primary rounded"
                  />
                  <span>
                    Pre-load sample DBMS, OS &amp; RAG notes so I can test quizzes, timetables, and
                    Q&amp;A right away (you can delete them anytime).
                  </span>
                </label>
              )}

              {error && (
                <div className="p-3 rounded-md border border-destructive/40 bg-destructive/10 text-xs text-destructive">
                  {error}
                </div>
              )}

              <Button type="submit" variant="primary" size="lg" className="w-full" disabled={loading}>
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    {mode === 'register' ? 'Create My Study Account' : 'Sign In to My Desk'}
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </Button>

              {backendOnline === false && (
                <p className="text-[11px] text-muted-foreground leading-relaxed pt-1">
                  Server offline — your account and data are stored privately on this browser device.
                  Run the FastAPI + PostgreSQL backend to sync across devices.
                </p>
              )}
            </form>
          </Card>
        </div>
      </main>
    </div>
  );
}
