'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import api from '@/lib/api';
import { BookOpen, Users, ClipboardList, Plus, ArrowRight } from 'lucide-react';

export default function InstructorDashboard() {
  const [courses, setCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/courses/instructor')
      .then((r) => setCourses(Array.isArray(r.data) ? r.data : []))
      .catch(() => setCourses([]))
      .finally(() => setLoading(false));
  }, []);

  const totalStudents = courses.reduce((sum, c) => sum + (c.enrollmentCount || 0), 0);

  if (loading) return <div className="skeleton h-64" />;

  return (
    <div className="max-w-4xl mx-auto">
      <p className="text-[10px] font-bold tracking-widest uppercase text-slate-500 mb-1">Instructor</p>
      <h1 className="text-2xl font-extrabold mb-6">Dashboard</h1>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <div className="glass-card p-5">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-violet-500/15 flex items-center justify-center">
              <BookOpen className="w-5 h-5 text-violet-400" />
            </div>
            <span className="text-2xl font-extrabold">{courses.length}</span>
          </div>
          <p className="text-xs text-slate-400">Total Courses</p>
        </div>
        <div className="glass-card p-5">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 flex items-center justify-center">
              <Users className="w-5 h-5 text-emerald-400" />
            </div>
            <span className="text-2xl font-extrabold">{totalStudents}</span>
          </div>
          <p className="text-xs text-slate-400">Enrolled Students</p>
        </div>
        <div className="glass-card p-5">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 flex items-center justify-center">
              <ClipboardList className="w-5 h-5 text-amber-400" />
            </div>
            <span className="text-2xl font-extrabold">{courses.filter(c => c.status === 'published').length}</span>
          </div>
          <p className="text-xs text-slate-400">Published</p>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
        <Link href="/instructor/courses/new"
          className="glass-card p-5 flex items-center gap-4 hover:scale-[1.02] transition-transform group">
          <div className="w-12 h-12 rounded-xl bg-violet-500/15 flex items-center justify-center">
            <Plus className="w-6 h-6 text-violet-400" />
          </div>
          <div>
            <p className="text-sm font-bold group-hover:text-violet-400 transition">Create New Course</p>
            <p className="text-xs text-slate-500">Build curriculum with modules & lessons</p>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-500 ml-auto" />
        </Link>
        <Link href="/instructor/quizzes/new"
          className="glass-card p-5 flex items-center gap-4 hover:scale-[1.02] transition-transform group">
          <div className="w-12 h-12 rounded-xl bg-emerald-500/15 flex items-center justify-center">
            <ClipboardList className="w-6 h-6 text-emerald-400" />
          </div>
          <div>
            <p className="text-sm font-bold group-hover:text-emerald-400 transition">Create New Quiz</p>
            <p className="text-xs text-slate-500">Add questions with timer & auto-grading</p>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-500 ml-auto" />
        </Link>
      </div>

      {/* Recent Courses */}
      {courses.length > 0 && (
        <>
          <p className="text-[10px] font-bold tracking-widest uppercase text-slate-500 mb-3">Recent Courses</p>
          <div className="space-y-2">
            {courses.slice(0, 5).map((c) => (
              <Link key={c.id} href={`/instructor/courses/${c.id}/manage`}
                className="glass-card p-4 flex items-center gap-4 hover:scale-[1.01] transition-transform">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white text-sm font-bold"
                  style={{ backgroundColor: c.color || '#7c3aed' }}>
                  {c.title?.[0]?.toUpperCase() || 'C'}
                </div>
                <div className="flex-grow">
                  <p className="text-sm font-semibold">{c.title}</p>
                  <p className="text-xs text-slate-500">{c.totalLessons || 0} lessons · {c.status}</p>
                </div>
                <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${c.status === 'published' ? 'bg-emerald-500/15 text-emerald-400' : 'bg-slate-700/50 text-slate-400'}`}>
                  {c.status}
                </span>
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
