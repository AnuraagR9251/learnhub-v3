'use client';

import { useEffect, useState } from 'react';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import type { User } from '@/types';

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/users')
      .then((r) => setUsers(r.data.users || r.data))
      .finally(() => setLoading(false));
  }, []);

  const changeRole = async (userId: string, role: string) => {
    try {
      await api.patch(`/users/${userId}/role`, { role });
      setUsers((prev) => prev.map((u) => u.id === userId ? { ...u, role: role as any } : u));
      toast.success('Role updated');
    } catch { toast.error('Failed to update role'); }
  };

  const deactivate = async (userId: string) => {
    if (!confirm('Deactivate this user?')) return;
    try {
      await api.delete(`/users/${userId}`);
      setUsers((prev) => prev.map((u) => u.id === userId ? { ...u, isActive: false } : u));
      toast.success('User deactivated');
    } catch { toast.error('Failed'); }
  };

  if (loading) return <div className="skeleton h-60" />;

  const ROLE_COLORS: Record<string, string> = { student: 'text-violet-400 bg-violet-500/15', instructor: 'text-emerald-400 bg-emerald-500/15', admin: 'text-red-400 bg-red-500/15' };

  return (
    <div className="max-w-5xl mx-auto">
      <h1 className="text-2xl font-extrabold mb-6">User Management</h1>
      <div className="glass-card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-800 text-left text-[11px] uppercase tracking-wider text-slate-500">
              <th className="p-4">User</th>
              <th className="p-4">Role</th>
              <th className="p-4">Status</th>
              <th className="p-4">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b border-slate-800/50 hover:bg-slate-800/30">
                <td className="p-4">
                  <p className="font-semibold">{u.fullName}</p>
                  <p className="text-xs text-slate-500">{u.email}</p>
                </td>
                <td className="p-4">
                  <select value={u.role} onChange={(e) => changeRole(u.id, e.target.value)}
                    className="px-3 py-1 rounded-lg bg-slate-800 border border-slate-700 text-xs text-white outline-none">
                    <option value="student">Student</option>
                    <option value="instructor">Instructor</option>
                    <option value="admin">Admin</option>
                  </select>
                </td>
                <td className="p-4">
                  <span className={`text-[11px] font-semibold ${u.isActive ? 'text-emerald-400' : 'text-red-400'}`}>
                    {u.isActive ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="p-4">
                  {u.isActive && (
                    <button onClick={() => deactivate(u.id)}
                      className="text-xs text-red-400 hover:text-red-300 font-semibold">Deactivate</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
