import { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { useStore } from '@/store/useStore';
import { checkBackendHealth, type BackendHealth } from '@/lib/api';

export default function MainLayout() {
  const { theme, aiSettings } = useStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [health, setHealth] = useState<BackendHealth>({ online: false });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  useEffect(() => {
    let active = true;
    const probe = () => {
      checkBackendHealth(aiSettings.backendUrl).then((res) => {
        if (active) setHealth(res);
      });
    };
    probe();
    const id = setInterval(probe, 30000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, [aiSettings.backendUrl]);

  return (
    <div className="flex min-h-screen bg-background text-foreground dot-grid-bg">
      {/* Desktop sidebar */}
      <div className="hidden lg:block shrink-0">
        <Sidebar health={health} />
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <button
            type="button"
            aria-label="Close navigation menu"
            className="fixed inset-0 bg-foreground/30 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 h-full">
            <Sidebar health={health} onNavigate={() => setMobileOpen(false)} />
          </div>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <Topbar health={health} onMenuClick={() => setMobileOpen(true)} />
        <main className="flex-1 px-4 sm:px-6 lg:px-10 py-6 lg:py-8 max-w-[1440px] w-full mx-auto">
          <Outlet context={{ health, setHealth }} />
        </main>
      </div>
    </div>
  );
}
