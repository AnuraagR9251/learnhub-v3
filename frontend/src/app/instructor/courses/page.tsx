'use client';

import { useEffect, useState } from 'react';
import api from '@/lib/api';
import Link from 'next/link';
import type { Course } from '@/types';

export default function InstructorCoursesPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/courses/instructor')
      .then((r) => setCourses(r.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="skeleton h-60" />;

  return (
    <div className="max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-extrabold">My Courses</h1>
        <Link href="/instructor/courses/new" className="px-4 py-2 rounded-xl bg-emerald-500 text-white text-sm font-semibold hover:bg-emerald-400 transition">
          + Create Course
        </Link>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {courses.map((c) => (
          <div key={c.id} className="glass-card p-5">
            <div className="h-1 rounded-full mb-3" style={{ background: c.color }} />
            <h3 className="text-sm font-bold">{c.title}</h3>
            <p className="text-[11px] text-slate-500 mt-1">{c.subject} · {c.totalLessons} lessons</p>
            <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between">
              <span className={`inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full ${c.status === 'published' ? 'bg-emerald-500/15 text-emerald-400' : 'bg-amber-500/15 text-amber-400'}`}>
                {c.status}
              </span>
              <Link href={`/instructor/courses/${c.id}/manage`}
                className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-violet-500/15 text-violet-400 hover:bg-violet-500/25 transition">
                Manage Content →
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
