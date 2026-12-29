import type { ReactNode } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Toaster } from 'sonner';
import Dashboard from './pages/Dashboard';
import Subjects from './pages/Subjects';
import Planner from './pages/Planner';
import Calendar from './pages/Calendar';
import Timer from './pages/Timer';
import Analytics from './pages/Analytics';
import Settings from './pages/Settings';
import Landing from './pages/Landing';
import Auth from './pages/Auth';
import Assistant from './pages/Assistant';
import NotesRAG from './pages/NotesRAG';
import Timetable from './pages/Timetable';
import QuizStudio from './pages/QuizStudio';
import MainLayout from './components/layout/MainLayout';
import { useStore } from './store/useStore';

function RequireAuth({ children }: { children: ReactNode }) {
  const currentUser = useStore((s) => s.currentUser);
  const location = useLocation();
  if (!currentUser) {
    return <Navigate to="/auth" state={{ from: location.pathname }} replace />;
  }
  return <>{children}</>;
}

function HomeRoute() {
  const currentUser = useStore((s) => s.currentUser);
  return currentUser ? <Navigate to="/dashboard" replace /> : <Landing />;
}

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<HomeRoute />} />
        <Route path="/landing" element={<Landing />} />
        <Route path="/auth" element={<Auth />} />
        <Route
          element={
            <RequireAuth>
              <MainLayout />
            </RequireAuth>
          }
        >
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/subjects" element={<Subjects />} />
          <Route path="/planner" element={<Planner />} />
          <Route path="/calendar" element={<Calendar />} />
          <Route path="/timer" element={<Timer />} />
          <Route path="/assistant" element={<Assistant />} />
          <Route path="/notes" element={<NotesRAG />} />
          <Route path="/timetable" element={<Timetable />} />
          <Route path="/quiz" element={<QuizStudio />} />
          <Route path="/analytics" element={<Analytics />} />
          <Route path="/settings" element={<Settings />} />
        </Route>
      </Routes>
      <Toaster position="bottom-right" richColors />
    </Router>
  );
}

export default App;
