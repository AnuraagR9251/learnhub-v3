'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  FileQuestion,
  Trophy,
  ShieldCheck,
  Sparkles,
  LineChart,
  BadgeCheck,
  GraduationCap,
  Timer,
  Layers,
} from 'lucide-react';

export default function Home() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading) {
      if (user?.role === 'admin') router.replace('/admin');
      else if (user?.role === 'instructor') router.replace('/instructor');
      else if (user?.role === 'student') router.replace('/dashboard');
    }
  }, [user, loading, router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-3 border-violet-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-400 text-sm">Loading LearnHub...</p>
        </div>
      </div>
    );
  }

  // If authenticated, redirect effect will handle it.
  if (user) return null;

  return (
    <div className="min-h-screen">
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 opacity-30">
          <div className="absolute -top-24 left-10 w-96 h-96 bg-violet-500 rounded-full blur-[140px]" />
          <div className="absolute top-40 right-10 w-[520px] h-[520px] bg-cyan-500 rounded-full blur-[160px]" />
          <div className="absolute bottom-0 left-1/3 w-[520px] h-[520px] bg-emerald-500 rounded-full blur-[180px]" />
        </div>

        <header className="relative z-10 max-w-6xl mx-auto px-6 py-6 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-violet-500 flex items-center justify-center text-white font-extrabold">L</div>
            <span className="text-lg font-extrabold tracking-tight gradient-text">LearnHub</span>
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="px-4 py-2 rounded-xl border border-slate-700 text-slate-200 text-sm font-semibold hover:border-slate-600 transition"
            >
              Login
            </Link>
            <Link
              href="/register"
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-violet-500 text-white text-sm font-semibold hover:from-violet-500 hover:to-violet-400 transition inline-flex items-center gap-2"
            >
              Get Started <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </header>

        <main className="relative z-10 max-w-6xl mx-auto px-6 pt-10 pb-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
            <div className="animate-fade-up">
              <p className="text-[10px] font-bold tracking-widest uppercase text-slate-400 mb-2">AI-powered learning platform</p>
              <h1 className="text-4xl sm:text-5xl font-extrabold leading-tight">
                Learn faster with <span className="gradient-text">courses</span>, quizzes, and analytics.
              </h1>
              <p className="text-slate-300 mt-4 leading-relaxed">
                LearnHub helps students progress with structured modules, interactive lessons, timed quizzes, and achievements.
                Instructors can build courses and publish quizzes for students to attempt.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  href="/register"
                  className="px-5 py-3 rounded-2xl bg-emerald-500 text-white text-sm font-semibold hover:bg-emerald-400 transition inline-flex items-center gap-2"
                >
                  Get Started <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/login"
                  className="px-5 py-3 rounded-2xl bg-violet-500/15 text-violet-300 border border-violet-500/30 text-sm font-semibold hover:bg-violet-500/25 transition"
                >
                  Login
                </Link>
              </div>

              <div className="mt-10 grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { icon: <BookOpen className="w-4 h-4" />, label: 'Courses' },
                  { icon: <FileQuestion className="w-4 h-4" />, label: 'Quizzes' },
                  { icon: <Trophy className="w-4 h-4" />, label: 'Gamification' },
                  { icon: <ShieldCheck className="w-4 h-4" />, label: 'Proctoring-ready' },
                ].map((f) => (
                  <div key={f.label} className="glass-card p-4">
                    <div className="text-violet-300 mb-2">{f.icon}</div>
                    <p className="text-xs font-semibold text-slate-200">{f.label}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="animate-fade-up">
              <div className="glass-card p-6">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-4">What you get</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    { icon: <Layers className="w-4 h-4" />, title: 'Structured modules', desc: 'Courses → modules → lessons with progress tracking.' },
                    { icon: <Timer className="w-4 h-4" />, title: 'Timed quizzes', desc: 'Publish quizzes with timers and instant results.' },
                    { icon: <LineChart className="w-4 h-4" />, title: 'Analytics', desc: 'Study sessions, performance trends, completion stats.' },
                    { icon: <Trophy className="w-4 h-4" />, title: 'Gamification', desc: 'XP rewards and achievements to keep learners engaged.' },
                  ].map((f) => (
                    <div key={f.title} className="p-4 rounded-2xl border border-slate-800 bg-slate-950/40">
                      <div className="flex items-center gap-2 text-violet-300">
                        {f.icon}
                        <p className="text-sm font-bold text-slate-100">{f.title}</p>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-2 leading-relaxed">{f.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </main>

        {/* Section 1: How it works */}
        <section className="relative z-10 max-w-6xl mx-auto px-6 pb-12">
          <div className="glass-card p-6 sm:p-8">
            <div className="flex items-center gap-2 mb-2 text-violet-300">
              <Sparkles className="w-4 h-4" />
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">How it works</p>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold mb-6">A simple flow for students and instructors</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                { step: '01', title: 'Enroll & learn', desc: 'Students enroll and learn through video, text, quiz, and coding lessons.' },
                { step: '02', title: 'Attempt quizzes', desc: 'Timed quizzes provide immediate scoring and feedback.' },
                { step: '03', title: 'Complete & earn', desc: 'Completion is tracked and certificates are issued on course completion.' },
              ].map((s) => (
                <div key={s.step} className="p-5 rounded-2xl border border-slate-800 bg-slate-950/40">
                  <p className="text-xs font-mono text-slate-500">{s.step}</p>
                  <p className="text-sm font-bold mt-2">{s.title}</p>
                  <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">{s.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Section 2: Role-based dashboards */}
        <section className="relative z-10 max-w-6xl mx-auto px-6 pb-12">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {[
              { icon: <GraduationCap className="w-5 h-5" />, title: 'Student Dashboard', bullets: ['Course progress tracking', 'Quiz attempts & results', 'Certificates and profile'] },
              { icon: <BookOpen className="w-5 h-5" />, title: 'Instructor Dashboard', bullets: ['Create courses and lessons', 'Create/publish quizzes', 'Student analytics per course'] },
              { icon: <ShieldCheck className="w-5 h-5" />, title: 'Admin Dashboard', bullets: ['User management', 'System analytics', 'Proctoring-ready tooling'] },
            ].map((r) => (
              <div key={r.title} className="glass-card p-6">
                <div className="flex items-center gap-2 text-violet-300">
                  {r.icon}
                  <p className="text-sm font-extrabold text-slate-100">{r.title}</p>
                </div>
                <ul className="mt-4 space-y-2 text-sm text-slate-300">
                  {r.bullets.map((b) => (
                    <li key={b} className="flex items-start gap-2">
                      <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-violet-400/80 flex-shrink-0" />
                      <span className="text-[13px] text-slate-300">{b}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* Section 3: Certificates */}
        <section className="relative z-10 max-w-6xl mx-auto px-6 pb-16">
          <div className="glass-card p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 text-violet-300 mb-2">
                <BadgeCheck className="w-5 h-5" />
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Certificates</p>
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold">Earn a certificate when you complete a course</h2>
              <p className="text-slate-300 mt-2 text-sm leading-relaxed max-w-2xl">
                Once a student reaches 100% course completion, a certificate is generated and becomes available in the Certificates section.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Link
                href="/register"
                className="px-5 py-3 rounded-2xl bg-emerald-500 text-white text-sm font-semibold hover:bg-emerald-400 transition inline-flex items-center gap-2"
              >
                Start Learning <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/login"
                className="px-5 py-3 rounded-2xl border border-slate-700 text-slate-200 text-sm font-semibold hover:border-slate-600 transition"
              >
                Login
              </Link>
            </div>
          </div>
        </section>

        <footer className="relative z-10 border-t border-slate-800/60">
          <div className="max-w-6xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-xs text-slate-500">© {new Date().getFullYear()} LearnHub. All rights reserved.</p>
            <div className="flex items-center gap-4 text-xs">
              <Link href="/login" className="text-slate-400 hover:text-slate-200 transition">Login</Link>
              <Link href="/register" className="text-slate-400 hover:text-slate-200 transition">Get Started</Link>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
