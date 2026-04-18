'use client';

import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import Link from 'next/link';
import toast from 'react-hot-toast';

export default function RegisterPage() {
  const { register } = useAuth();
  const [form, setForm] = useState({ fullName: '', email: '', password: '', college: '', role: 'student' });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await register({ ...form, role: form.role as any });
      toast.success('Account created!');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm({ ...form, [k]: e.target.value });

  return (
    <div className="min-h-screen flex">
      {/* Left branding */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-gradient-to-br from-violet-900 via-slate-900 to-slate-950 items-center justify-center p-12">
        <div className="absolute inset-0 opacity-20">
          <div className="absolute top-20 left-20 w-72 h-72 bg-violet-500 rounded-full blur-[120px]" />
          <div className="absolute bottom-20 right-20 w-96 h-96 bg-emerald-500 rounded-full blur-[120px]" />
        </div>
        <div className="relative z-10 max-w-md">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-12 h-12 rounded-xl bg-violet-500 flex items-center justify-center text-white text-xl font-bold">L</div>
            <span className="text-2xl font-extrabold tracking-tight text-white">LearnHub</span>
          </div>
          <h1 className="text-4xl font-extrabold text-white mb-4 leading-tight">
            Start Learning<br />Today
          </h1>
          <p className="text-slate-300 text-lg leading-relaxed">
            Join thousands of students mastering new skills with AI-powered recommendations and adaptive learning paths.
          </p>
        </div>
      </div>

      {/* Right — form */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md animate-fade-up">
          <h2 className="text-2xl font-extrabold mb-1">Create account</h2>
          <p className="text-slate-400 mb-8 text-sm">Join LearnHub and start your journey</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold mb-1.5 text-slate-300">Full Name</label>
              <input id="register-name" type="text" value={form.fullName} onChange={set('fullName')}
                className="w-full px-4 py-3 rounded-xl bg-slate-800/60 border border-slate-700 text-white placeholder-slate-500 focus:border-violet-500 focus:ring-1 focus:ring-violet-500 outline-none transition text-sm"
                placeholder="Rahul Verma" required />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1.5 text-slate-300">Email</label>
              <input id="register-email" type="email" value={form.email} onChange={set('email')}
                className="w-full px-4 py-3 rounded-xl bg-slate-800/60 border border-slate-700 text-white placeholder-slate-500 focus:border-violet-500 focus:ring-1 focus:ring-violet-500 outline-none transition text-sm"
                placeholder="your@email.com" required />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1.5 text-slate-300">Password</label>
              <input id="register-password" type="password" value={form.password} onChange={set('password')}
                className="w-full px-4 py-3 rounded-xl bg-slate-800/60 border border-slate-700 text-white placeholder-slate-500 focus:border-violet-500 focus:ring-1 focus:ring-violet-500 outline-none transition text-sm"
                placeholder="Min 6 characters" required minLength={6} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-semibold mb-1.5 text-slate-300">College</label>
                <input type="text" value={form.college} onChange={set('college')}
                  className="w-full px-4 py-3 rounded-xl bg-slate-800/60 border border-slate-700 text-white placeholder-slate-500 focus:border-violet-500 focus:ring-1 focus:ring-violet-500 outline-none transition text-sm"
                  placeholder="BITS Pilani" />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1.5 text-slate-300">I am a</label>
                <select value={form.role} onChange={set('role')}
                  className="w-full px-4 py-3 rounded-xl bg-slate-800/60 border border-slate-700 text-white focus:border-violet-500 focus:ring-1 focus:ring-violet-500 outline-none transition text-sm">
                  <option value="student">Student</option>
                  <option value="instructor">Instructor</option>
                </select>
              </div>
            </div>
            <button type="submit" disabled={loading}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-violet-600 to-violet-500 text-white font-semibold text-sm hover:from-violet-500 hover:to-violet-400 transition disabled:opacity-50">
              {loading ? 'Creating account...' : 'Create Account'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-400">
            Already have an account?{' '}
            <Link href="/login" className="text-violet-400 font-semibold hover:text-violet-300">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
