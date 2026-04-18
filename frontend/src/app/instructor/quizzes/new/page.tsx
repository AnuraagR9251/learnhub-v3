'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import type { Course, Quiz } from '@/types';

export default function NewQuizPage() {
  const router = useRouter();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState('');
  const [courseId, setCourseId] = useState<string>('');
  const [type, setType] = useState<Quiz['type']>('mcq');
  const [difficulty, setDifficulty] = useState<Quiz['difficulty']>('medium');
  const [timeLimitMinutes, setTimeLimitMinutes] = useState(10);
  const [maxAttempts, setMaxAttempts] = useState(3);
  const [isProctored, setIsProctored] = useState(false);

  useEffect(() => {
    api.get('/courses/instructor')
      .then((r) => setCourses(Array.isArray(r.data) ? r.data : []))
      .finally(() => setLoading(false));
  }, []);

  const canSave = useMemo(() => title.trim().length >= 3 && timeLimitMinutes > 0 && maxAttempts > 0, [title, timeLimitMinutes, maxAttempts]);

  const create = async () => {
    if (!canSave) return;
    setSaving(true);
    try {
      const payload: Partial<Quiz> = {
        title: title.trim(),
        courseId: courseId || undefined,
        type,
        difficulty,
        timeLimitSeconds: Math.max(60, Math.floor(timeLimitMinutes * 60)),
        maxAttempts,
        isProctored,
      };
      const { data } = await api.post('/quizzes', payload);
      toast.success('Quiz created');
      router.push(`/instructor/quizzes/${data.id}/edit`);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to create quiz');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="skeleton h-60" />;

  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-6">
        <p className="text-[10px] font-bold tracking-widest uppercase text-slate-500 mb-1">Instructor</p>
        <h1 className="text-2xl font-extrabold">Create a quiz</h1>
        <p className="text-sm text-slate-400">Set the quiz timer and basic rules. Then add your own questions and publish.</p>
      </div>

      <div className="glass-card p-5 space-y-4">
        <div>
          <label className="text-xs text-slate-400">Title</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., JavaScript Basics - Week 1"
            className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm outline-none focus:border-emerald-500/60" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-slate-400">Course (optional)</label>
            <select value={courseId} onChange={(e) => setCourseId(e.target.value)}
              className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm outline-none focus:border-emerald-500/60">
              <option value="">No course</option>
              {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs text-slate-400">Type</label>
            <select value={type} onChange={(e) => setType(e.target.value as any)}
              className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm outline-none focus:border-emerald-500/60">
              <option value="mcq">MCQ</option>
              <option value="coding">Coding</option>
              <option value="mixed">Mixed</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="text-xs text-slate-400">Difficulty</label>
            <select value={difficulty} onChange={(e) => setDifficulty(e.target.value as any)}
              className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm outline-none focus:border-emerald-500/60">
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
              <option value="adaptive">Adaptive</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-slate-400">Timer (minutes)</label>
            <input type="number" min={1} value={timeLimitMinutes} onChange={(e) => setTimeLimitMinutes(Number(e.target.value))}
              className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm outline-none focus:border-emerald-500/60" />
          </div>
          <div>
            <label className="text-xs text-slate-400">Max attempts</label>
            <input type="number" min={1} value={maxAttempts} onChange={(e) => setMaxAttempts(Number(e.target.value))}
              className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm outline-none focus:border-emerald-500/60" />
          </div>
        </div>

        <label className="flex items-center gap-2 text-sm text-slate-300">
          <input type="checkbox" checked={isProctored} onChange={(e) => setIsProctored(e.target.checked)} />
          Proctored
        </label>

        <div className="pt-2 flex items-center justify-end gap-2">
          <button onClick={() => router.push('/instructor/quizzes')}
            className="px-4 py-2 rounded-xl border border-slate-700 text-slate-200 text-sm font-semibold hover:border-slate-600 transition">
            Cancel
          </button>
          <button disabled={!canSave || saving} onClick={create}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${canSave ? 'bg-emerald-500 text-white hover:bg-emerald-400' : 'bg-slate-800 text-slate-500'} ${saving ? 'opacity-60 cursor-not-allowed' : ''}`}>
            {saving ? 'Creating...' : 'Create quiz →'}
          </button>
        </div>
      </div>
    </div>
  );
}

