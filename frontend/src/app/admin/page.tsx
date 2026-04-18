'use client';

import { useEffect, useState } from 'react';
import api from '@/lib/api';
import Link from 'next/link';
import { Users, ShieldAlert } from 'lucide-react';

export default function AdminDashboard() {
  const [system, setSystem] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/analytics/system')
      .then((r) => setSystem(r.data))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-6xl mx-auto">
      <h1 className="text-2xl font-extrabold mb-6">Admin Dashboard</h1>

      {loading ? <div className="skeleton h-40" /> : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <div className="glass-card p-5 text-center">
            <p className="text-3xl font-bold font-mono text-violet-400">{system?.totalUsers || 0}</p>
            <p className="text-xs text-slate-500 mt-1">Total Users</p>
          </div>
          <div className="glass-card p-5 text-center">
            <p className="text-3xl font-bold font-mono text-emerald-400">{system?.totalEnrollments || 0}</p>
            <p className="text-xs text-slate-500 mt-1">Enrollments</p>
          </div>
          <div className="glass-card p-5 text-center">
            <p className="text-3xl font-bold font-mono text-amber-400">{system?.totalAttempts || 0}</p>
            <p className="text-xs text-slate-500 mt-1">Quiz Attempts</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Link href="/admin/users" className="glass-card p-5 hover:scale-[1.02] transition-transform">
          <div className="mb-2 text-slate-400"><Users size={24} /></div>
          <h3 className="text-sm font-bold">User Management</h3>
          <p className="text-xs text-slate-400 mt-1">Manage users, roles, and access</p>
        </Link>
        <Link href="/admin/proctoring" className="glass-card p-5 hover:scale-[1.02] transition-transform">
          <div className="mb-2 text-slate-400"><ShieldAlert size={24} /></div>
          <h3 className="text-sm font-bold">Proctoring Monitor</h3>
          <p className="text-xs text-slate-400 mt-1">Review flagged cheating incidents</p>
        </Link>
      </div>
    </div>
  );
}
