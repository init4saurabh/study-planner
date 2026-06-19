import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Subject, Task, StudySession, UserProfile } from '../types';

interface AppState {
  subjects: Subject[];
  tasks: Task[];
  sessions: StudySession[];
  profile: UserProfile;
  
  // Actions
  addSubject: (subject: Subject) => void;
  updateSubject: (id: string, subject: Partial<Subject>) => void;
  deleteSubject: (id: string) => void;
  
  addTask: (task: Task) => void;
  updateTask: (id: string, task: Partial<Task>) => void;
  deleteTask: (id: string) => void;
  reorderTasks: (tasks: Task[]) => void;
  
  addSession: (session: StudySession) => void;
  
  updateProfile: (profile: Partial<UserProfile>) => void;
}

const initialProfile: UserProfile = {
  name: 'Student',
  streak: 0,
  notificationPreferences: {
    browser: true,
    sound: true,
  },
};

export const useStore = create<AppState>()(
  persist(
    (set) => ({
      subjects: [],
      tasks: [],
      sessions: [],
      profile: initialProfile,
      
      addSubject: (subject) => set((state) => ({ subjects: [...state.subjects, subject] })),
      updateSubject: (id, updatedSubject) => set((state) => ({
        subjects: state.subjects.map((s) => s.id === id ? { ...s, ...updatedSubject } : s)
      })),
      deleteSubject: (id) => set((state) => ({
        subjects: state.subjects.filter((s) => s.id !== id),
        tasks: state.tasks.filter((t) => t.subjectId !== id)
      })),
      
      addTask: (task) => set((state) => ({ tasks: [...state.tasks, task] })),
      updateTask: (id, updatedTask) => set((state) => ({
        tasks: state.tasks.map((t) => t.id === id ? { ...t, ...updatedTask } : t)
      })),
      deleteTask: (id) => set((state) => ({
        tasks: state.tasks.filter((t) => t.id !== id)
      })),
      reorderTasks: (tasks) => set({ tasks }),
      
      addSession: (session) => set((state) => {
        const newSessions = [...state.sessions, session];
        // Simple streak logic
        const today = new Date().toISOString().split('T')[0];
        const lastDate = state.profile.lastSessionDate;
        let newStreak = state.profile.streak;
        
        if (lastDate !== today) {
            // Check if it was yesterday for incrementing, else reset if missed? 
            // Simple: just increment if it's a new day
            newStreak += 1;
        }

        return { 
            sessions: newSessions,
            profile: { ...state.profile, streak: newStreak, lastSessionDate: today }
        };
      }),
      
      updateProfile: (profile) => set((state) => ({ profile: { ...state.profile, ...profile } })),
    }),
    {
      name: 'study-planner-storage',
    }
  )
);
