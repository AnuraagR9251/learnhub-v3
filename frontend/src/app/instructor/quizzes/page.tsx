'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import type { Quiz } from '@/types';

export default function InstructorQuizzesPage() {
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/quizzes/mine');
      setQuizzes(Array.isArray(data) ? data : []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const stats = useMemo(() => {
    const published = quizzes.filter((q) => q.isPublished).length;
    return { total: quizzes.length, published, drafts: quizzes.length - published };
  }, [quizzes]);

  const setPublish = async (quiz: Quiz, publish: boolean) => {
    setBusyId(quiz.id);
    try {
      await api.post(`/quizzes/${quiz.id}/${publish ? 'publish' : 'unpublish'}`);
      toast.success(publish ? 'Quiz published' : 'Quiz unpublished');
      await load();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Action failed');
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <div className="skeleton h-60" />;

  return (
    <div className="max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <p className="text-[10px] font-bold tracking-widest uppercase text-slate-500 mb-1">Assessments</p>
          <h1 className="text-2xl font-extrabold">Quizzes</h1>
          <p className="text-sm text-slate-400">Create quizzes, add your own questions, set timers, then publish for students.</p>
        </div>
        <Link href="/instructor/quizzes/new" className="px-4 py-2 rounded-xl bg-emerald-500 text-white text-sm font-semibold hover:bg-emerald-400 transition">
          + New Quiz
        </Link>
      </div>

      <div className="grid grid-cols-3 gap-3 mb-6">
        <div className="glass-card p-4">
          <p className="text-xs text-slate-500">Total</p>
          <p className="text-xl font-extrabold">{stats.total}</p>
        </div>
        <div className="glass-card p-4">
          <p className="text-xs text-slate-500">Published</p>
          <p className="text-xl font-extrabold text-emerald-400">{stats.published}</p>
        </div>
        <div className="glass-card p-4">
          <p className="text-xs text-slate-500">Drafts</p>
          <p className="text-xl font-extrabold text-amber-400">{stats.drafts}</p>
        </div>
      </div>

      {quizzes.length === 0 ? (
        <div className="glass-card p-6 text-sm text-slate-400">
          No quizzes yet. Create one and publish it so students can attempt it.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {quizzes.map((q) => (
            <div key={q.id} className="glass-card p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-sm font-bold truncate">{q.title}</h3>
                  <p className="text-[11px] text-slate-500 mt-1">
                    {(q.timeLimitSeconds || 0) / 60} min · {q.maxAttempts} attempts · {q.type} · {q.difficulty}
                  </p>
                </div>
                <span className={`inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full ${q.isPublished ? 'bg-emerald-500/15 text-emerald-400' : 'bg-amber-500/15 text-amber-400'}`}>
                  {q.isPublished ? 'published' : 'draft'}
                </span>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-800 flex flex-wrap items-center gap-2 justify-between">
                <Link
                  href={`/instructor/quizzes/${q.id}/edit`}
                  className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-violet-500/15 text-violet-400 hover:bg-violet-500/25 transition"
                >
                  Add Questions →
                </Link>

                <button
                  disabled={busyId === q.id}
                  onClick={() => setPublish(q, !q.isPublished)}
                  className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition ${
                    q.isPublished
                      ? 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                      : 'bg-emerald-500 text-white hover:bg-emerald-400'
                  } ${busyId === q.id ? 'opacity-60 cursor-not-allowed' : ''}`}
                >
                  {q.isPublished ? 'Unpublish' : 'Publish'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

