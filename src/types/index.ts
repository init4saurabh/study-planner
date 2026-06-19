export type Priority = 'low' | 'medium' | 'high';
export type TaskStatus = 'todo' | 'in-progress' | 'done';

export interface Subject {
  id: string;
  name: string;
  color: string;
  progress: number;
  totalHours: number;
}

export interface Task {
  id: string;
  title: string;
  subjectId: string;
  dueDate: string;
  priority: Priority;
  status: TaskStatus;
}

export interface StudySession {
  id: string;
  subjectId: string;
  startTime: string;
  duration: number; // in minutes
  type: 'work' | 'break';
}

export interface Deadline {
  id: string;
  title: string;
  date: string;
  subjectId: string;
  priority: Priority;
}

export interface UserProfile {
  name: string;
  avatar?: string;
  streak: number;
  lastSessionDate?: string;
  notificationPreferences: {
    browser: boolean;
    sound: boolean;
  };
}
