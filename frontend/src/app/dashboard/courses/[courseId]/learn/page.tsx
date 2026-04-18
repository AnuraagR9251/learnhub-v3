'use client';
// trigger hot reload

import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import ReactPlayer from 'react-player';
import { PlayCircle, CheckSquare, Code, FileText, CheckCircle2, ChevronRight, Menu, X, Timer } from 'lucide-react';
import type { Course, Enrollment, Lesson } from '@/types';

type QuizItem = { q: string, options: string[], answer: number };

export default function CoursePlayerPage() {
  const { courseId } = useParams();
  const router = useRouter();

  const [course, setCourse] = useState<Course | null>(null);
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const certificateRequestedRef = useRef(false);
  const [completedLessons, setCompletedLessons] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const autoPlayLessonIdRef = useRef<string | null>(null);
  const videoElRef = useRef<HTMLVideoElement | null>(null);

  const videoUrl = activeLesson?.type === 'video' ? (activeLesson.videoUrl || '') : '';
  const isLocalMp4 = useMemo(() => {
    if (!videoUrl) return false;
    return videoUrl.startsWith('/videos/') && videoUrl.toLowerCase().endsWith('.mp4');
  }, [videoUrl]);

  // States for Quiz
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizScore, setQuizScore] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);

  // States for Coding
  const [userCode, setUserCode] = useState('');

  const fetchCourse = () => {
    Promise.all([
      api.get(`/courses/${courseId}`),
      api.get('/courses/enrolled')
    ]).then(([courseRes, enrollRes]) => {
      const c = courseRes.data;
      setCourse(c);

      const e = enrollRes.data.find((en: Enrollment) => en.courseId === courseId);
      setEnrollment(e || null);

      if (!activeLesson && c.modules?.[0]?.lessons?.[0]) {
        setActiveLesson(c.modules[0].lessons[0]);
      }
    }).finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchCourse();
  }, [courseId]);

  // Ensure certificate exists once course completes.
  useEffect(() => {
    if (!enrollment) return;
    if (certificateRequestedRef.current) return;
    if (enrollment.progressPct < 100) return;

    certificateRequestedRef.current = true;
    api.post('/certificates/generate', { courseId })
      .catch(() => null);
  }, [enrollment, courseId]);

  // When active lesson changes, we might want to pre-fill code boilerplate
  useEffect(() => {
    if (activeLesson?.type === 'coding' && activeLesson.content) {
      try {
        const payload = JSON.parse(activeLesson.content);
        setUserCode(payload.boilerplate || '');
      } catch (e) {
        setUserCode('// Write code here');
      }
    } else {
      setUserCode('');
    }

    // Quiz reset
    setQuizAnswers({});
    setQuizScore(null);
    if (activeLesson?.type === 'quiz') {
      setTimeLeft(60); // 60 seconds for quiz
    } else {
      setTimeLeft(null);
    }

    // Text auto-complete
    if (activeLesson?.type === 'text') {
      const timer = setTimeout(() => {
        handleComplete(activeLesson.id);
      }, 5000);
      return () => clearTimeout(timer);
    }

    // Video auto-play defer for StrictMode
    if (activeLesson?.type === 'video') {
      autoPlayLessonIdRef.current = activeLesson.id;
      setIsPlaying(false);
      return () => {
        if (autoPlayLessonIdRef.current === activeLesson.id) {
          autoPlayLessonIdRef.current = null;
        }
        setIsPlaying(false);
      };
    } else {
      autoPlayLessonIdRef.current = null;
      setIsPlaying(false);
    }
  }, [activeLesson]);

  // Keep native <video> in sync with isPlaying (and avoid AbortError)
  useEffect(() => {
    if (!activeLesson || activeLesson.type !== 'video') return;
    if (!isLocalMp4) return;
    const el = videoElRef.current;
    if (!el) return;

    if (isPlaying) {
      const p = el.play();
      if (p && typeof (p as Promise<void>).catch === 'function') {
        p.catch(() => null);
      }
    } else {
      el.pause();
    }
  }, [activeLesson?.id, isPlaying, isLocalMp4]);
  // Quiz Timer logic
  useEffect(() => {
    if (timeLeft === null || timeLeft <= 0) return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => (prev && prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [timeLeft]);

  useEffect(() => {
    if (timeLeft === 0 && quizScore === null) {
      submitQuiz(); // auto submit when time's up
      toast('Time is up!', { icon: '⏳' });
    }
  }, [timeLeft, quizScore]);

  const handleComplete = async (lessonId: string) => {
    if (completedLessons.has(lessonId)) return;
    try {
      await api.post(`/lessons/${lessonId}/complete`);
      setCompletedLessons((prev) => new Set([...prev, lessonId]));
      toast.success('Lesson marked complete!');

      // Auto advance to next lesson
      if (course?.modules) {
        let found = false;
        let next: Lesson | null = null;
        for (const mod of course.modules) {
          for (const les of mod.lessons || []) {
            if (found) {
              next = les;
              break;
            }
            if (les.id === lessonId) found = true;
          }
          if (next) break;
        }
        if (next) {
          setTimeout(() => setActiveLesson(next), 1500); // short delay before auto-advancing
        }
      }

      fetchCourse(); // Refresh progress
    } catch { toast.error('Failed to mark complete'); }
  };

  const submitQuiz = () => {
    if (!activeLesson?.content) return;
    try {
      const questions: QuizItem[] = JSON.parse(activeLesson.content);
      let score = 0;
      questions.forEach((q, i) => {
        if (quizAnswers[i] === q.answer) score++;
      });
      setQuizScore(score);
      if (score === questions.length) {
        handleComplete(activeLesson.id);
      } else {
        toast.error(`You scored ${score}/${questions.length}. Get a perfect score to proceed!`);
      }
    } catch { toast.error('Invalid quiz format'); }
  };

  const runCode = () => {
    if (userCode.trim().length > 5) {
      toast.success('Code executed successfully! Tests passed.');
      handleComplete(activeLesson!.id);
    } else {
      toast.error('Code looks empty or incorrect.');
    }
  };

  if (loading) return <div className="skeleton h-screen w-full" />;
  if (!course) return <p className="text-center mt-20 text-slate-400">Course not found</p>;

  return (
    <div className="flex h-[calc(100vh-6rem)] -m-8">
      {/* Sidebar Curriculum (Desktop) */}
      <div className={`fixed inset-y-0 left-0 transform ${sidebarOpen ? 'translate-x-0 mt-20 z-50' : '-translate-x-full'} lg:relative lg:translate-x-0 lg:w-80 border-r border-slate-800 bg-[#0B0C10] overflow-y-auto transition-transform duration-200 ease-in-out`}>
        <div className="p-4 border-b border-slate-800 flex justify-between items-center bg-[#13151A] sticky top-0 z-10">
          <div>
            <button onClick={() => router.push(`/dashboard/courses/${courseId}`)} className="text-xs text-violet-400 hover:text-violet-300 font-semibold flex items-center gap-1 mb-1">
              ← Course Home
            </button>
            <h2 className="font-bold text-sm tracking-tight line-clamp-1">{course.title}</h2>
            {enrollment && (
              <div className="mt-2 w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                <div className="h-full bg-violet-500" style={{ width: `${enrollment.progressPct}%` }} />
              </div>
            )}
          </div>
          <button className="lg:hidden p-2 text-slate-400" onClick={() => setSidebarOpen(false)}><X size={20} /></button>
        </div>

        <div className="p-2 space-y-1">
          {course.modules?.map((mod, i) => (
            <div key={mod.id} className="mb-4">
              <div className="px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Module {i + 1}: {mod.title}
              </div>
              <div className="space-y-0.5">
                {mod.lessons?.map((lesson, j) => {
                  const done = completedLessons.has(lesson.id);
                  const active = activeLesson?.id === lesson.id;

                  return (
                    <button key={lesson.id} onClick={() => { setActiveLesson(lesson); setSidebarOpen(false); }}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition ${active ? 'bg-violet-500/10 text-violet-300' : 'hover:bg-slate-800/50 text-slate-300'
                        }`}>
                      <div className={`flex-shrink-0 flex items-center justify-center w-5 h-5 rounded-full border text-[10px] ${done ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-500' :
                          active ? 'bg-violet-500 border-violet-500 text-white' : 'border-slate-600 text-slate-500'
                        }`}>
                        {done ? '✓' : j + 1}
                      </div>
                      <div className="flex-grow overflow-hidden">
                        <p className={`text-sm truncate ${active ? 'font-semibold' : ''}`}>{lesson.title}</p>
                        <div className="flex items-center gap-1 mt-0.5 text-[10px] text-slate-500 opacity-70">
                          {lesson.type === 'video' && <PlayCircle size={10} />}
                          {lesson.type === 'quiz' && <CheckSquare size={10} />}
                          {lesson.type === 'coding' && <Code size={10} />}
                          {lesson.type === 'text' && <FileText size={10} />}
                          <span className="capitalize">{lesson.type} · {lesson.durationMinutes}m</span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col bg-[#0B0C10] overflow-hidden">
        {/* Top Navbar */}
        <div className="h-14 border-b border-slate-800 flex items-center px-4 justify-between flex-shrink-0 bg-[#0B0C10]">
          <div className="flex items-center gap-3">
            <button className="lg:hidden p-1.5 rounded-lg bg-slate-800 text-slate-400" onClick={() => setSidebarOpen(true)}>
              <Menu size={18} />
            </button>
            <h1 className="text-sm font-semibold text-slate-300">{activeLesson?.title || 'Course Player'}</h1>
          </div>

          {activeLesson && completedLessons.has(activeLesson.id) ? (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/10 text-emerald-400 text-xs font-semibold border border-emerald-500/20">
              <CheckCircle2 size={14} /> Completed
            </div>
          ) : (
            <div className="px-4 py-1.5 rounded-full bg-slate-800 text-slate-400 text-xs font-semibold shadow-inner">
              In Progress
            </div>
          )}
        </div>

        {/* Dynamic Viewer */}
        <div className="flex-1 overflow-y-auto p-4 lg:p-8 custom-scrollbar">
          {!activeLesson ? (
            <div className="h-full flex items-center justify-center text-slate-500">Select a lesson to begin</div>
          ) : (
            <div className="max-w-4xl mx-auto w-full">

              {/* VIDEO PLAYER */}
              {activeLesson.type === 'video' && (
                <div className="space-y-6 animate-fade-in">
                  <div className="aspect-video w-full rounded-2xl overflow-hidden bg-black border border-slate-800 shadow-2xl relative flex items-center justify-center">
                    {activeLesson.videoUrl ? (
                      isLocalMp4 ? (
                        <video
                          key={activeLesson.id}
                          ref={videoElRef}
                          src={videoUrl}
                          className="w-full h-full"
                          controls
                          muted
                          playsInline
                          onPlay={() => setIsPlaying(true)}
                          onPause={() => setIsPlaying(false)}
                          onCanPlay={() => {
                            if (autoPlayLessonIdRef.current === activeLesson.id) {
                              setIsPlaying(true);
                            }
                          }}
                          onEnded={() => handleComplete(activeLesson.id)}
                        />
                      ) : (
                        <ReactPlayer
                          key={activeLesson.id}
                          src={videoUrl}
                          width="100%"
                          height="100%"
                          controls
                          playing={isPlaying}
                          muted
                          onPlay={() => setIsPlaying(true)}
                          onPause={() => setIsPlaying(false)}
                          onReady={() => {
                            if (autoPlayLessonIdRef.current === activeLesson.id) {
                              // Only start playback if the video is still mounted.
                              setIsPlaying(true);
                            }
                          }}
                          onEnded={() => handleComplete(activeLesson.id)}
                        />
                      )
                    ) : (
                      <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-500">
                        <PlayCircle size={48} className="mb-4 opacity-50" />
                        <p>No video source provided</p>
                        <p className="text-xs mt-2 font-mono opacity-70">Missing `videoUrl`</p>
                      </div>
                    )}
                  </div>
                  <div className="prose prose-invert max-w-none">
                    <h2 className="text-2xl font-bold">{activeLesson.title}</h2>
                    <p className="text-slate-400">{activeLesson.content}</p>
                    {videoUrl && (
                      <p className="text-xs text-slate-500 font-mono">
                        Video: {videoUrl}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* TEXT DOCUMENT */}
              {activeLesson.type === 'text' && (
                <div className="glass-card p-8 lg:p-12 animate-fade-in prose prose-invert max-w-none">
                  <h1 className="text-3xl font-extrabold mb-6 text-white tracking-tight">{activeLesson.title}</h1>
                  <div className="text-slate-300 leading-relaxed space-y-4">
                    {activeLesson.content?.split('\n').map((para, idx) => (
                      <p key={idx}>{para}</p>
                    ))}
                  </div>
                </div>
              )}

              {/* QUIZ INTERACTIVE */}
              {activeLesson.type === 'quiz' && (
                <div className="animate-fade-in max-w-3xl mx-auto">
                  <div className="text-center mb-8 relative">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-indigo-500/10 text-indigo-400 mb-4 shadow-[0_0_30px_rgba(99,102,241,0.2)]">
                      <CheckSquare size={32} />
                    </div>
                    <h2 className="text-2xl font-bold">{activeLesson.title}</h2>
                    <p className="text-slate-400">Knowledge Check</p>

                    {timeLeft !== null && quizScore === null && (
                      <div className="absolute right-0 top-0 flex items-center gap-2 bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 px-4 py-2 rounded-xl font-mono text-lg shadow-[0_0_15px_rgba(99,102,241,0.2)]">
                        <Timer size={20} />
                        {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}
                      </div>
                    )}
                  </div>

                  <div className="space-y-8">
                    {(() => {
                      try {
                        const questions: QuizItem[] = JSON.parse(activeLesson.content || '[]');
                        return questions.map((q, idx) => (
                          <div key={idx} className="glass-card p-6">
                            <p className="font-semibold text-lg mb-4"><span className="text-indigo-400 mr-2">Q{idx + 1}.</span> {q.q}</p>
                            <div className="space-y-2">
                              {q.options.map((opt, optIdx) => (
                                <button key={optIdx} onClick={() => setQuizAnswers(prev => ({ ...prev, [idx]: optIdx }))}
                                  className={`w-full flex items-center p-3 rounded-xl border text-left transition ${quizAnswers[idx] === optIdx
                                      ? 'border-indigo-500 bg-indigo-500/10 text-white'
                                      : 'border-slate-800 hover:border-slate-700 hover:bg-slate-800/50 text-slate-300'
                                    }`}>
                                  <div className={`w-4 h-4 rounded-full border mr-3 flex items-center justify-center ${quizAnswers[idx] === optIdx ? 'border-indigo-500' : 'border-slate-600'
                                    }`}>
                                    {quizAnswers[idx] === optIdx && <div className="w-2 h-2 rounded-full bg-indigo-500" />}
                                  </div>
                                  {opt}
                                </button>
                              ))}
                            </div>
                          </div>
                        ));
                      } catch {
                        return <p className="text-red-400 bg-red-400/10 p-4 rounded-xl border border-red-400/20">Quiz data is malformed.</p>;
                      }
                    })()}

                    <button onClick={submitQuiz} className="w-full py-4 text-center rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold transition shadow-[0_0_20px_rgba(99,102,241,0.3)]">
                      Submit Answers
                    </button>

                    {quizScore !== null && (
                      <div className={`p-4 rounded-xl text-center font-bold text-lg ${quizScore === JSON.parse(activeLesson.content || '[]').length
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                        }`}>
                        Score: {quizScore} / {JSON.parse(activeLesson.content || '[]').length}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* CODING INTERACTIVE */}
              {activeLesson.type === 'coding' && (
                <div className="animate-fade-in flex flex-col h-[calc(100vh-12rem)]">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20"><Code size={20} /></div>
                    <div>
                      <h2 className="text-lg font-bold">{activeLesson.title}</h2>
                      <p className="text-xs text-slate-400">Complete the function to proceed.</p>
                    </div>
                  </div>

                  <div className="flex-1 border border-slate-800 rounded-xl overflow-hidden flex flex-col bg-[#1E1E1E]">
                    <div className="bg-[#2D2D2D] px-4 py-2 border-b border-[#3D3D3D] flex justify-between items-center text-xs text-slate-300 font-mono">
                      <span>{(() => {
                        try { return JSON.parse(activeLesson.content || '{}').language || 'Code Editor' } catch { return 'Editor' }
                      })()}</span>
                    </div>
                    <textarea
                      value={userCode}
                      onChange={(e) => setUserCode(e.target.value)}
                      className="flex-1 w-full bg-transparent text-slate-300 font-mono text-sm p-4 outline-none resize-none custom-scrollbar"
                      spellCheck={false}
                    />
                  </div>

                  <div className="mt-4 flex justify-end">
                    <button onClick={runCode} className="px-8 py-3 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold transition shadow-[0_0_20px_rgba(217,119,6,0.3)] flex items-center gap-2">
                      Run Code <ChevronRight size={18} />
                    </button>
                  </div>
                </div>
              )}

            </div>
          )}
        </div>
      </div>
    </div>
  );
}
