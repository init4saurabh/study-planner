export type Priority = 'low' | 'medium' | 'high';
export type TaskStatus = 'todo' | 'in-progress' | 'done';
export type ThemeMode = 'light' | 'dark';
export type PeakWindow = 'morning' | 'afternoon' | 'evening' | 'night';
export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced';

export interface Subject {
  id: string;
  name: string;
  code: string;
  color: string; // Tailwind bg class or hex key
  progress: number;
  totalHours: number;
  targetHours: number;
  examDate?: string;
  weakTopics?: string[];
}

export interface Task {
  id: string;
  title: string;
  subjectId: string;
  dueDate: string;
  priority: Priority;
  status: TaskStatus;
  estimatedMinutes?: number;
  notes?: string;
}

export interface StudySession {
  id: string;
  subjectId: string;
  startTime: string;
  duration: number; // in minutes
  type: 'work' | 'break';
}

export interface CalendarEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  time: string; // e.g. "09:00 - 10:30"
  subjectId?: string;
  kind: 'exam' | 'study' | 'deadline' | 'quiz';
}

export interface NoteChunk {
  id: string;
  noteId: string;
  noteTitle: string;
  index: number;
  content: string;
  tokenEstimate: number;
}

export interface StudyNote {
  id: string;
  title: string;
  subjectId: string;
  content: string;
  sourceType: 'pasted' | 'uploaded';
  fileName?: string;
  createdAt: string;
  chunkCount: number;
  tags: string[];
}

export interface Citation {
  noteId: string;
  noteTitle: string;
  chunkIndex: number;
  excerpt: string;
  score: number; // 0..1
}

export interface WorkflowStepTrace {
  node: string;
  label: string;
  status: 'completed' | 'skipped';
  durationMs: number;
  detail: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  intent?: 'rag_qa' | 'timetable_plan' | 'quiz_gen' | 'study_coach' | 'general_qa';
  citations?: Citation[];
  workflowTrace?: WorkflowStepTrace[];
  followUps?: string[];
  engineMode?: 'fastapi' | 'local' | 'gemini' | 'openai';
}

export interface TimetableBlock {
  id: string;
  day: string; // Mon..Sun
  startTime: string;
  endTime: string;
  subjectId: string;
  subjectName: string;
  topic: string;
  method: 'Deep Work' | 'Active Recall' | 'Pomodoro' | 'Spaced Revision' | 'Mock Practice';
  priority: Priority;
  color: string;
}

export interface TimetablePlan {
  id: string;
  title: string;
  createdAt: string;
  hoursPerDay: number;
  peakWindow: PeakWindow;
  sessionMinutes: number;
  rationale: string;
  blocks: TimetableBlock[];
  workflowTrace?: WorkflowStepTrace[];
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  sourceNoteTitle?: string;
  difficulty: DifficultyLevel;
}

export interface Quiz {
  id: string;
  title: string;
  subjectId: string;
  createdAt: string;
  difficulty: DifficultyLevel;
  sourceNoteId?: string;
  questions: QuizQuestion[];
}

export interface QuizAttempt {
  id: string;
  quizId: string;
  quizTitle: string;
  subjectId: string;
  score: number;
  total: number;
  percentage: number;
  completedAt: string;
  answers: number[];
}

export interface AISettings {
  backendUrl: string;
  provider: 'auto' | 'local' | 'gemini' | 'openai';
  apiKey: string;
  model: string;
  ragTopK: number;
  chunkSize: number;
}

export interface AuthAccount {
  id: string;
  name: string;
  email: string;
  role: string;
  dailyGoalHours: number;
  mode: 'server' | 'local';
  createdAt: string;
}

export interface UserProfile {
  name: string;
  email: string;
  role: string;
  streak: number;
  lastSessionDate?: string;
  dailyGoalHours: number;
  notificationPreferences: {
    browser: boolean;
    sound: boolean;
  };
}
