'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { BookOpen, Briefcase, Type } from 'lucide-react';

const COLORS = ['#7c3aed', '#f59e0b', '#10b981', '#ec4899', '#06b6d4', '#ef4444', '#8b5cf6'];

export default function CreateCoursePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    subject: 'frontend',
    color: COLORS[0],
    status: 'draft'
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/courses', form);
      toast.success('Course created!');
      // Redirect straight to the Interactive Curriculum Builder!
      router.push(`/instructor/courses/${data.id}/manage`);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to create course');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto py-8">
      <button onClick={() => router.push('/instructor/courses')} className="text-sm font-semibold text-violet-400 hover:text-violet-300 mb-6 flex items-center gap-1">
        ← Back to Courses
      </button>
      
      <div className="glass-card p-8">
        <div className="mb-8 text-center">
          <div className="w-16 h-16 rounded-2xl mx-auto bg-violet-500/10 text-violet-400 flex items-center justify-center mb-4 shadow-lg shadow-violet-500/20">
            <BookOpen size={32} />
          </div>
          <h1 className="text-3xl font-extrabold mb-2">Create New Course</h1>
          <p className="text-slate-400 text-sm">Define the foundation of your new curriculum before adding modules and lessons.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Course Title</label>
            <div className="relative">
              <Type className="absolute left-3 top-3 text-slate-500 w-5 h-5" />
              <input 
                type="text" 
                required 
                value={form.title}
                onChange={e => setForm({...form, title: e.target.value})}
                placeholder="e.g. Advanced TypeScript Patterns"
                className="w-full bg-[#0B0C10] border border-slate-700 rounded-xl py-3 pl-10 pr-4 text-sm text-slate-200 outline-none focus:border-violet-500 transition"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Description</label>
            <textarea 
              required 
              value={form.description}
              onChange={e => setForm({...form, description: e.target.value})}
              placeholder="What will students learn in this course?"
              rows={4}
              className="w-full bg-[#0B0C10] border border-slate-700 rounded-xl p-4 text-sm text-slate-200 outline-none focus:border-violet-500 transition resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Subject</label>
              <div className="relative">
                <Briefcase className="absolute left-3 top-3 text-slate-500 w-5 h-5 pointer-events-none" />
                <select
                  value={form.subject}
                  onChange={e => setForm({...form, subject: e.target.value})}
                  className="w-full bg-[#0B0C10] border border-slate-700 rounded-xl py-3 pl-10 pr-4 text-sm text-slate-200 outline-none focus:border-violet-500 transition appearance-none cursor-pointer"
                >
                  <option value="frontend">Frontend Development</option>
                  <option value="backend">Backend Development</option>
                  <option value="mobile">Mobile Development</option>
                  <option value="data">Data Science</option>
                  <option value="design">UI/UX Design</option>
                  <option value="business">Business</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Status</label>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full bg-[#0B0C10] border border-slate-700 rounded-xl py-3 px-4 text-sm text-slate-200 outline-none focus:border-violet-500 transition appearance-none cursor-pointer">
                <option value="draft">Draft</option>
                <option value="published">Published</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Theme Color</label>
            <div className="flex flex-wrap gap-2 pt-1 border border-transparent">
              {COLORS.map(c => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setForm({...form, color: c})}
                  className={`w-10 h-10 rounded-full transition-transform ${form.color === c ? 'scale-110 ring-2 ring-white ring-offset-2 ring-offset-[#13151A]' : 'hover:scale-110'}`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          <button 
            type="submit" 
            disabled={loading}
            className="w-full py-4 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 text-white font-bold tracking-wide hover:from-violet-500 hover:to-indigo-500 transition shadow-lg shadow-violet-500/25 mt-4 disabled:opacity-50"
          >
            {loading ? 'Processing...' : 'Initialize Curriculum Builder →'}
          </button>
        </form>
      </div>
    </div>
  );
}
