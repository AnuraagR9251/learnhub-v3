'use client';

import { useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import type { Question, Quiz } from '@/types';

type DraftQuestion = Omit<Question, 'quizId' | 'id'> & {
  optionsText?: string;
  id?: string;
};

const emptyQ = (): DraftQuestion => ({
  questionText: '',
  type: 'mcq',
  options: ['', '', '', ''],
  correctOptionIndex: 0,
  explanation: '',
  difficulty: 'medium',
  points: 10,
});

export default function EditQuizPage() {
  const router = useRouter();
  const params = useParams<{ quizId: string }>();
  const quizId = params.quizId;

  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [questions, setQuestions] = useState<DraftQuestion[]>([emptyQ()]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);

  useEffect(() => {
    api.get(`/quizzes/${quizId}`)
      .then((r) => {
        setQuiz(r.data);
        const existing: DraftQuestion[] = (r.data?.questions || []).map((q: Question) => ({
          id: q.id,
          questionText: q.questionText,
          type: q.type,
          options: q.options?.length ? q.options : ['', '', '', ''],
          correctOptionIndex: q.correctOptionIndex ?? 0,
          explanation: q.explanation || '',
          difficulty: q.difficulty,
          points: q.points,
        }));
        setQuestions(existing.length ? existing : [emptyQ()]);
      })
      .catch(() => toast.error('Failed to load quiz'))
      .finally(() => setLoading(false));
  }, [quizId]);

  const normalizedQuestions = useMemo(() => {
    return questions
      .map((q) => {
        const validOpts = (q.options || []).map(s => s.trim()).filter(Boolean);
        return {
          id: q.id,
          questionText: q.questionText.trim(),
          type: q.type,
          options: q.type === 'mcq' ? validOpts : undefined,
          correctOptionIndex: q.type === 'mcq' ? Math.max(0, Math.min(q.correctOptionIndex ?? 0, Math.max(0, validOpts.length - 1))) : undefined,
          explanation: q.explanation?.trim() || undefined,
          difficulty: q.difficulty,
          points: Number.isFinite(q.points) ? Math.max(1, Math.floor(q.points)) : 10,
        };
      })
      .filter((q) => q.questionText.length > 0);
  }, [questions]);

  const canSave = normalizedQuestions.length > 0;

  const saveQuestions = async () => {
    if (!canSave) return;
    setSaving(true);
    try {
      await api.post(`/quizzes/${quizId}/questions`, normalizedQuestions);
      toast.success('Questions saved');
      const { data } = await api.get(`/quizzes/${quizId}`);
      setQuiz(data);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to save questions');
    } finally {
      setSaving(false);
    }
  };

  const publish = async () => {
    setPublishing(true);
    try {
      await saveQuestions();
      await api.post(`/quizzes/${quizId}/publish`);
      toast.success('Quiz published');
      router.push('/instructor');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to publish');
    } finally {
      setPublishing(false);
    }
  };

  if (loading) return <div className="skeleton h-60" />;
  if (!quiz) return null;

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-start justify-between gap-3 mb-6">
        <div>
          <p className="text-[10px] font-bold tracking-widest uppercase text-slate-500 mb-1">Quiz Builder</p>
          <h1 className="text-2xl font-extrabold">{quiz.title}</h1>
          <p className="text-sm text-slate-400">
            Timer: {Math.round((quiz.timeLimitSeconds || 0) / 60)} min · Max attempts: {quiz.maxAttempts} · {quiz.type} · {quiz.difficulty}
          </p>
        </div>
        <button onClick={() => router.push('/instructor')}
          className="px-4 py-2 rounded-xl border border-slate-700 text-slate-200 text-sm font-semibold hover:border-slate-600 transition">
          Back
        </button>
      </div>

      <div className="space-y-4">
        {questions.map((q, idx) => (
          <div key={idx} className="glass-card p-5">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Question {idx + 1}</p>
              <button
                onClick={() => setQuestions((qs) => qs.length <= 1 ? qs : qs.filter((_, i) => i !== idx))}
                className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-red-500/10 text-red-300 hover:bg-red-500/15 transition"
              >
                Remove
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-xs text-slate-400">Question text</label>
                <textarea
                  value={q.questionText}
                  onChange={(e) => setQuestions((qs) => qs.map((it, i) => i === idx ? { ...it, questionText: e.target.value } : it))}
                  rows={2}
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm outline-none focus:border-emerald-500/60"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs text-slate-400">Type</label>
                  <select
                    value={q.type}
                    onChange={(e) => setQuestions((qs) => qs.map((it, i) => i === idx ? { ...it, type: e.target.value as any } : it))}
                    className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm outline-none focus:border-emerald-500/60"
                  >
                    <option value="mcq">MCQ</option>
                    <option value="coding">Coding</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs text-slate-400">Difficulty</label>
                  <select
                    value={q.difficulty}
                    onChange={(e) => setQuestions((qs) => qs.map((it, i) => i === idx ? { ...it, difficulty: e.target.value as any } : it))}
                    className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm outline-none focus:border-emerald-500/60"
                  >
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs text-slate-400">Points</label>
                  <input
                    type="number"
                    min={1}
                    value={q.points}
                    onChange={(e) => setQuestions((qs) => qs.map((it, i) => i === idx ? { ...it, points: Number(e.target.value) } : it))}
                    className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm outline-none focus:border-emerald-500/60"
                  />
                </div>
              </div>

              {q.type === 'mcq' && (
                <div className="bg-slate-900/50 p-4 rounded-xl border border-slate-800 space-y-3">
                  <label className="text-xs font-semibold text-slate-300">Options & Correct Answer</label>
                  {(q.options || ['', '', '', '']).map((opt, optIdx) => (
                    <div key={optIdx} className="flex items-center gap-3">
                      <input
                        type="radio"
                        name={`q${idx}-answer`}
                        checked={q.correctOptionIndex === optIdx}
                        onChange={() => setQuestions((qs) => qs.map((it, i) => i === idx ? { ...it, correctOptionIndex: optIdx } : it))}
                        className="w-4 h-4 accent-emerald-500 cursor-pointer"
                        title="Mark as correct answer"
                      />
                      <input
                        type="text"
                        value={opt}
                        onChange={(e) => setQuestions((qs) => qs.map((it, i) => {
                          if (i !== idx) return it;
                          const newOpts = [...(it.options || ['', '', '', ''])];
                          newOpts[optIdx] = e.target.value;
                          return { ...it, options: newOpts };
                        }))}
                        placeholder={`Option ${optIdx + 1}`}
                        className={`flex-1 px-3 py-1.5 rounded-lg border text-sm outline-none transition ${q.correctOptionIndex === optIdx ? 'bg-emerald-500/10 border-emerald-500/50 text-emerald-100' : 'bg-slate-950 border-slate-700 text-slate-300 focus:border-emerald-500/40'}`}
                      />
                      <button
                        onClick={() => setQuestions(qs => qs.map((it, i) => {
                          if (i !== idx) return it;
                          const newOpts = [...(it.options || [])];
                          newOpts.splice(optIdx, 1);
                          let newAns = it.correctOptionIndex ?? 0;
                          if (newAns === optIdx) newAns = 0;
                          else if (newAns > optIdx) newAns--;
                          return { ...it, options: newOpts, correctOptionIndex: newAns };
                        }))}
                        className="text-slate-500 hover:text-red-400 text-xs font-bold"
                        title="Remove option"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                  <button
                    onClick={() => setQuestions((qs) => qs.map((it, i) => {
                      if (i !== idx) return it;
                      return { ...it, options: [...(it.options || []), ''] };
                    }))}
                    className="text-xs font-bold text-emerald-500 hover:text-emerald-400"
                  >
                    + Add Option
                  </button>
                </div>
              )}

              <div>
                <label className="text-xs text-slate-400">Explanation (optional)</label>
                <textarea
                  value={q.explanation || ''}
                  onChange={(e) => setQuestions((qs) => qs.map((it, i) => i === idx ? { ...it, explanation: e.target.value } : it))}
                  rows={2}
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm outline-none focus:border-emerald-500/60"
                />
              </div>
            </div>
          </div>
        ))}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            onClick={() => setQuestions((qs) => [...qs, emptyQ()])}
            className="px-4 py-2 rounded-xl border border-slate-700 text-slate-200 text-sm font-semibold hover:border-slate-600 transition"
          >
            + Add question
          </button>

          <div className="flex items-center gap-2">
            <button
              disabled={!canSave || saving}
              onClick={saveQuestions}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${canSave ? 'bg-violet-500 text-white hover:bg-violet-400' : 'bg-slate-800 text-slate-500'} ${saving ? 'opacity-60 cursor-not-allowed' : ''}`}
            >
              {saving ? 'Saving...' : 'Save questions'}
            </button>
            <button
              disabled={!canSave || publishing}
              onClick={publish}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${canSave ? 'bg-emerald-500 text-white hover:bg-emerald-400' : 'bg-slate-800 text-slate-500'} ${publishing ? 'opacity-60 cursor-not-allowed' : ''}`}
            >
              {publishing ? 'Publishing...' : 'Publish quiz'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

