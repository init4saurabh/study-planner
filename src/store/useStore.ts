import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  AISettings,
  AuthAccount,
  CalendarEvent,
  ChatMessage,
  Quiz,
  QuizAttempt,
  StudyNote,
  StudySession,
  Subject,
  Task,
  ThemeMode,
  TimetablePlan,
  UserProfile,
} from '@/types';
import { chunkText } from '@/lib/aiEngine';
import {
  syncCreateNote,
  syncCreateSubject,
  syncCreateTask,
  syncDeleteNote,
  syncDeleteSubject,
  syncDeleteTask,
  syncUpdateTask,
} from '@/lib/api';

const todayStr = () => new Date().toISOString().split('T')[0];
const daysFromNow = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().split('T')[0];
};

const workspaceKey = (userId: string) => `ai-studymate-ws-${userId}`;

function buildStarterSubjects(): Subject[] {
  return [
    {
      id: 'subj-dbms',
      name: 'Database Systems',
      code: 'CS-302',
      color: '#B94A2C',
      progress: 62,
      totalHours: 18.5,
      targetHours: 30,
      examDate: daysFromNow(9),
      weakTopics: ['BCNF Decomposition', 'Serializability', 'B+ Tree Splits'],
    },
    {
      id: 'subj-os',
      name: 'Operating Systems',
      code: 'CS-304',
      color: '#2E5266',
      progress: 48,
      totalHours: 14,
      targetHours: 28,
      examDate: daysFromNow(14),
      weakTopics: ['Deadlock Avoidance', 'Page Replacement', 'Scheduling'],
    },
    {
      id: 'subj-dsa',
      name: 'Algorithms & DS',
      code: 'CS-201',
      color: '#315E51',
      progress: 76,
      totalHours: 24,
      targetHours: 32,
      examDate: daysFromNow(21),
      weakTopics: ['Dynamic Programming', 'Dijkstra Priority Queue'],
    },
    {
      id: 'subj-ml',
      name: 'Machine Learning',
      code: 'AI-401',
      color: '#C78A1E',
      progress: 35,
      totalHours: 9.5,
      targetHours: 26,
      examDate: daysFromNow(11),
      weakTopics: ['Regularization', 'Bias-Variance Tradeoff', 'RAG Evaluation'],
    },
  ];
}

function buildStarterTasks(): Task[] {
  return [
    {
      id: 'task-1',
      title: 'Practice 3NF & BCNF decomposition problems',
      subjectId: 'subj-dbms',
      dueDate: daysFromNow(2),
      priority: 'high',
      status: 'todo',
      estimatedMinutes: 60,
    },
    {
      id: 'task-2',
      title: 'Revise Banker’s algorithm dry run',
      subjectId: 'subj-os',
      dueDate: daysFromNow(3),
      priority: 'high',
      status: 'in-progress',
      estimatedMinutes: 45,
    },
    {
      id: 'task-3',
      title: 'Solve 5 DP knapsack variations',
      subjectId: 'subj-dsa',
      dueDate: daysFromNow(5),
      priority: 'medium',
      status: 'todo',
      estimatedMinutes: 75,
    },
    {
      id: 'task-4',
      title: 'Summarize L1 vs L2 regularization notes',
      subjectId: 'subj-ml',
      dueDate: daysFromNow(4),
      priority: 'high',
      status: 'todo',
      estimatedMinutes: 40,
    },
    {
      id: 'task-5',
      title: 'Draw BFS & DFS traversal comparisons',
      subjectId: 'subj-dsa',
      dueDate: daysFromNow(-1),
      priority: 'low',
      status: 'done',
      estimatedMinutes: 30,
    },
  ];
}

function buildStarterNotes(): StudyNote[] {
  return [
    {
      id: 'note-dbms-1',
      title: 'DBMS Normalization & ACID Properties',
      subjectId: 'subj-dbms',
      sourceType: 'pasted' as const,
      createdAt: daysFromNow(-3),
      tags: ['DBMS', 'SQL', 'Transactions', 'Normalization'],
      content: `Normalization reduces data redundancy and eliminates insertion, update, and deletion anomalies in relational schemas.

First Normal Form (1NF): Every column holds atomic indivisible values and there are no repeating groups.

Second Normal Form (2NF): The relation is in 1NF and every non-prime attribute is fully functionally dependent on the entire primary key, eliminating partial dependencies.

Third Normal Form (3NF): The relation is in 2NF and has no transitive dependencies of non-prime attributes on candidate keys.

Boyce-Codd Normal Form (BCNF): A stricter form of 3NF where for every non-trivial functional dependency X -> Y, the determinant X must be a superkey.

ACID Transactions guarantee reliable database processing even during crashes or concurrent writes.
Atomicity: Ensures a transaction is executed as an all-or-nothing unit; if any statement fails, all changes are rolled back.
Consistency: Ensures every transaction moves the database from one valid state to another while preserving integrity constraints.
Isolation: Ensures concurrent transactions execute without interfering with each other’s intermediate states.
Durability: Ensures committed changes survive power failures using write-ahead logging (WAL).`,
      chunkCount: 0,
    },
    {
      id: 'note-os-1',
      title: 'OS Deadlocks & CPU Scheduling',
      subjectId: 'subj-os',
      sourceType: 'pasted' as const,
      createdAt: daysFromNow(-2),
      tags: ['OS', 'Deadlock', 'Scheduling'],
      content: `Deadlock occurs when a set of processes are permanently blocked because each process holds a resource and waits for another resource held by another process in the set.

Coffman Conditions: Deadlock can occur only when Mutual Exclusion, Hold and Wait, No Preemption, and Circular Wait all hold simultaneously.
Mutual Exclusion: At least one resource must be held in a non-shareable mode.
Hold and Wait: A process holding at least one resource waits to acquire additional resources held by others.
No Preemption: Resources cannot be forcibly taken away from a process until voluntarily released.
Circular Wait: A closed cycle of processes exists where each waits for a resource held by the next.

Banker's Algorithm: A deadlock avoidance algorithm that tests safety before allocating resources, granting a request only if the resulting state stays safe.

CPU Scheduling compares waiting time, turnaround time, and response time.
Round-Robin Scheduling: Assigns a fixed time quantum to each ready process in cyclic order, making it ideal for interactive time-sharing systems.
Shortest Job First (SJF): Minimizes average waiting time by running the process with the smallest burst time next, though it risks starvation for long jobs.`,
      chunkCount: 0,
    },
    {
      id: 'note-rag-1',
      title: 'RAG & Bias-Variance Fundamentals',
      subjectId: 'subj-ml',
      sourceType: 'pasted' as const,
      createdAt: daysFromNow(-1),
      tags: ['ML', 'RAG', 'LLM', 'Regularization'],
      content: `Retrieval-Augmented Generation (RAG): Grounds large language model responses in external retrieved documents so answers stay accurate, traceable, and up to date with private notes.

Chunking: Splits long documents into overlapping passages so semantic retrieval preserves context across sentence boundaries.
Hybrid Retrieval: Combines dense embedding cosine similarity with sparse keyword matching (such as BM25) to catch both conceptual meaning and exact terms.

Overfitting: Occurs when a model memorizes noise in training data, showing very low training error but high validation error.
Regularization: Adds a penalty term to the loss function to discourage overly complex weights and improve generalization.
L1 Regularization (Lasso): Adds the sum of absolute weight values and can shrink irrelevant feature weights to exact zero.
L2 Regularization (Ridge): Adds the sum of squared weight values, distributing shrinkage smoothly across correlated features.`,
      chunkCount: 0,
    },
  ].map((n) => ({ ...n, chunkCount: chunkText(n.content, 480, 80).length }));
}

function buildWelcomeMessage(noteCount: number): ChatMessage[] {
  return [
    {
      id: 'msg-welcome',
      role: 'assistant',
      timestamp: new Date().toISOString(),
      intent: 'general_qa',
      engineMode: 'local',
      content:
        noteCount > 0
          ? `Welcome to your personal **AI StudyMate** workspace. I indexed **${noteCount} starter note${noteCount === 1 ? '' : 's'}** so you can try RAG Q&A, quizzes, and timetable generation right away.`
          : `Welcome to your personal **AI StudyMate** workspace. Add your first course and paste or upload notes in **Notes & RAG** to start asking cited questions and generating quizzes.`,
      followUps:
        noteCount > 0
          ? [
              'What is the difference between BCNF and 3NF?',
              'Explain the Coffman conditions for deadlock',
              'What is hybrid retrieval in RAG?',
              'Build a study timetable for my weak subjects',
            ]
          : [
              'Plan my study timetable for this week',
              'How should I structure my study sessions?',
            ],
    },
  ];
}

const neutralProfile: UserProfile = {
  name: 'Student',
  email: '',
  role: 'Learner',
  streak: 0,
  dailyGoalHours: 4,
  notificationPreferences: {
    browser: true,
    sound: true,
  },
};

const initialAISettings: AISettings = {
  backendUrl: 'http://localhost:8000',
  provider: 'auto',
  apiKey: '',
  model: 'gemini-2.5-flash',
  ragTopK: 4,
  chunkSize: 480,
};

interface WorkspaceSnapshot {
  subjects: Subject[];
  tasks: Task[];
  sessions: StudySession[];
  events: CalendarEvent[];
  notes: StudyNote[];
  chatMessages: ChatMessage[];
  timetablePlans: TimetablePlan[];
  quizzes: Quiz[];
  quizAttempts: QuizAttempt[];
  profile: UserProfile;
}

function createWorkspace(user: AuthAccount, includeStarterSamples: boolean): WorkspaceSnapshot {
  const starterNotes = includeStarterSamples ? buildStarterNotes() : [];
  return {
    subjects: includeStarterSamples ? buildStarterSubjects() : [],
    tasks: includeStarterSamples ? buildStarterTasks() : [],
    sessions: includeStarterSamples
      ? [
          { id: 's1', subjectId: 'subj-dbms', startTime: `${daysFromNow(-2)}T09:00:00`, duration: 60, type: 'work' },
          { id: 's2', subjectId: 'subj-dsa', startTime: `${daysFromNow(-1)}T18:00:00`, duration: 75, type: 'work' },
        ]
      : [],
    events: includeStarterSamples
      ? [
          { id: 'ev-1', title: 'DBMS Quiz — Normalization', date: daysFromNow(2), time: '10:00 - 11:00', subjectId: 'subj-dbms', kind: 'quiz' },
          { id: 'ev-2', title: 'Database Systems Mid-Sem', date: daysFromNow(9), time: '09:30 - 12:30', subjectId: 'subj-dbms', kind: 'exam' },
        ]
      : [],
    notes: starterNotes,
    chatMessages: buildWelcomeMessage(starterNotes.length),
    timetablePlans: [],
    quizzes: [],
    quizAttempts: [],
    profile: {
      name: user.name,
      email: user.email,
      role: user.role || 'Student',
      streak: 0,
      dailyGoalHours: user.dailyGoalHours || 4,
      notificationPreferences: { browser: true, sound: true },
    },
  };
}

function loadWorkspace(userId: string): WorkspaceSnapshot | null {
  try {
    const raw = localStorage.getItem(workspaceKey(userId));
    if (!raw) return null;
    return JSON.parse(raw) as WorkspaceSnapshot;
  } catch {
    return null;
  }
}

function saveWorkspace(userId: string | null, state: WorkspaceSnapshot) {
  if (!userId) return;
  try {
    localStorage.setItem(workspaceKey(userId), JSON.stringify(state));
  } catch {
    // Ignore quota errors
  }
}

function pickWorkspace(s: AppState): WorkspaceSnapshot {
  return {
    subjects: s.subjects,
    tasks: s.tasks,
    sessions: s.sessions,
    events: s.events,
    notes: s.notes,
    chatMessages: s.chatMessages,
    timetablePlans: s.timetablePlans,
    quizzes: s.quizzes,
    quizAttempts: s.quizAttempts,
    profile: s.profile,
  };
}

interface AppState {
  theme: ThemeMode;
  currentUser: AuthAccount | null;
  authToken: string | null;

  subjects: Subject[];
  tasks: Task[];
  sessions: StudySession[];
  events: CalendarEvent[];
  notes: StudyNote[];
  chatMessages: ChatMessage[];
  timetablePlans: TimetablePlan[];
  quizzes: Quiz[];
  quizAttempts: QuizAttempt[];
  profile: UserProfile;
  aiSettings: AISettings;

  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;

  setAuthenticatedSession: (
    user: AuthAccount,
    token: string | null,
    options?: { includeStarterSamples?: boolean; remoteData?: Partial<WorkspaceSnapshot> }
  ) => void;
  logout: () => void;
  clearCurrentAccountData: () => void;

  addSubject: (subject: Subject) => void;
  updateSubject: (id: string, subject: Partial<Subject>) => void;
  deleteSubject: (id: string) => void;

  addTask: (task: Task) => void;
  updateTask: (id: string, task: Partial<Task>) => void;
  deleteTask: (id: string) => void;
  reorderTasks: (tasks: Task[]) => void;

  addSession: (session: StudySession) => void;
  addEvent: (event: CalendarEvent) => void;
  addEventsBulk: (events: CalendarEvent[]) => void;
  deleteEvent: (id: string) => void;

  addNote: (note: Omit<StudyNote, 'chunkCount'>, options?: { skipSync?: boolean }) => void;
  deleteNote: (id: string) => void;

  addChatMessage: (message: ChatMessage) => void;
  clearChat: () => void;

  saveTimetablePlan: (plan: TimetablePlan) => void;
  deleteTimetablePlan: (id: string) => void;

  addQuiz: (quiz: Quiz) => void;
  addQuizAttempt: (attempt: QuizAttempt) => void;

  updateProfile: (profile: Partial<UserProfile>) => void;
  updateAISettings: (settings: Partial<AISettings>) => void;
  loadStarterSamples: () => void;
  resetDemoData: () => void;
}

const emptyWorkspace: WorkspaceSnapshot = {
  subjects: [],
  tasks: [],
  sessions: [],
  events: [],
  notes: [],
  chatMessages: buildWelcomeMessage(0),
  timetablePlans: [],
  quizzes: [],
  quizAttempts: [],
  profile: neutralProfile,
};

export const useStore = create<AppState>()(
  persist(
    (set, get) => {
      const commit = (updater: (state: AppState) => Partial<AppState>) => {
        set((state) => {
          const patch = updater(state);
          const next = { ...state, ...patch };
          if (next.currentUser) {
            saveWorkspace(next.currentUser.id, pickWorkspace(next));
          }
          return patch;
        });
      };

      return {
        theme: 'light',
        currentUser: null,
        authToken: null,
        ...emptyWorkspace,
        aiSettings: initialAISettings,

        setTheme: (theme) => set({ theme }),
        toggleTheme: () => set((state) => ({ theme: state.theme === 'light' ? 'dark' : 'light' })),

        setAuthenticatedSession: (user, token, options) => {
          const existing = loadWorkspace(user.id);
          const includeSamples = options?.includeStarterSamples ?? false;
          const ws: WorkspaceSnapshot = existing ?? createWorkspace(user, includeSamples);

          if (options?.remoteData) {
            if (options.remoteData.subjects && options.remoteData.subjects.length > 0) {
              ws.subjects = options.remoteData.subjects;
            }
            if (options.remoteData.tasks && options.remoteData.tasks.length > 0) {
              ws.tasks = options.remoteData.tasks;
            }
            if (options.remoteData.notes && options.remoteData.notes.length > 0) {
              ws.notes = options.remoteData.notes;
            }
          }

          ws.profile = {
            ...ws.profile,
            name: user.name,
            email: user.email,
            role: user.role || ws.profile.role,
            dailyGoalHours: user.dailyGoalHours || ws.profile.dailyGoalHours,
          };

          saveWorkspace(user.id, ws);
          set({
            currentUser: user,
            authToken: token,
            ...ws,
          });
        },

        logout: () => {
          const state = get();
          if (state.currentUser) {
            saveWorkspace(state.currentUser.id, pickWorkspace(state));
          }
          set({
            currentUser: null,
            authToken: null,
            ...emptyWorkspace,
          });
        },

        clearCurrentAccountData: () => {
          const state = get();
          if (state.currentUser) {
            localStorage.removeItem(workspaceKey(state.currentUser.id));
          }
          set({
            currentUser: null,
            authToken: null,
            ...emptyWorkspace,
          });
        },

        addSubject: (subject) => {
          commit((s) => ({ subjects: [...s.subjects, subject] }));
          syncCreateSubject(get().aiSettings.backendUrl, get().authToken, subject);
        },
        updateSubject: (id, updatedSubject) =>
          commit((state) => ({
            subjects: state.subjects.map((s) => (s.id === id ? { ...s, ...updatedSubject } : s)),
          })),
        deleteSubject: (id) => {
          commit((state) => ({
            subjects: state.subjects.filter((s) => s.id !== id),
            tasks: state.tasks.filter((t) => t.subjectId !== id),
          }));
          syncDeleteSubject(get().aiSettings.backendUrl, get().authToken, id);
        },

        addTask: (task) => {
          commit((state) => ({ tasks: [task, ...state.tasks] }));
          syncCreateTask(get().aiSettings.backendUrl, get().authToken, task);
        },
        updateTask: (id, updatedTask) => {
          commit((state) => ({
            tasks: state.tasks.map((t) => (t.id === id ? { ...t, ...updatedTask } : t)),
          }));
          syncUpdateTask(get().aiSettings.backendUrl, get().authToken, id, updatedTask);
        },
        deleteTask: (id) => {
          commit((state) => ({
            tasks: state.tasks.filter((t) => t.id !== id),
          }));
          syncDeleteTask(get().aiSettings.backendUrl, get().authToken, id);
        },
        reorderTasks: (tasks) => commit(() => ({ tasks })),

        addSession: (session) =>
          commit((state) => {
            const today = todayStr();
            const lastDate = state.profile.lastSessionDate;
            const yesterday = daysFromNow(-1);
            let newStreak = state.profile.streak;
            if (lastDate !== today) {
              newStreak = lastDate === yesterday ? newStreak + 1 : 1;
            }
            const updatedSubjects =
              session.type === 'work'
                ? state.subjects.map((s) =>
                    s.id === session.subjectId
                      ? {
                          ...s,
                          totalHours: Number((s.totalHours + session.duration / 60).toFixed(1)),
                          progress: Math.min(100, s.progress + 2),
                        }
                      : s
                  )
                : state.subjects;

            return {
              sessions: [...state.sessions, session],
              subjects: updatedSubjects,
              profile: { ...state.profile, streak: newStreak, lastSessionDate: today },
            };
          }),

        addEvent: (event) => commit((state) => ({ events: [...state.events, event] })),
        addEventsBulk: (events) => commit((state) => ({ events: [...state.events, ...events] })),
        deleteEvent: (id) => commit((state) => ({ events: state.events.filter((e) => e.id !== id) })),

        addNote: (note, options) => {
          const chunkCount = chunkText(note.content, get().aiSettings.chunkSize, 80).length;
          commit((state) => ({ notes: [{ ...note, chunkCount }, ...state.notes] }));
          if (!options?.skipSync) {
            syncCreateNote(get().aiSettings.backendUrl, get().authToken, note);
          }
        },
        deleteNote: (id) => {
          commit((state) => ({ notes: state.notes.filter((n) => n.id !== id) }));
          syncDeleteNote(get().aiSettings.backendUrl, get().authToken, id);
        },

        addChatMessage: (message) =>
          commit((state) => ({ chatMessages: [...state.chatMessages, message] })),
        clearChat: () => commit((state) => ({ chatMessages: buildWelcomeMessage(state.notes.length) })),

        saveTimetablePlan: (plan) =>
          commit((state) => ({ timetablePlans: [plan, ...state.timetablePlans].slice(0, 6) })),
        deleteTimetablePlan: (id) =>
          commit((state) => ({ timetablePlans: state.timetablePlans.filter((p) => p.id !== id) })),

        addQuiz: (quiz) => commit((state) => ({ quizzes: [quiz, ...state.quizzes].slice(0, 10) })),
        addQuizAttempt: (attempt) =>
          commit((state) => ({
            quizAttempts: [attempt, ...state.quizAttempts],
            subjects: state.subjects.map((s) =>
              s.id === attempt.subjectId && attempt.percentage >= 70
                ? { ...s, progress: Math.min(100, s.progress + 4) }
                : s
            ),
          })),

        updateProfile: (profile) =>
          commit((state) => ({
            profile: { ...state.profile, ...profile },
            currentUser: state.currentUser
              ? {
                  ...state.currentUser,
                  name: profile.name ?? state.currentUser.name,
                  role: profile.role ?? state.currentUser.role,
                  dailyGoalHours: profile.dailyGoalHours ?? state.currentUser.dailyGoalHours,
                }
              : null,
          })),
        updateAISettings: (aiSettings) =>
          set((state) => ({ aiSettings: { ...state.aiSettings, ...aiSettings } })),

        loadStarterSamples: () => {
          const user = get().currentUser;
          if (!user) return;
          commit(() => createWorkspace(user, true));
        },

        resetDemoData: () => {
          const user = get().currentUser;
          if (!user) return;
          commit(() => createWorkspace(user, true));
        },
      };
    },
    {
      name: 'ai-studymate-session-v3',
    }
  )
);
