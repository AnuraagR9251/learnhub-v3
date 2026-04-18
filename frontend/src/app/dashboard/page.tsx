'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/lib/api';
import Link from 'next/link';
import { Sun, Moon, BookOpen, Flame, Zap, Trophy, LayoutDashboard, CheckCircle } from 'lucide-react';
import type { DashboardMetrics, XPInfo, StreakInfo, Enrollment } from '@/types';

export default function DashboardPage() {
  const { user } = useAuth();
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [xpInfo, setXpInfo] = useState<XPInfo | null>(null);
  const [streak, setStreak] = useState<StreakInfo | null>(null);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/analytics/dashboard').then((r) => setMetrics(r.data)),
      api.get('/gamification/xp').then((r) => setXpInfo(r.data)),
      api.get('/gamification/streak').then((r) => setStreak(r.data)),
      api.get('/courses/enrolled').then((r) => setEnrollments(r.data)),
      api.post('/gamification/check-in').catch(() => {}),
    ]).finally(() => setLoading(false));
  }, []);

  const hour = new Date().getHours();
  const greetingIcon = hour < 12 ? <Sun className="w-6 h-6 text-amber-400 inline" /> : hour < 17 ? <BookOpen className="w-6 h-6 text-violet-400 inline" /> : <Moon className="w-6 h-6 text-indigo-400 inline" />;

  if (loading) {
    return (
      <div className="space-y-6">
        {[1, 2, 3].map((i) => (
          <div key={i} className="skeleton h-32 w-full" />
        ))}
      </div>
    );
  }

  const statCards = [
    { label: 'Courses', value: metrics?.totalCourses || 0, icon: <BookOpen className="w-6 h-6" />, color: 'from-violet-500/20 to-violet-600/5', textColor: 'text-violet-400' },
    { label: 'Completed', value: metrics?.completedCourses || 0, icon: <CheckCircle className="w-6 h-6" />, color: 'from-emerald-500/20 to-emerald-600/5', textColor: 'text-emerald-400' },
    { label: 'Total XP', value: xpInfo?.xp?.toLocaleString() || '0', icon: <Zap className="w-6 h-6" />, color: 'from-amber-500/20 to-amber-600/5', textColor: 'text-amber-400' },
    { label: 'Quizzes Done', value: metrics?.totalQuizzes || 0, icon: <Trophy className="w-6 h-6" />, color: 'from-red-500/20 to-red-600/5', textColor: 'text-red-400' },
  ];

  return (
    <div className="max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-start justify-between mb-6 flex-wrap gap-4">
        <div>
          <p className="text-[10px] font-bold tracking-widest uppercase text-slate-500 mb-1">Dashboard</p>
          <h1 className="text-2xl font-extrabold tracking-tight flex items-center gap-2">
            Hey, {user?.fullName?.split(' ')[0]} {greetingIcon}
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            {metrics?.totalQuizzes ? `You've taken ${metrics.totalQuizzes} quizzes. ` : 'Welcome! '}
            {(streak?.currentStreak || 0) > 0 ? `${streak?.currentStreak}-day streak — keep going!` : 'Start learning to build your streak!'}
          </p>
        </div>
        <div className="bg-gradient-to-r from-amber-500 to-red-500 text-white rounded-2xl px-5 py-3 flex items-center gap-3">
          <span className="text-white"><Flame size={32} /></span>
          <div>
            <p className="text-2xl font-bold font-mono leading-none">{streak?.currentStreak || 0}</p>
            <p className="text-[11px] opacity-85">day streak</p>
          </div>
        </div>
      </div>

      {/* XP Level Bar */}
      {xpInfo && (
        <div className="glass-card p-5 mb-6">
          <div className="flex justify-between items-center mb-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold px-3 py-1 rounded-full bg-violet-500/15 text-violet-400">
                Lv.{xpInfo.level} · {xpInfo.title}
              </span>
              <span className="text-xs text-slate-500">Level progress</span>
            </div>
            <span className="text-sm font-bold font-mono text-white">{xpInfo.xp.toLocaleString()} XP</span>
          </div>
          <div className="xp-track">
            <div className="xp-fill" style={{ width: `${xpInfo.pct}%` }} />
          </div>
          <div className="flex justify-between mt-1">
            <span className="text-[11px] text-slate-500">{xpInfo.min.toLocaleString()} XP</span>
            <span className="text-[11px] text-slate-500">{xpInfo.max.toLocaleString()} XP (next)</span>
          </div>
        </div>
      )}

      {/* Stat Cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        {statCards.map((s) => (
          <div key={s.label} className="glass-card p-5 group cursor-pointer hover:scale-[1.02] transition-transform">
            <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${s.color} flex items-center justify-center text-lg mb-3`}>
              {s.icon}
            </div>
            <p className={`text-2xl font-extrabold font-mono ${s.textColor}`}>{s.value}</p>
            <p className="text-xs text-slate-500 mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 mb-6">
        {/* Performance chart */}
        <div className="lg:col-span-3 glass-card p-5">
          <p className="text-[10px] font-bold tracking-widest uppercase text-slate-500 mb-1">Performance</p>
          <p className="text-sm font-bold mb-4">Quiz scores over time</p>
          {metrics?.recentScores && metrics.recentScores.length >= 2 ? (
            <div className="flex items-end gap-2 h-40">
              {metrics.recentScores.slice(0, 12).reverse().map((s, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-1">
                  <span className="text-[10px] font-mono text-slate-500">{s.score}%</span>
                  <div className="w-full rounded-t-md transition-all" style={{
                    height: `${s.score * 1.2}px`,
                    background: s.score >= 70 ? '#10b981' : s.score >= 40 ? '#f59e0b' : '#ef4444',
                    opacity: 0.75,
                  }} />
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-slate-500 text-sm">
              <div className="flex justify-center mb-2 text-slate-400"><LayoutDashboard size={32} /></div>
              No quiz data yet — <Link href="/dashboard/quiz" className="text-violet-400">take a quiz</Link> to see your trend
            </div>
          )}
        </div>

        {/* Continue learning */}
        <div className="lg:col-span-2 glass-card p-5 flex flex-col">
          <p className="text-[10px] font-bold tracking-widest uppercase text-slate-500 mb-1">Learning</p>
          <p className="text-sm font-bold mb-4">Continue where you left off</p>
          <div className="flex flex-col gap-2.5 flex-grow">
            {enrollments
              .filter((e) => e.status === 'active')
              .slice(0, 4)
              .map((e) => (
                <Link key={e.id} href={`/dashboard/courses/${e.courseId}`}
                  className="flex items-center gap-3 p-3 rounded-xl border border-slate-800 hover:border-violet-500/30 transition group">
                  <div className="w-1 h-10 rounded-full flex-shrink-0" style={{ background: e.course?.color || '#7c3aed' }} />
                  <div className="flex-grow min-w-0">
                    <p className="text-sm font-semibold truncate group-hover:text-violet-400 transition">{e.course?.title}</p>
                    <div className="progress-track mt-1.5">
                      <div className="progress-fill" style={{ width: `${e.progressPct}%`, background: e.course?.color || '#7c3aed' }} />
                    </div>
                  </div>
                  <span className="text-sm font-bold font-mono flex-shrink-0" style={{ color: e.course?.color || '#7c3aed' }}>
                    {Math.round(e.progressPct)}%
                  </span>
                </Link>
              ))}
            {enrollments.filter((e) => e.status === 'active').length === 0 && (
              <div className="text-center py-6 text-slate-500 text-sm">
                <div className="flex justify-center mb-2 text-slate-400"><BookOpen size={32} /></div>
                <Link href="/dashboard/courses" className="text-violet-400">Browse courses</Link> to get started
              </div>
            )}
          </div>
          <Link href="/dashboard/courses" className="mt-3 text-xs text-slate-400 hover:text-violet-400 font-medium transition">
            View all courses →
          </Link>
        </div>
      </div>
    </div>
  );
}
