'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import Link from 'next/link';
import { User, LayoutDashboard, BookOpen, Film, Edit3, FileText, CheckSquare, Code, PlayCircle } from 'lucide-react';
import type { Course, Enrollment } from '@/types';

export default function CourseDetailPage() {
  const { courseId } = useParams();
  const [course, setCourse] = useState<Course | null>(null);
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [completedLessons, setCompletedLessons] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get(`/courses/${courseId}`).then((r) => setCourse(r.data)),
      api.get('/courses/enrolled').then((r) => {
        const e = r.data.find((e: Enrollment) => e.courseId === courseId);
        setEnrollment(e || null);
      }),
    ]).finally(() => setLoading(false));
  }, [courseId]);

  const handleEnroll = async () => {
    try {
      const { data } = await api.post(`/courses/${courseId}/enroll`);
      setEnrollment(data);
      toast.success('Enrolled!');
    } catch { toast.error('Failed to enroll'); }
  };

  const getProgressLabel = () => {
    if (!enrollment) return '';
    if (enrollment.progressPct === 0) return 'Start Course';
    if (enrollment.progressPct >= 100) return 'Review Course';
    return 'Continue Course';
  };

  if (loading) return <div className="skeleton h-64 w-full" />;
  if (!course) return <p className="text-slate-400">Course not found</p>;

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="glass-card overflow-hidden mb-6">
        <div className="h-2" style={{ background: course.color }} />
        <div className="p-6">
          <span className="text-[10px] font-bold tracking-wider uppercase" style={{ color: course.color }}>{course.subject}</span>
          <h1 className="text-2xl font-extrabold mt-1">{course.title}</h1>
          <p className="text-sm text-slate-400 mt-2">{course.description || 'No description available.'}</p>
          <div className="flex items-center gap-4 mt-4 text-sm text-slate-400">
            <span className="flex items-center gap-1"><User className="w-4 h-4" /> {course.instructor?.fullName}</span>
            <span className="flex items-center gap-1"><BookOpen className="w-4 h-4" /> {course.totalLessons} lessons</span>
            <span className="flex items-center gap-1"><LayoutDashboard className="w-4 h-4" /> {course.modules?.length || 0} modules</span>
          </div>

          {enrollment ? (
            <div className="mt-4">
              <div className="flex justify-between items-center mb-1.5">
                <span className="text-xs text-slate-500">Progress</span>
                <span className="text-sm font-bold font-mono" style={{ color: course.color }}>{Math.round(enrollment.progressPct)}%</span>
              </div>
              <div className="xp-track">
                <div className="xp-fill" style={{ width: `${enrollment.progressPct}%` }} />
              </div>
              <Link href={`/dashboard/courses/${courseId}/learn`}
                className="mt-4 w-full py-3 rounded-xl flex justify-center items-center gap-2 text-sm font-semibold text-white transition hover:scale-[1.02]"
                style={{ background: course.color }}>
                <PlayCircle size={18} /> {getProgressLabel()}
              </Link>
            </div>
          ) : (
            <button onClick={handleEnroll} className="mt-4 px-6 py-2.5 rounded-xl text-sm font-semibold text-white transition" style={{ background: course.color }}>
              Enroll in Course
            </button>
          )}
        </div>
      </div>

      {/* Modules */}
      <div className="space-y-4">
        {course.modules?.map((mod) => (
          <div key={mod.id} className="glass-card p-5">
            <h3 className="text-sm font-bold mb-3 flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-violet-500/15 text-violet-400 flex items-center justify-center text-xs font-mono">{mod.orderIndex + 1}</span>
              {mod.title}
            </h3>
            <div className="space-y-2">
              {mod.lessons?.map((lesson) => {
                const done = completedLessons.has(lesson.id);
                return (
                  <div key={lesson.id} className={`flex items-center gap-3 p-3 rounded-xl border transition ${done ? 'border-emerald-500/30 bg-emerald-500/5' : 'border-slate-800 hover:border-slate-700'}`}>
                    <span className="flex items-center justify-center w-6">
                      {lesson.type === 'video' ? <Film className="w-5 h-5 text-blue-400" /> : 
                       lesson.type === 'quiz' ? <CheckSquare className="w-5 h-5 text-emerald-400" /> :
                       lesson.type === 'coding' ? <Code className="w-5 h-5 text-amber-400" /> : 
                       lesson.type === 'assignment' ? <Edit3 className="w-5 h-5 text-violet-400" /> : 
                       <FileText className="w-5 h-5 text-slate-400" />}
                    </span>
                    <div className="flex-grow">
                      <p className={`text-sm font-medium ${done ? 'text-emerald-400' : ''}`}>{lesson.title}</p>
                      <p className="text-[11px] text-slate-500">{lesson.durationMinutes} min · {lesson.type}</p>
                    </div>
                    {done && <span className="text-emerald-400 text-sm font-bold">✓</span>}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
