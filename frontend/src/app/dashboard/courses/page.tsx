'use client';

import { useEffect, useState } from 'react';
import api from '@/lib/api';
import Link from 'next/link';
import toast from 'react-hot-toast';
import type { Course, Enrollment } from '@/types';

export default function CoursesPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/courses').then((r) => setCourses(r.data)),
      api.get('/courses/enrolled').then((r) => setEnrollments(r.data)),
    ]).finally(() => setLoading(false));
  }, []);

  const enrolledIds = new Set(enrollments.map((e) => e.courseId));

  const getEnrollment = (courseId: string) => enrollments.find((e) => e.courseId === courseId);

  const filtered = courses.filter((c) => {
    if (filter === 'all') return true;
    const enrollment = getEnrollment(c.id);
    if (filter === 'enrolled') return !!enrollment;
    if (filter === 'completed') return enrollment?.status === 'completed';
    if (filter === 'not-started') return !enrollment;
    return true;
  });

  const handleEnroll = async (courseId: string) => {
    try {
      const { data } = await api.post(`/courses/${courseId}/enroll`);
      setEnrollments((prev) => [...prev, data]);
      toast.success('Enrolled successfully!');
    } catch {
      toast.error('Failed to enroll');
    }
  };

  if (loading) {
    return <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">{[1, 2, 3, 4, 5, 6].map((i) => <div key={i} className="skeleton h-56" />)}</div>;
  }

  const STATUS_COLORS: Record<string, string> = { completed: '#10b981', active: '#f59e0b', dropped: '#94a3b8' };
  const STATUS_LABELS: Record<string, string> = { completed: 'Completed', active: 'In Progress', dropped: 'Dropped' };

  return (
    <div className="max-w-7xl mx-auto">
      <div className="flex items-start justify-between mb-6 flex-wrap gap-3">
        <div>
          <p className="text-[10px] font-bold tracking-widest uppercase text-slate-500 mb-1">Learning Path</p>
          <h1 className="text-2xl font-extrabold tracking-tight">Courses</h1>
        </div>
        <span className="text-xs font-semibold px-3 py-1.5 rounded-full bg-violet-500/15 text-violet-400">
          {filtered.length} courses
        </span>
      </div>

      {/* Filters */}
      <div className="flex gap-2 mb-6 flex-wrap">
        {['all', 'enrolled', 'completed', 'not-started'].map((f) => (
          <button key={f} onClick={() => setFilter(f)}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition ${
              filter === f ? 'bg-violet-500 text-white' : 'bg-slate-800/50 text-slate-400 hover:bg-slate-700/50'
            }`}>
            {f === 'all' ? 'All' : f === 'enrolled' ? 'In Progress' : f === 'completed' ? 'Completed' : 'Not Started'}
          </button>
        ))}
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((course) => {
          const enrollment = getEnrollment(course.id);
          return (
            <div key={course.id} className="glass-card overflow-hidden group">
              <div className="h-1" style={{ background: course.color }} />
              <div className="p-5">
                <div className="flex justify-between mb-2">
                  <span className="text-[10px] font-bold tracking-wider uppercase" style={{ color: course.color }}>{course.subject}</span>
                  {enrollment && (
                    <span className="text-[11px] font-semibold" style={{ color: STATUS_COLORS[enrollment.status] }}>
                      {STATUS_LABELS[enrollment.status]}
                    </span>
                  )}
                </div>
                <h3 className="text-sm font-bold mb-1 group-hover:text-violet-400 transition">{course.title}</h3>
                <p className="text-[11px] text-slate-500 mb-4">{course.instructor?.fullName || 'Instructor'} · {course.totalLessons} lessons</p>

                {enrollment ? (
                  <>
                    <div className="flex justify-between mb-1.5">
                      <span className="text-[11px] text-slate-500">Progress</span>
                      <span className="text-xs font-bold font-mono" style={{ color: course.color }}>{Math.round(enrollment.progressPct)}%</span>
                    </div>
                    <div className="progress-track">
                      <div className="progress-fill" style={{ width: `${enrollment.progressPct}%`, background: course.color }} />
                    </div>
                    <Link href={`/dashboard/courses/${course.id}`}
                      className="mt-4 block w-full py-2 rounded-lg text-center text-xs font-semibold text-white transition"
                      style={{ background: course.color }}>
                      {enrollment.status === 'completed' ? 'Review' : 'Continue'}
                    </Link>
                  </>
                ) : (
                  <button onClick={() => handleEnroll(course.id)}
                    className="mt-4 w-full py-2 rounded-lg text-xs font-semibold border border-slate-700 text-slate-300 hover:border-violet-500 hover:text-violet-400 transition">
                    Enroll Now
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
