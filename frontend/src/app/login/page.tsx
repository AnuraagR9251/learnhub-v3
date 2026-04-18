'use client';

import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import Link from 'next/link';
import toast from 'react-hot-toast';

export default function LoginPage() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email, password);
      toast.success('Welcome back!');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left panel — branding */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-gradient-to-br from-violet-900 via-slate-900 to-slate-950 items-center justify-center p-12">
        <div className="absolute inset-0 opacity-20">
          <div className="absolute top-20 left-20 w-72 h-72 bg-violet-500 rounded-full blur-[120px]" />
          <div className="absolute bottom-20 right-20 w-96 h-96 bg-cyan-500 rounded-full blur-[120px]" />
        </div>
        <div className="relative z-10 max-w-md">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-12 h-12 rounded-xl bg-violet-500 flex items-center justify-center text-white text-xl font-bold">L</div>
            <span className="text-2xl font-extrabold tracking-tight text-white">LearnHub</span>
          </div>
          <h1 className="text-4xl font-extrabold text-white mb-4 leading-tight">
            Your AI-Powered<br />Learning Journey
          </h1>
          <p className="text-slate-300 text-lg leading-relaxed">
            Personalized courses, adaptive quizzes, real-time analytics, and gamification — all in one platform.
          </p>
          <div className="mt-10 grid grid-cols-3 gap-4">
            {[
              { val: '10K+', label: 'Students' },
              { val: '200+', label: 'Courses' },
              { val: '95%', label: 'Satisfaction' },
            ].map((s) => (
              <div key={s.label} className="glass-card p-4 text-center">
                <div className="text-xl font-bold text-white font-mono">{s.val}</div>
                <div className="text-xs text-slate-400 mt-1">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right panel — form */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md animate-fade-up">
          <div className="lg:hidden flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-xl bg-violet-500 flex items-center justify-center text-white font-bold">L</div>
            <span className="text-xl font-extrabold">LearnHub</span>
          </div>

          <h2 className="text-2xl font-extrabold mb-1">Welcome back</h2>
          <p className="text-slate-400 mb-8 text-sm">Sign in to continue your learning journey</p>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-semibold mb-2 text-slate-300">Email</label>
              <input
                id="login-email"
                type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-slate-800/60 border border-slate-700 text-white placeholder-slate-500 focus:border-violet-500 focus:ring-1 focus:ring-violet-500 outline-none transition text-sm"
                placeholder="your@email.com" required
              />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-2 text-slate-300">Password</label>
              <input
                id="login-password"
                type="password" value={password} onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-slate-800/60 border border-slate-700 text-white placeholder-slate-500 focus:border-violet-500 focus:ring-1 focus:ring-violet-500 outline-none transition text-sm"
                placeholder="••••••••" required
              />
            </div>
            <button
              id="login-submit"
              type="submit" disabled={loading}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-violet-600 to-violet-500 text-white font-semibold text-sm hover:from-violet-500 hover:to-violet-400 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-sm text-slate-400">
              Don&apos;t have an account?{' '}
              <Link href="/register" className="text-violet-400 font-semibold hover:text-violet-300">Create one</Link>
            </p>
          </div>

          <div className="mt-8 glass-card p-4">
            <p className="text-xs font-semibold text-slate-400 mb-2">Demo accounts:</p>
            <div className="grid grid-cols-3 gap-2 text-xs">
              {[
                { role: 'Student', email: 'student@learnhub.com' },
                { role: 'Instructor', email: 'instructor@learnhub.com' },
                { role: 'Admin', email: 'admin@learnhub.com' },
              ].map((d) => (
                <button key={d.role} onClick={() => { setEmail(d.email); setPassword('password123'); }}
                  className="py-2 px-3 rounded-lg bg-slate-800/50 hover:bg-slate-700/50 transition text-slate-300 font-medium text-center">
                  {d.role}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
