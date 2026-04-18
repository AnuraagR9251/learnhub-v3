'use client';

import { useEffect, useState } from 'react';
import api from '@/lib/api';
import { LayoutDashboard, Users, CheckCircle2, TrendingUp } from 'lucide-react';

export default function InstructorAnalyticsPage() {
  const [courses, setCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/analytics/instructor/courses')
      .then((r) => setCourses(Array.isArray(r.data) ? r.data : []))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="skeleton h-60" />;

  return (
    <div className="max-w-5xl mx-auto">
      <h1 className="text-2xl font-extrabold mb-6">Student Analytics</h1>

      {courses.length === 0 ? (
        <div className="glass-card p-10 text-center">
          <div className="flex justify-center mb-2 text-slate-400"><LayoutDashboard size={32} /></div>
          <p className="text-lg font-bold">No courses yet</p>
          <p className="text-sm text-slate-400">Create a course to see student analytics</p>
        </div>
      ) : (
        <div className="space-y-4">
          {courses.map((course: any) => (
            <div key={course.id} className="glass-card p-5">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-2 h-10 rounded-full" style={{ background: course.color }} />
                <div>
                  <h3 className="text-sm font-bold">{course.title}</h3>
                  <p className="text-xs text-slate-500">{course.subject} · {course.totalLessons} lessons</p>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-3 rounded-xl bg-slate-800/50">
                  <p className="text-lg font-bold font-mono text-violet-400 flex items-center justify-center gap-2">
                    <Users className="w-4 h-4" /> {Number(course.students || 0)}
                  </p>
                  <p className="text-[10px] text-slate-500">Enrolled</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-800/50">
                  <p className="text-lg font-bold font-mono text-emerald-400 flex items-center justify-center gap-2">
                    <TrendingUp className="w-4 h-4" /> {Number(course.avgProgressPct || 0)}%
                  </p>
                  <p className="text-[10px] text-slate-500">Avg Completion</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-800/50">
                  <p className="text-lg font-bold font-mono text-amber-400 flex items-center justify-center gap-2">
                    <CheckCircle2 className="w-4 h-4" /> {Number(course.completed || 0)}
                  </p>
                  <p className="text-[10px] text-slate-500">Completed</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
