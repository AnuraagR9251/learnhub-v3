'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { Edit3, Flame } from 'lucide-react';
import type { XPInfo, StreakInfo, Badge, Enrollment } from '@/types';

export default function ProfilePage() {
  const { user } = useAuth();
  const [xpInfo, setXpInfo] = useState<XPInfo | null>(null);
  const [streak, setStreak] = useState<StreakInfo | null>(null);
  const [badges, setBadges] = useState<Badge[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [attempts, setAttempts] = useState<any[]>([]);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ fullName: '', college: '', year: '' });

  useEffect(() => {
    Promise.all([
      api.get('/gamification/xp').then((r) => setXpInfo(r.data)),
      api.get('/gamification/streak').then((r) => setStreak(r.data)),
      api.get('/gamification/badges').then((r) => setBadges(r.data)),
      api.get('/courses/enrolled').then((r) => setEnrollments(r.data)),
    ]);
  }, []);

  useEffect(() => {
    if (user) setForm({ fullName: user.fullName, college: user.college || '', year: user.year || '' });
  }, [user]);

  const handleSave = async () => {
    try {
      await api.patch(`/users/${user!.id}`, form);
      toast.success('Profile updated!');
      setEditing(false);
    } catch { toast.error('Failed to update'); }
  };

  const initials = user?.fullName?.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase() || '??';
  const completed = enrollments.filter((e) => e.status === 'completed').length;
  const inProgress = enrollments.filter((e) => e.status === 'active').length;

  return (
    <div className="max-w-4xl mx-auto">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left column */}
        <div className="space-y-4">
          <div className="glass-card p-6 text-center">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-500 to-violet-600 flex items-center justify-center text-white font-bold text-xl font-mono mx-auto mb-3">
              {initials}
            </div>
            <h3 className="text-lg font-extrabold">{user?.fullName}</h3>
            <p className="text-xs text-slate-400 mt-1">{user?.college || 'No college set'} · {user?.year || 'Year N/A'}</p>

            <div className="grid grid-cols-3 gap-2 mt-5">
              <div>
                <p className="text-lg font-bold font-mono text-violet-400">{xpInfo?.xp?.toLocaleString() || 0}</p>
                <p className="text-[10px] text-slate-500">XP</p>
              </div>
              <div>
                <p className="text-lg font-bold font-mono text-amber-400">{streak?.currentStreak || 0}</p>
                <p className="text-[10px] text-slate-500">Streak</p>
              </div>
              <div>
                <p className="text-lg font-bold font-mono text-emerald-400">{enrollments.length}</p>
                <p className="text-[10px] text-slate-500">Courses</p>
              </div>
            </div>

            {xpInfo && (
              <div className="mt-4">
                <div className="flex justify-between mb-1">
                  <span className="text-[10px] text-violet-400 font-semibold">Lv.{xpInfo.level} · {xpInfo.title}</span>
                  <span className="text-[10px] text-slate-500">{xpInfo.toNext} XP to next</span>
                </div>
                <div className="xp-track">
                  <div className="xp-fill" style={{ width: `${xpInfo.pct}%` }} />
                </div>
              </div>
            )}

            <button onClick={() => setEditing(true)}
              className="mt-4 w-full py-2 rounded-xl bg-violet-500 text-white text-sm font-semibold hover:bg-violet-400 transition">
              <div className="flex items-center justify-center gap-2"><Edit3 className="w-4 h-4" /> Edit Profile</div>
            </button>
          </div>

          {/* Streak card */}
          <div className="bg-gradient-to-r from-amber-500 to-red-500 text-white rounded-2xl p-4 flex items-center gap-3">
            <span className="text-white"><Flame size={32} /></span>
            <div>
              <p className="text-lg font-bold font-mono">{streak?.currentStreak || 0}-day streak!</p>
              <p className="text-[11px] opacity-85">Study every day to maintain your streak</p>
            </div>
          </div>
        </div>

        {/* Right column */}
        <div className="md:col-span-2 space-y-4">
          {/* Badges */}
          <div className="glass-card p-5">
            <p className="text-[10px] font-bold tracking-widest uppercase text-slate-500 mb-3">Achievements</p>
            <div className="flex flex-wrap gap-2">
              {badges.map((b) => (
                <div key={b.id} title={b.description}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
                    b.earned
                      ? 'border-opacity-30 bg-opacity-10'
                      : 'border-slate-700 text-slate-600 opacity-40'
                  }`}
                  style={b.earned ? { borderColor: b.color + '55', background: b.color + '14', color: b.color } : {}}>
                  {b.name}
                </div>
              ))}
            </div>
          </div>

          {/* Course summary */}
          <div className="glass-card p-5">
            <p className="text-[10px] font-bold tracking-widest uppercase text-slate-500 mb-3">Course Summary</p>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3 rounded-xl bg-emerald-500/8">
                <p className="text-xl font-bold font-mono text-emerald-400">{completed}</p>
                <p className="text-[11px] text-emerald-400 font-semibold">Completed</p>
              </div>
              <div className="p-3 rounded-xl bg-amber-500/8">
                <p className="text-xl font-bold font-mono text-amber-400">{inProgress}</p>
                <p className="text-[11px] text-amber-400 font-semibold">In Progress</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-500/8">
                <p className="text-xl font-bold font-mono text-slate-400">{enrollments.length - completed - inProgress}</p>
                <p className="text-[11px] text-slate-400 font-semibold">Dropped</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Edit modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="glass-card p-6 w-full max-w-md animate-pop-in">
            <h3 className="text-lg font-bold mb-4">Edit Profile</h3>
            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-400 block mb-1">Full Name</label>
                <input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-sm text-white outline-none focus:border-violet-500" />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-400 block mb-1">College</label>
                <input value={form.college} onChange={(e) => setForm({ ...form, college: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-sm text-white outline-none focus:border-violet-500" />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-400 block mb-1">Year</label>
                <select value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-sm text-white outline-none focus:border-violet-500">
                  <option>1st Year</option><option>2nd Year</option><option>3rd Year</option><option>4th Year</option>
                </select>
              </div>
            </div>
            <div className="flex gap-2 mt-5">
              <button onClick={handleSave} className="flex-1 py-2 rounded-xl bg-violet-500 text-white text-sm font-semibold">Save</button>
              <button onClick={() => setEditing(false)} className="flex-1 py-2 rounded-xl border border-slate-700 text-sm text-slate-300">Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
