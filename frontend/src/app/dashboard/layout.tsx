'use client';

import { useAuth } from '@/contexts/AuthContext';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import api from '@/lib/api';

import { LayoutDashboard, BookOpen, FileQuestion, TrendingUp, Trophy, Award, UserCircle } from 'lucide-react';

const NAV_ITEMS = [
  { href: '/dashboard', icon: <LayoutDashboard className="w-5 h-5" />, label: 'Dashboard' },
  { href: '/dashboard/courses', icon: <BookOpen className="w-5 h-5" />, label: 'Courses' },
  { href: '/dashboard/quiz', icon: <FileQuestion className="w-5 h-5" />, label: 'Quiz' },
  { href: '/dashboard/analytics', icon: <TrendingUp className="w-5 h-5" />, label: 'Analytics' },
  { href: '/dashboard/leaderboard', icon: <Trophy className="w-5 h-5" />, label: 'Leaderboard' },
  { href: '/dashboard/certificates', icon: <Award className="w-5 h-5" />, label: 'Certificates' },
  { href: '/dashboard/profile', icon: <UserCircle className="w-5 h-5" />, label: 'Profile' },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [studyTimer, setStudyTimer] = useState(0);
  const [isActive, setIsActive] = useState(true);

  useEffect(() => {
    if (!loading && !user) router.replace('/login');
  }, [user, loading, router]);

  useEffect(() => {
    const handleVisibility = () => setIsActive(document.visibilityState === 'visible' && document.hasFocus());
    
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', handleVisibility);
    window.addEventListener('blur', handleVisibility);
    
    // Initial check
    handleVisibility();

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', handleVisibility);
      window.removeEventListener('blur', handleVisibility);
    };
  }, []);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (user && isActive) {
      interval = setInterval(() => {
        setStudyTimer((t) => {
          const newTime = t + 1;
          if (newTime > 0 && newTime % 60 === 0) {
            // Sync 1 minute to the backend
            api.post('/analytics/study-session', { durationMinutes: 1 }).catch(() => null);
          }
          return newTime;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [user, isActive]);

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-10 h-10 border-3 border-violet-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const initials = user.fullName?.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase() || '??';
  const timerDisplay = `${String(Math.floor(studyTimer / 60)).padStart(2, '0')}:${String(studyTimer % 60).padStart(2, '0')}`;

  return (
    <div className="flex min-h-screen">
      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-40 w-[260px] bg-slate-900/95 backdrop-blur-xl border-r border-slate-800 flex flex-col p-4 transition-transform lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <Link href="/dashboard" className="flex items-center gap-3 mb-6 px-2">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-violet-600 flex items-center justify-center text-white font-bold text-sm">L</div>
          <span className="text-lg font-extrabold tracking-tight gradient-text">LearnHub</span>
        </Link>

        <p className="text-[10px] font-bold tracking-widest uppercase text-slate-500 px-3 mb-2">Navigation</p>
        <nav className="flex flex-col gap-0.5 mb-4">
          {NAV_ITEMS.map((item) => (
            <Link key={item.href} href={item.href} onClick={() => setSidebarOpen(false)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                pathname === item.href
                  ? 'bg-violet-500/15 text-violet-400 border-r-2 border-violet-400'
                  : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
              }`}>
              <span className="text-base">{item.icon}</span>
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Study session timer */}
        <p className="text-[10px] font-bold tracking-widest uppercase text-slate-500 px-3 mb-2">Study Session</p>
        <div className="glass-card p-3 flex items-center justify-between mb-4 border border-violet-500/20 shadow-[0_0_15px_rgba(139,92,246,0.1)]">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Active Session</p>
            <p className={`font-mono text-xl font-bold ${isActive ? 'text-emerald-400' : 'text-amber-500'}`}>{timerDisplay}</p>
          </div>
          <div className="flex flex-col items-end">
            <span className={`flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest ${isActive ? 'text-emerald-400' : 'text-amber-500'}`}>
              {isActive ? (
                <><span className="relative flex h-2 w-2"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span><span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span></span> Tracking</>
              ) : (
                <><span className="w-2 h-2 rounded-full bg-amber-500"></span> Paused</>
              )}
            </span>
          </div>
        </div>

        {/* User card */}
        <div className="mt-auto border-t border-slate-800 pt-4">
          <div className="flex items-center gap-3 px-2 mb-3">
            <div className="w-8 h-8 rounded-lg bg-violet-500 flex items-center justify-center text-white font-bold text-xs font-mono">{initials}</div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold truncate">{user.fullName}</p>
              <p className="text-[11px] text-slate-500 capitalize">{user.role}</p>
            </div>
          </div>
          <button onClick={logout}
            className="w-full py-2 rounded-lg text-xs font-semibold text-slate-400 hover:text-red-400 hover:bg-slate-800/60 transition">
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/60 z-30 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Main content */}
      <main className="flex-1 lg:ml-[260px] min-h-screen">
        {/* Top bar */}
        <header className="sticky top-0 z-20 px-4 sm:px-6 py-3 bg-slate-950/80 backdrop-blur-xl border-b border-slate-800/50 flex items-center justify-between">
          <button className="lg:hidden text-slate-400 hover:text-white" onClick={() => setSidebarOpen(true)}>
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" /></svg>
          </button>
          <div className="hidden lg:block" />
          <div className="flex items-center gap-3">
            <div className="hidden sm:block text-right">
              <p className="text-xs text-slate-400">Welcome back</p>
              <p className="text-sm font-semibold">{user.fullName}</p>
            </div>
            <div className="w-9 h-9 rounded-xl bg-violet-500 flex items-center justify-center text-white font-bold text-xs">{initials}</div>
          </div>
        </header>
        <div className="p-4 sm:p-6 lg:p-8 animate-fade-up">
          {children}
        </div>
      </main>
    </div>
  );
}
