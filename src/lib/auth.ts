import type { AuthAccount } from '@/types';

const LOCAL_ACCOUNTS_KEY = 'ai-studymate-accounts-v1';

interface StoredLocalAccount {
  id: string;
  name: string;
  email: string;
  role: string;
  dailyGoalHours: number;
  salt: string;
  passwordHash: string;
  createdAt: string;
}

function cleanBase(url: string): string {
  return (url || 'http://localhost:8000').replace(/\/+$/, '');
}

function readLocalAccounts(): StoredLocalAccount[] {
  try {
    const raw = localStorage.getItem(LOCAL_ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalAccounts(accounts: StoredLocalAccount[]) {
  localStorage.setItem(LOCAL_ACCOUNTS_KEY, JSON.stringify(accounts));
}

function randomHex(bytes = 16): string {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
}

async function hashPasswordBrowser(password: string, salt: string): Promise<string> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: enc.encode(salt),
      iterations: 60000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return Array.from(new Uint8Array(bits), (b) => b.toString(16).padStart(2, '0')).join('');
}

async function fetchWithTimeout(url: string, init: RequestInit = {}, timeoutMs = 3000): Promise<Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(id);
  }
}

export async function registerAccount(params: {
  name: string;
  email: string;
  password: string;
  role: string;
  backendUrl: string;
}): Promise<{ user: AuthAccount; token: string | null }> {
  const email = params.email.trim().toLowerCase();
  const name = params.name.trim();
  const role = params.role.trim() || 'Student';

  if (name.length < 2) throw new Error('Please enter your full name (at least 2 characters).');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Please enter a valid email address.');
  if (params.password.length < 6) throw new Error('Password must be at least 6 characters.');

  // Try FastAPI + PostgreSQL backend first
  try {
    const res = await fetchWithTimeout(`${cleanBase(params.backendUrl)}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password: params.password, role, daily_goal_hours: 4 }),
    });
    if (res.ok) {
      const data = await res.json();
      return {
        token: data.token,
        user: {
          id: data.user.id,
          name: data.user.name,
          email: data.user.email,
          role: data.user.role,
          dailyGoalHours: data.user.daily_goal_hours,
          mode: 'server',
          createdAt: data.user.created_at,
        },
      };
    }
    const err = await res.json().catch(() => ({}));
    if (res.status >= 400 && res.status < 500) {
      throw new Error(err.detail || 'Could not create account.');
    }
  } catch (err) {
    if (err instanceof Error && !/abort|fetch|network/i.test(err.message)) {
      throw err;
    }
    // Backend unreachable — fall back to isolated browser-local account
  }

  const accounts = readLocalAccounts();
  if (accounts.some((a) => a.email === email)) {
    throw new Error('An account with this email already exists on this browser.');
  }

  const salt = randomHex(16);
  const passwordHash = await hashPasswordBrowser(params.password, salt);
  const record: StoredLocalAccount = {
    id: `local-${randomHex(6)}`,
    name,
    email,
    role,
    dailyGoalHours: 4,
    salt,
    passwordHash,
    createdAt: new Date().toISOString(),
  };
  writeLocalAccounts([...accounts, record]);

  return {
    token: null,
    user: {
      id: record.id,
      name: record.name,
      email: record.email,
      role: record.role,
      dailyGoalHours: record.dailyGoalHours,
      mode: 'local',
      createdAt: record.createdAt,
    },
  };
}

export async function loginAccount(params: {
  email: string;
  password: string;
  backendUrl: string;
}): Promise<{ user: AuthAccount; token: string | null }> {
  const email = params.email.trim().toLowerCase();
  if (!email || !params.password) {
    throw new Error('Enter both your email and password.');
  }

  // Try FastAPI + PostgreSQL backend first
  try {
    const res = await fetchWithTimeout(`${cleanBase(params.backendUrl)}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: params.password }),
    });
    if (res.ok) {
      const data = await res.json();
      return {
        token: data.token,
        user: {
          id: data.user.id,
          name: data.user.name,
          email: data.user.email,
          role: data.user.role,
          dailyGoalHours: data.user.daily_goal_hours,
          mode: 'server',
          createdAt: data.user.created_at,
        },
      };
    }
    const err = await res.json().catch(() => ({}));
    if (res.status >= 400 && res.status < 500) {
      throw new Error(err.detail || 'Invalid email or password.');
    }
  } catch (err) {
    if (err instanceof Error && !/abort|fetch|network/i.test(err.message)) {
      throw err;
    }
    // Backend unreachable — fall back to browser-local account verification
  }

  const accounts = readLocalAccounts();
  const match = accounts.find((a) => a.email === email);
  if (!match) {
    throw new Error('No account found with that email. Create a new account to get started.');
  }
  const computed = await hashPasswordBrowser(params.password, match.salt);
  if (computed !== match.passwordHash) {
    throw new Error('Incorrect password. Please try again.');
  }

  return {
    token: null,
    user: {
      id: match.id,
      name: match.name,
      email: match.email,
      role: match.role,
      dailyGoalHours: match.dailyGoalHours,
      mode: 'local',
      createdAt: match.createdAt,
    },
  };
}

export async function updateAccountProfile(params: {
  user: AuthAccount;
  token: string | null;
  backendUrl: string;
  patch: { name?: string; role?: string; dailyGoalHours?: number };
}): Promise<void> {
  if (params.user.mode === 'server' && params.token) {
    try {
      await fetchWithTimeout(`${cleanBase(params.backendUrl)}/api/auth/me`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${params.token}`,
        },
        body: JSON.stringify({
          name: params.patch.name,
          role: params.patch.role,
          daily_goal_hours: params.patch.dailyGoalHours,
        }),
      });
    } catch {
      // Ignore transient network errors
    }
  } else {
    const accounts = readLocalAccounts();
    writeLocalAccounts(
      accounts.map((a) =>
        a.id === params.user.id
          ? {
              ...a,
              name: params.patch.name ?? a.name,
              role: params.patch.role ?? a.role,
              dailyGoalHours: params.patch.dailyGoalHours ?? a.dailyGoalHours,
            }
          : a
      )
    );
  }
}

export async function deleteAccountRemoteOrLocal(params: {
  user: AuthAccount;
  token: string | null;
  backendUrl: string;
}): Promise<void> {
  if (params.user.mode === 'server' && params.token) {
    try {
      await fetchWithTimeout(`${cleanBase(params.backendUrl)}/api/auth/me`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${params.token}` },
      });
    } catch {
      // Continue clearing local session
    }
  }
  const accounts = readLocalAccounts();
  writeLocalAccounts(accounts.filter((a) => a.id !== params.user.id));
  localStorage.removeItem(`ai-studymate-ws-${params.user.id}`);
}
