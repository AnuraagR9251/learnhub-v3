'use client';

import { useEffect, useState } from 'react';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { Terminal, Lightbulb, ShieldAlert, Award, ThumbsUp, BookOpen } from 'lucide-react';
import type { Quiz, Question, Attempt } from '@/types';

type QuizState = 'topics' | 'loading' | 'active' | 'results';

const DIFF_PTS: Record<string, number> = { easy: 10, medium: 15, hard: 20 };
const KEYS = ['A', 'B', 'C', 'D'];

export default function QuizPage() {
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [state, setState] = useState<QuizState>('topics');
  const [activeQuiz, setActiveQuiz] = useState<Quiz | null>(null);
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [currentQ, setCurrentQ] = useState(0);
  const [answered, setAnswered] = useState(false);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [correctOpt, setCorrectOpt] = useState<number | null>(null);
  const [explanation, setExplanation] = useState('');
  const [score, setScore] = useState(0);
  const [pts, setPts] = useState(0);
  const [timer, setTimer] = useState(0);
  const [initialTimer, setInitialTimer] = useState(0);
  const [timerActive, setTimerActive] = useState(false);
  const [questionStartedAt, setQuestionStartedAt] = useState<number>(Date.now());
  const [results, setResults] = useState<any>(null);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/quizzes').then((r) => setQuizzes(r.data)),
      api.get('/attempts/history').catch(() => ({ data: [] })).then((r) => setAttempts(Array.isArray(r.data) ? r.data : [])),
    ]).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!timerActive || answered) return;
    if (timer <= 0) { handleTimeUp(); return; }
    const t = setTimeout(() => setTimer((v) => v - 1), 1000);
    return () => clearTimeout(t);
  }, [timer, timerActive, answered]);

  const startQuiz = async (quiz: Quiz) => {
    setState('loading');
    try {
      const { data: fullQuiz } = await api.get(`/quizzes/${quiz.id}`);
      const { data: att } = await api.post(`/quizzes/${quiz.id}/start`);
      setActiveQuiz(fullQuiz);
      setAttempt(att);
      setCurrentQ(0);
      setScore(0);
      setPts(0);
      setAnswered(false);
      setSelectedOpt(null);
      setCorrectOpt(null);
      const totalSeconds = Math.max(30, Number(fullQuiz.timeLimitSeconds || 0));
      setInitialTimer(totalSeconds);
      setTimer(totalSeconds);
      setTimerActive(true);
      setQuestionStartedAt(Date.now());
      setState('active');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to start quiz');
      setState('topics');
    }
  };

  const handleAnswer = async (idx: number) => {
    if (answered || !activeQuiz || !attempt) return;
    setAnswered(true);
    setSelectedOpt(idx);

    const question = activeQuiz.questions![currentQ];
    try {
      const { data } = await api.post(`/attempts/${attempt.id}/answer`, {
        questionId: question.id,
        selectedOption: idx,
        timeSpent: Math.max(1, Math.round((Date.now() - questionStartedAt) / 1000)),
      });
      setCorrectOpt(data.correctOption);
      setExplanation(data.explanation || '');
      if (data.isCorrect) {
        setScore((s) => s + 1);
        setPts((p) => p + (DIFF_PTS[question.difficulty] || 10));
      }
    } catch { setCorrectOpt(question.correctOptionIndex ?? 0); }
  };

  const handleTimeUp = async () => {
    if (!activeQuiz || !attempt) return;
    if (answered) return;
    setAnswered(true);

    try {
      const { data } = await api.post(`/attempts/${attempt.id}/submit`);
      setResults(data);
      setState('results');
    } catch {
      setState('results');
    }
  };

  const nextQuestion = async () => {
    if (!activeQuiz) return;
    if (currentQ + 1 >= (activeQuiz.questions?.length || 0)) {
      // Submit attempt
      try {
        const { data } = await api.post(`/attempts/${attempt!.id}/submit`);
        setResults(data);
        setState('results');
      } catch { setState('results'); }
    } else {
      setCurrentQ((c) => c + 1);
      setAnswered(false);
      setSelectedOpt(null);
      setCorrectOpt(null);
      setExplanation('');
      setQuestionStartedAt(Date.now());
    }
  };

  if (loading) return <div className="skeleton h-64" />;

  // ── TOPICS SCREEN ──────────────────────────────────
  if (state === 'topics') {
    return (
      <div className="max-w-3xl mx-auto">
        <p className="text-[10px] font-bold tracking-widest uppercase text-slate-500 mb-1">Quiz</p>
        <h1 className="text-2xl font-extrabold mb-1">Choose a quiz</h1>
        <p className="text-sm text-slate-400 mb-6">Test your knowledge. Adaptive difficulty and auto-evaluation.</p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
          {quizzes.map((q) => (
            <button key={q.id} onClick={() => startQuiz(q)}
              className="glass-card p-5 text-left hover:scale-[1.02] transition-transform group">
              <div className="flex items-center gap-3 mb-3">
                <span className="text-2xl flex items-center justify-center">{q.type === 'mcq' ? <Lightbulb className="w-6 h-6 text-violet-400" /> : <Terminal className="w-6 h-6 text-violet-400" />}</span>
                <span className={`text-[10px] font-bold tracking-wider uppercase px-2 py-0.5 rounded-full diff-${q.difficulty}`}>
                  {q.difficulty}
                </span>
              </div>
              <h3 className="text-sm font-bold group-hover:text-violet-400 transition">{q.title}</h3>
              <p className="text-[11px] text-slate-500 mt-1">
                {q.timeLimitSeconds / 60} min · {q.maxAttempts} attempts · {q.isProctored ? <span className="inline-flex items-center gap-1"><ShieldAlert className="w-3 h-3 text-emerald-400" /> Proctored</span> : 'Open'}
              </p>
            </button>
          ))}
        </div>

        {attempts.length > 0 && (
          <>
            <p className="text-[10px] font-bold tracking-widest uppercase text-slate-500 mb-2">Recent Attempts</p>
            <div className="space-y-2">
              {attempts.slice(0, 5).map((a) => (
                <div key={a.id} className="flex items-center justify-between p-3 rounded-xl border border-slate-800 text-sm">
                  <span className="font-medium">{a.quiz?.title || 'Quiz'}</span>
                  <span className={`font-mono font-bold ${a.percentage >= 70 ? 'text-emerald-400' : a.percentage >= 40 ? 'text-amber-400' : 'text-red-400'}`}>
                    {a.percentage}%
                  </span>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    );
  }

  // ── LOADING SCREEN ─────────────────────────────────
  if (state === 'loading') {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <div className="w-10 h-10 border-3 border-violet-500 border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-slate-400 text-sm">Starting quiz...</p>
      </div>
    );
  }

  // ── ACTIVE QUIZ ────────────────────────────────────
  if (state === 'active' && activeQuiz) {
    const questions = activeQuiz.questions || [];
    const question = questions[currentQ];
    if (!question) return null;
    const total = questions.length;

    return (
      <div className="max-w-2xl mx-auto">
        {/* Top bar */}
        <div className="flex items-center gap-4 mb-5">
          <button onClick={() => { if (confirm('Exit quiz?')) setState('topics'); }}
            className="w-8 h-8 rounded-lg border border-slate-700 flex items-center justify-center text-slate-400 hover:text-white hover:border-slate-600 transition text-sm">✕</button>
          <div className="flex-grow">
            <div className="flex justify-between mb-1">
              <span className="text-[10px] font-bold tracking-wider uppercase text-slate-500">Q{currentQ + 1}/{total}</span>
              <div className="flex items-center gap-2">
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full diff-${question.difficulty}`}>{question.difficulty}</span>
                <span className="text-xs font-bold font-mono text-amber-400">{pts} pts</span>
              </div>
            </div>
            <div className="progress-track">
              <div className="progress-fill bg-violet-500" style={{ width: `${(currentQ / total) * 100}%` }} />
            </div>
          </div>
          {/* Timer ring */}
          <div className="relative w-12 h-12 flex-shrink-0">
            <svg className="w-12 h-12 -rotate-90" viewBox="0 0 50 50">
              <circle cx="25" cy="25" r="21" fill="none" stroke="rgba(148,163,184,0.1)" strokeWidth="4" />
              <circle cx="25" cy="25" r="21" fill="none" stroke={timer <= 10 ? '#ef4444' : '#10b981'} strokeWidth="4"
                strokeDasharray="132" strokeDashoffset={initialTimer ? 132 * (1 - timer / initialTimer) : 0} strokeLinecap="round" className="transition-all duration-1000 linear" />
            </svg>
            <span className={`absolute inset-0 flex items-center justify-center font-mono text-sm font-bold ${timer <= 10 ? 'text-red-400' : 'text-emerald-400'}`}>
              {timer}
            </span>
          </div>
        </div>

        {/* Question */}
        <div className="glass-card p-5 mb-4">
          <p className="text-base font-semibold leading-relaxed">{question.questionText}</p>
        </div>

        {/* Options */}
        <div className="space-y-2.5 mb-4">
          {question.options?.map((opt, i) => {
            let cls = 'quiz-option';
            if (answered) {
              if (i === correctOpt) cls += ' correct';
              else if (i === selectedOpt && selectedOpt !== correctOpt) cls += ' wrong';
            }
            return (
              <button key={i} className={cls} disabled={answered} onClick={() => handleAnswer(i)}>
                <span className="w-7 h-7 rounded-lg bg-slate-800 flex items-center justify-center text-xs font-bold font-mono flex-shrink-0">{KEYS[i]}</span>
                <span className="text-sm">{opt}</span>
              </button>
            );
          })}
        </div>

        {/* Explanation */}
        {answered && (
          <div className={`p-4 rounded-xl border-l-3 mb-4 animate-slide-in text-sm ${selectedOpt === correctOpt ? 'bg-emerald-500/5 border-emerald-500' : 'bg-red-500/5 border-red-500'}`}>
            <span className={`font-bold ${selectedOpt === correctOpt ? 'text-emerald-400' : 'text-red-400'}`}>
              {selectedOpt === correctOpt ? '✓ Correct!' : '✗ Incorrect'}
            </span>
            {explanation && <p className="mt-1 text-slate-400">{explanation}</p>}
            {selectedOpt !== correctOpt && (
              <p className="mt-1 text-slate-400">
                The correct answer is <strong className="text-emerald-400">{question.options?.[correctOpt!]}</strong>
              </p>
            )}
          </div>
        )}

        {/* Next button */}
        {answered && (
          <button onClick={nextQuestion}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-violet-600 to-violet-500 text-white font-semibold text-sm hover:from-violet-500 hover:to-violet-400 transition">
            {currentQ + 1 >= total ? 'See Results →' : 'Next →'}
          </button>
        )}
      </div>
    );
  }

  // ── RESULTS ────────────────────────────────────────
  if (state === 'results') {
    const total = activeQuiz?.questions?.length || 0;
    const pct = results?.percentage || (total > 0 ? Math.round((score / total) * 100) : 0);
    const ringColor = pct >= 70 ? '#10b981' : pct >= 40 ? '#f59e0b' : '#ef4444';

    return (
      <div className="max-w-2xl mx-auto text-center">
        {/* Score ring */}
        <div className="animate-pop-in mb-4">
          <div className="w-28 h-28 rounded-full border-[6px] mx-auto flex flex-col items-center justify-center" style={{ borderColor: ringColor, color: ringColor }}>
            <span className="text-3xl font-extrabold font-mono">{score}</span>
            <span className="text-xs text-slate-400">out of {total}</span>
          </div>
        </div>

        <h2 className="text-2xl font-extrabold mb-1 flex items-center justify-center gap-2">
          {pct >= 80 ? <><Award className="w-6 h-6 text-amber-400" /> Excellent!</> : pct >= 60 ? <><ThumbsUp className="w-6 h-6 text-emerald-400" /> Good job!</> : <><BookOpen className="w-6 h-6 text-violet-400" /> Keep practising!</>}
        </h2>
        <p className="text-sm text-slate-400 mb-6">{pct}% on {activeQuiz?.title}</p>

        <div className="grid grid-cols-3 gap-3 mb-6">
          <div className="glass-card p-4 text-center">
            <p className="text-xl font-bold font-mono text-emerald-400">{score}</p>
            <p className="text-xs text-slate-500">Correct</p>
          </div>
          <div className="glass-card p-4 text-center">
            <p className="text-xl font-bold font-mono text-red-400">{total - score}</p>
            <p className="text-xs text-slate-500">Wrong</p>
          </div>
          <div className="glass-card p-4 text-center">
            <p className="text-xl font-bold font-mono text-amber-400">+{pts}</p>
            <p className="text-xs text-slate-500">XP Earned</p>
          </div>
        </div>

        {/* Review answers */}
        {results?.answers && (
          <div className="glass-card p-5 text-left mb-6">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">Review Answers</p>
            <div className="space-y-2">
              {results.answers.map((a: any, i: number) => (
                <div key={i} className="p-3 rounded-xl border border-slate-800 text-sm">
                  <div className="flex items-start gap-2">
                    <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] text-white flex-shrink-0 ${a.isCorrect ? 'bg-emerald-500' : 'bg-red-500'}`}>
                      {a.isCorrect ? '✓' : '✗'}
                    </span>
                    <div>
                      <p className="font-medium">{activeQuiz?.questions?.[i]?.questionText}</p>
                      {a.explanation && <p className="text-xs text-slate-500 mt-1 italic">{a.explanation}</p>}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex gap-3 justify-center">
          <button onClick={() => activeQuiz && startQuiz(activeQuiz)}
            className="px-6 py-2.5 rounded-xl bg-violet-500 text-white font-semibold text-sm">Retry</button>
          <button onClick={() => setState('topics')}
            className="px-6 py-2.5 rounded-xl border border-slate-700 text-slate-300 font-semibold text-sm">New Quiz</button>
        </div>
      </div>
    );
  }

  return null;
}
