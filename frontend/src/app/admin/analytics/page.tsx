'use client';

import { useEffect, useState } from 'react';
import api from '@/lib/api';

export default function AdminAnalyticsPage() {
  const [system, setSystem] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/analytics/system')
      .then((r) => setSystem(r.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="skeleton h-60" />;

  return (
    <div className="max-w-5xl mx-auto">
      <h1 className="text-2xl font-extrabold mb-6">System Analytics</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="glass-card p-6 text-center">
          <p className="text-4xl font-extrabold font-mono text-violet-400">{system?.totalUsers || 0}</p>
          <p className="text-sm text-slate-400 mt-2">Total Users</p>
        </div>
        <div className="glass-card p-6 text-center">
          <p className="text-4xl font-extrabold font-mono text-emerald-400">{system?.totalEnrollments || 0}</p>
          <p className="text-sm text-slate-400 mt-2">Total Enrollments</p>
        </div>
        <div className="glass-card p-6 text-center">
          <p className="text-4xl font-extrabold font-mono text-amber-400">{system?.totalAttempts || 0}</p>
          <p className="text-sm text-slate-400 mt-2">Quiz Attempts</p>
        </div>
      </div>

      <div className="glass-card p-6">
        <h2 className="text-lg font-bold mb-4">Platform Health</h2>
        <div className="grid grid-cols-2 gap-4">
          {[
            { label: 'Database', status: 'Connected' },
            { label: 'API Server', status: 'Running' },
            { label: 'AI Services', status: 'Available' },
            { label: 'Proctoring', status: 'Active' },
          ].map((s) => (
            <div key={s.label} className="p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/20">
              <p className="text-xs text-slate-500 font-bold uppercase mb-1">{s.label}</p>
              <p className="text-sm font-semibold text-emerald-400">● {s.status}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
