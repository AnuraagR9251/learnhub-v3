'use client';

import { useEffect, useState } from 'react';
import api from '@/lib/api';
import type { DashboardMetrics } from '@/types';
import { LayoutDashboard, AlertTriangle, Target } from 'lucide-react';

export default function AnalyticsPage() {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [heatmap, setHeatmap] = useState<{ date: string; minutes: number }[]>([]);
  const [trends, setTrends] = useState<{ quizTitle: string; score: number; date: string }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/analytics/dashboard').then((r) => setMetrics(r.data)),
      api.get('/analytics/heatmap').then((r) => setHeatmap(r.data)),
      api.get('/analytics/performance').then((r) => setTrends(r.data)),
    ]).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="space-y-4">{[1, 2, 3].map((i) => <div key={i} className="skeleton h-40" />)}</div>;

  const avgScore = metrics?.avgScore || 0;
  const scoreColor = avgScore >= 70 ? 'text-emerald-400' : avgScore >= 40 ? 'text-amber-400' : 'text-red-400';

  return (
    <div className="max-w-7xl mx-auto">
      <p className="text-[10px] font-bold tracking-widest uppercase text-slate-500 mb-1">Analytics</p>
      <h1 className="text-2xl font-extrabold mb-6">Performance Dashboard</h1>

      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="glass-card p-5 text-center">
          <p className="text-3xl font-extrabold font-mono text-violet-400">{metrics?.totalQuizzes || 0}</p>
          <p className="text-xs text-slate-500 mt-1">Total Quizzes</p>
        </div>
        <div className="glass-card p-5 text-center">
          <p className={`text-3xl font-extrabold font-mono ${scoreColor}`}>{avgScore}%</p>
          <p className="text-xs text-slate-500 mt-1">Average Score</p>
        </div>
        <div className="glass-card p-5 text-center">
          <p className="text-3xl font-extrabold font-mono text-cyan-400">{metrics?.totalStudyMinutes || 0}</p>
          <p className="text-xs text-slate-500 mt-1">Study Minutes</p>
        </div>
        <div className="glass-card p-5 text-center">
          <p className="text-3xl font-extrabold font-mono text-emerald-400">{metrics?.completedCourses || 0}</p>
          <p className="text-xs text-slate-500 mt-1">Courses Done</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Heatmap */}
        <div className="glass-card p-5">
          <p className="text-[10px] font-bold tracking-widest uppercase text-slate-500 mb-1">Activity</p>
          <p className="text-sm font-bold mb-4">Study heatmap — 20 weeks</p>
          <div className="flex gap-[3px] overflow-x-auto pb-2">
            {Array.from({ length: 20 }, (_, w) => (
              <div key={w} className="flex flex-col gap-[3px]">
                {Array.from({ length: 7 }, (_, d) => {
                  const idx = w * 7 + d;
                  const cell = heatmap[idx];
                  const mins = cell?.minutes || 0;
                  let level = '';
                  if (mins >= 90) level = 'l4';
                  else if (mins >= 45) level = 'l3';
                  else if (mins >= 15) level = 'l2';
                  else if (mins > 0) level = 'l1';
                  return <div key={d} className={`hm-cell ${level}`} title={cell ? `${cell.date}: ${mins} min` : ''} />;
                })}
              </div>
            ))}
          </div>
          <div className="flex items-center gap-1.5 mt-2 text-[10px] text-slate-500">
            Less
            <div className="hm-cell" style={{ width: 10, height: 10 }} />
            <div className="hm-cell l1" style={{ width: 10, height: 10 }} />
            <div className="hm-cell l2" style={{ width: 10, height: 10 }} />
            <div className="hm-cell l3" style={{ width: 10, height: 10 }} />
            <div className="hm-cell l4" style={{ width: 10, height: 10 }} />
            More
          </div>
        </div>

        {/* Performance trend */}
        <div className="glass-card p-5">
          <p className="text-[10px] font-bold tracking-widest uppercase text-slate-500 mb-1">Performance</p>
          <p className="text-sm font-bold mb-4">Quiz score trend</p>
          {trends.length > 0 ? (
            <div className="flex items-end gap-2 h-40">
              {trends.slice(-12).map((t, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-1">
                  <span className="text-[9px] font-mono text-slate-500">{t.score}%</span>
                  <div className="w-full rounded-t-md" style={{
                    height: `${Math.max(t.score * 1.2, 8)}px`,
                    background: t.score >= 70 ? '#10b981' : t.score >= 40 ? '#f59e0b' : '#ef4444',
                    opacity: 0.8,
                  }} />
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-10 text-slate-500 text-sm">
              <div className="flex justify-center mb-2 text-slate-400"><LayoutDashboard size={28} /></div>
              Take quizzes to see your performance trend
            </div>
          )}
        </div>
      </div>

      {/* Early warning */}
      {avgScore > 0 && avgScore < 40 && (
        <div className="glass-card p-5 border-l-4 border-red-500 bg-red-500/5">
          <p className="text-sm font-bold text-red-400 flex items-center gap-2"><AlertTriangle className="w-4 h-4" /> Early Warning</p>
          <p className="text-xs text-slate-400 mt-1">Your average score is below 40%. Consider reviewing fundamentals and practicing more.</p>
        </div>
      )}

      {avgScore >= 80 && (
        <div className="glass-card p-5 border-l-4 border-emerald-500 bg-emerald-500/5">
          <p className="text-sm font-bold text-emerald-400 flex items-center gap-2"><Target className="w-4 h-4" /> Great Performance!</p>
          <p className="text-xs text-slate-400 mt-1">Your average score is {avgScore}%. You&apos;re on track for excellence.</p>
        </div>
      )}
    </div>
  );
}
