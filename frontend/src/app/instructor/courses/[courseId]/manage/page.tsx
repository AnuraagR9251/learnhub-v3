'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { 
  Plus, Video, CheckSquare, Code, FileText, 
  Settings, AlignLeft, X, Edit, Trash2
} from 'lucide-react';
import type { Course, Lesson } from '@/types';

type QuizItem = { q: string, options: string[], answer: number };
type CourseStatus = 'draft' | 'published' | 'archived';

function getApiErrorMessage(err: unknown, fallback: string) {
  const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
  return msg || fallback;
}

export default function CurriculumBuilderPage() {
  const { courseId } = useParams();
  const router = useRouter();
  
  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [courseForm, setCourseForm] = useState<{ title: string; subject: string; color: string; status: CourseStatus }>({
    title: '',
    subject: '',
    color: '#7c3aed',
    status: 'draft',
  });
  
  // State for Add Module
  const [newModuleName, setNewModuleName] = useState('');
  const [isAddingModule, setIsAddingModule] = useState(false);

  // State for Add/Edit Lesson
  const [activeModuleId, setActiveModuleId] = useState<string | null>(null);
  const [editingLessonId, setEditingLessonId] = useState<string | null>(null);
  const [lessonFormType, setLessonFormType] = useState<'video' | 'quiz' | 'coding' | 'text'>('video');
  const [lessonForm, setLessonForm] = useState({ title: '', content: '', videoUrl: '', durationMinutes: 10 });
  const [uploadingVideo, setUploadingVideo] = useState(false);
  
  // Quiz Builder specific state
  const [quizQuestions, setQuizQuestions] = useState<QuizItem[]>([
    { q: '', options: ['', '', '', ''], answer: 0 }
  ]);

  // Coding Builder specific state
  const [codingLang, setCodingLang] = useState('javascript');
  const [codingBoilerplate, setCodingBoilerplate] = useState('// Write code here');

  const fetchCourse = () => {
    api.get(`/courses/${courseId}`)
      .then(res => setCourse(res.data))
      .catch(() => {
        toast.error('Failed to load course');
        router.push('/instructor/courses');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchCourse(); }, [courseId]);

  useEffect(() => {
    if (!course) return;
    setCourseForm({
      title: course.title || '',
      subject: course.subject || '',
      color: course.color || '#7c3aed',
      status: (course.status || 'draft') as CourseStatus,
    });
  }, [course]);

  const handleCreateModule = async () => {
    if (!newModuleName.trim()) return;
    try {
      await api.post(`/courses/${courseId}/modules`, { title: newModuleName });
      setNewModuleName('');
      setIsAddingModule(false);
      fetchCourse();
      toast.success('Module created');
    } catch { toast.error('Failed to create module'); }
  };

  const handleCreateLesson = async () => {
    if (!activeModuleId || !lessonForm.title) {
      toast.error('Title is required');
      return;
    }

    let payloadContent = lessonForm.content;
    
    if (lessonFormType === 'quiz') {
      const validQuestions = quizQuestions.filter(q => q.q.trim().length > 0);
      if (validQuestions.length === 0) {
        toast.error('Add at least one question');
        return;
      }
      payloadContent = JSON.stringify(validQuestions);
    } else if (lessonFormType === 'coding') {
      payloadContent = JSON.stringify({ language: codingLang, boilerplate: codingBoilerplate });
    }

    const payload = {
      title: lessonForm.title,
      type: lessonFormType,
      content: payloadContent,
      videoUrl: lessonFormType === 'video' ? lessonForm.videoUrl : undefined,
      durationMinutes: lessonForm.durationMinutes,
    };

    try {
      if (editingLessonId) {
        await api.patch(`/lessons/${editingLessonId}`, payload);
      } else {
        await api.post(`/modules/${activeModuleId}/lessons`, payload);
      }
      setActiveModuleId(null);
      setEditingLessonId(null);
      setLessonForm({ title: '', content: '', videoUrl: '', durationMinutes: 10 });
      fetchCourse();
      toast.success(editingLessonId ? 'Lesson updated' : 'Lesson added successfully');
    } catch (e: unknown) {
      toast.error(getApiErrorMessage(e, 'Failed to add lesson'));
    }
  };

  const openEditLesson = (moduleId: string, lesson: Lesson) => {
    setActiveModuleId(moduleId);
    setEditingLessonId(lesson.id);
    setLessonFormType(lesson.type as 'video' | 'quiz' | 'coding' | 'text');
    setLessonForm({
      title: lesson.title || '',
      content: lesson.content || '',
      videoUrl: lesson.videoUrl || '',
      durationMinutes: lesson.durationMinutes || 10,
    });

    if (lesson.type === 'quiz') {
      try {
        const items = JSON.parse(lesson.content || '[]');
        if (Array.isArray(items)) setQuizQuestions(items);
      } catch {}
    }

    if (lesson.type === 'coding') {
      try {
        const payload = JSON.parse(lesson.content || '{}');
        if (payload?.language) setCodingLang(payload.language);
        if (payload?.boilerplate) setCodingBoilerplate(payload.boilerplate);
      } catch {}
    }
  };

  const saveCourseSettings = async () => {
    try {
      await api.patch(`/courses/${courseId}`, courseForm);
      toast.success('Course updated');
      setSettingsOpen(false);
      fetchCourse();
    } catch (e: unknown) {
      toast.error(getApiErrorMessage(e, 'Failed to update course'));
    }
  };

  const deleteCourse = async () => {
    if (!confirm('Delete this course? This will delete all modules and lessons.')) return;
    try {
      await api.delete(`/courses/${courseId}`);
      toast.success('Course deleted');
      router.push('/instructor/courses');
    } catch (e: unknown) {
      toast.error(getApiErrorMessage(e, 'Failed to delete course'));
    }
  };

  const deleteModule = async (moduleId: string) => {
    if (!confirm('Delete this module? All lessons inside will be deleted.')) return;
    try {
      await api.delete(`/modules/${moduleId}`);
      toast.success('Module deleted');
      fetchCourse();
    } catch (e: unknown) {
      toast.error(getApiErrorMessage(e, 'Failed to delete module'));
    }
  };

  const deleteLesson = async (lessonId: string) => {
    if (!confirm('Delete this lesson?')) return;
    try {
      await api.delete(`/lessons/${lessonId}`);
      toast.success('Lesson deleted');
      fetchCourse();
    } catch (e: unknown) {
      toast.error(getApiErrorMessage(e, 'Failed to delete lesson'));
    }
  };

  const handleVideoUpload = async (file?: File | null) => {
    if (!file) return;
    setUploadingVideo(true);
    try {
      const form = new FormData();
      form.append('file', file);
      const { data } = await api.post('uploads/video', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      // The API returns a path like `/uploads/videos/<file>.mp4`.
      // Make it absolute so it loads from the backend, not Next.js.
      const apiBase = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api').replace(/\/api\/?$/, '');
      const absoluteUrl = typeof data?.url === 'string' && data.url.startsWith('/')
        ? `${apiBase}${data.url}`
        : data?.url;
      setLessonForm((prev) => ({ ...prev, videoUrl: absoluteUrl || '' }));
      toast.success('Video uploaded');
    } catch (e: unknown) {
      toast.error(getApiErrorMessage(e, 'Video upload failed'));
    } finally {
      setUploadingVideo(false);
    }
  };

  const addQuizQuestion = () => {
    setQuizQuestions([...quizQuestions, { q: '', options: ['', '', '', ''], answer: 0 }]);
  };
  
  const updateQuizQuestion = (i: number, field: string, val: string) => {
    const updated = [...quizQuestions];
    if (field === 'q') updated[i].q = val;
    else if (field === 'answer') updated[i].answer = Number(val);
    else {
      updated[i].options[parseInt(field)] = val;
    }
    setQuizQuestions(updated);
  };

  if (loading) return <div className="skeleton h-screen" />;
  if (!course) return null;

  return (
    <div className="max-w-6xl mx-auto py-8 flex gap-8">
      {/* LEFT: Course Structure Outline */}
      <div className="w-full lg:w-2/3">
        <div className="mb-4">
          <button onClick={() => router.push('/instructor/courses')} className="text-xs font-semibold text-violet-400 hover:text-violet-300 mb-4 inline-block">
            ← Back to Courses
          </button>
        </div>
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-extrabold flex items-center gap-3">
              <div className="w-4 h-8 rounded-sm" style={{ backgroundColor: course.color }} />
              Course Builder
            </h1>
            <p className="text-slate-400 mt-2">{course.title} • {course.totalLessons} Lessons</p>
          </div>
          <button
            onClick={() => setSettingsOpen(true)}
            className="px-5 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold hover:bg-slate-700 transition flex items-center gap-2 border border-slate-700"
          >
            <Settings size={16} /> Course Settings
          </button>
        </div>

        <div className="space-y-6">
          {course.modules?.map((mod, i) => (
            <div key={mod.id} className="glass-card border border-slate-800">
              <div className="p-5 flex justify-between items-center bg-[#13151A] border-b border-slate-800 rounded-t-2xl">
                <h3 className="font-bold text-lg flex items-center gap-2">
                  <span className="text-violet-400 text-sm font-black uppercase tracking-wider">Module {i+1}:</span> {mod.title}
                </h3>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => deleteModule(mod.id)}
                    className="px-3 py-1.5 rounded-lg bg-red-500/10 text-red-300 text-xs font-bold hover:bg-red-500/15 transition flex items-center gap-1 border border-red-500/20"
                    title="Delete module"
                  >
                    <Trash2 size={14} /> Delete
                  </button>
                  <button 
                    onClick={() => { setActiveModuleId(mod.id); setLessonFormType('video'); }}
                    className="px-4 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 text-xs font-bold hover:bg-emerald-500/20 transition flex items-center gap-1 border border-emerald-500/20"
                  >
                    <Plus size={14} /> Add Lesson
                  </button>
                </div>
              </div>

              <div className="p-3 bg-[#0B0C10] rounded-b-2xl">
                {(!mod.lessons || mod.lessons.length === 0) ? (
                  <p className="p-4 text-center text-sm text-slate-500">No lessons in this module yet.</p>
                ) : (
                  <div className="space-y-2">
                    {mod.lessons.map(lesson => (
                      <div key={lesson.id} className="p-3 bg-[#13151A] border border-slate-800 rounded-xl flex justify-between items-center group">
                        <div className="flex items-center gap-3">
                          <div className={`p-2 rounded-lg ${
                            lesson.type === 'video' ? 'bg-blue-500/10 text-blue-400' :
                            lesson.type === 'quiz' ? 'bg-indigo-500/10 text-indigo-400' :
                            lesson.type === 'coding' ? 'bg-amber-500/10 text-amber-400' :
                            'bg-emerald-500/10 text-emerald-400'
                          }`}>
                            {lesson.type === 'video' && <Video size={16} />}
                            {lesson.type === 'quiz' && <CheckSquare size={16} />}
                            {lesson.type === 'coding' && <Code size={16} />}
                            {lesson.type === 'text' && <FileText size={16} />}
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-slate-200">{lesson.title}</p>
                            <p className="text-[10px] text-slate-500 uppercase tracking-wider">{lesson.type} • {lesson.durationMinutes}m</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition">
                          <button
                            onClick={() => openEditLesson(mod.id, lesson)}
                            className="p-1.5 text-slate-500 hover:text-white transition"
                            title="Edit lesson"
                          >
                            <Edit size={14} />
                          </button>
                          <button
                            onClick={() => deleteLesson(lesson.id)}
                            className="p-1.5 text-slate-500 hover:text-red-300 transition"
                            title="Delete lesson"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}

          {isAddingModule ? (
            <div className="glass-card p-5 border border-violet-500/50 relative overflow-hidden">
              <div className="absolute top-0 left-0 w-1 h-full bg-violet-500" />
              <div className="flex items-center gap-3">
                <input 
                  autoFocus
                  type="text" 
                  value={newModuleName}
                  onChange={e => setNewModuleName(e.target.value)}
                  placeholder="e.g. Advanced State Management"
                  className="flex-grow bg-[#0B0C10] border border-slate-700 rounded-xl py-2 px-4 text-sm text-slate-200 outline-none focus:border-violet-500"
                />
                <button onClick={handleCreateModule} className="px-4 py-2 bg-violet-600 text-white text-sm font-bold rounded-xl hover:bg-violet-500">Save</button>
                <button onClick={() => setIsAddingModule(false)} className="p-2 text-slate-400 hover:text-white"><X size={18} /></button>
              </div>
            </div>
          ) : (
            <button 
              onClick={() => setIsAddingModule(true)}
              className="w-full p-4 border-2 border-dashed border-slate-800 rounded-2xl text-slate-400 font-bold hover:border-violet-500/50 hover:text-violet-400 transition hover:bg-violet-500/5 flex items-center justify-center gap-2"
            >
              <Plus size={20} /> Add New Module
            </button>
          )}
        </div>
      </div>

      {/* RIGHT: Active Editor Panel */}
      <div className="w-full lg:w-1/3">
        {settingsOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
            <div className="absolute inset-0 bg-black/70" onClick={() => setSettingsOpen(false)} />
            <div className="relative w-full max-w-lg glass-card border border-slate-800 p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-extrabold">Course Settings</h2>
                <button onClick={() => setSettingsOpen(false)} className="text-slate-500 hover:text-white">
                  <X size={18} />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">Title</label>
                  <input
                    value={courseForm.title}
                    onChange={(e) => setCourseForm((p) => ({ ...p, title: e.target.value }))}
                    className="w-full bg-[#0B0C10] border border-slate-700 rounded-lg py-2 px-3 text-sm text-slate-200 outline-none focus:border-violet-500"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">Subject</label>
                    <input
                      value={courseForm.subject}
                      onChange={(e) => setCourseForm((p) => ({ ...p, subject: e.target.value }))}
                      className="w-full bg-[#0B0C10] border border-slate-700 rounded-lg py-2 px-3 text-sm text-slate-200 outline-none focus:border-violet-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">Status</label>
                    <select
                      value={courseForm.status}
                      onChange={(e) => setCourseForm((p) => ({ ...p, status: e.target.value as CourseStatus }))}
                      className="w-full bg-[#0B0C10] border border-slate-700 rounded-lg py-2 px-3 text-sm text-slate-200 outline-none focus:border-violet-500"
                    >
                      <option value="draft">draft</option>
                      <option value="published">published</option>
                      <option value="archived">archived</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">Accent color</label>
                  <input
                    type="color"
                    value={courseForm.color}
                    onChange={(e) => setCourseForm((p) => ({ ...p, color: e.target.value }))}
                    className="h-10 w-20 rounded-lg border border-slate-700 bg-[#0B0C10]"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    onClick={deleteCourse}
                    className="px-4 py-2 rounded-xl bg-red-500/10 border border-red-500/20 text-red-200 text-sm font-semibold hover:bg-red-500/15 transition"
                  >
                    Delete course
                  </button>
                  <button
                    onClick={() => setSettingsOpen(false)}
                    className="px-4 py-2 rounded-xl border border-slate-700 text-slate-200 text-sm font-semibold hover:border-slate-600 transition"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={saveCourseSettings}
                    className="px-4 py-2 rounded-xl bg-emerald-500 text-white text-sm font-semibold hover:bg-emerald-400 transition"
                  >
                    Save
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeModuleId ? (
          <div className="sticky top-8 glass-card border border-slate-800 flex flex-col h-[calc(100vh-6rem)] relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-violet-500 to-indigo-500" />
            
            <div className="p-5 border-b border-slate-800 bg-[#13151A] flex justify-between items-center">
              <h2 className="font-bold text-lg">{editingLessonId ? 'Edit Lesson' : 'Add Lesson'}</h2>
              <button onClick={() => setActiveModuleId(null)} className="text-slate-500 hover:text-white"><X size={18}/></button>
            </div>

            <div className="p-5 flex-1 overflow-y-auto custom-scrollbar space-y-5">
              {/* Type Selector */}
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">Lesson Type</label>
                <div className="grid grid-cols-4 gap-2">
                  {(['video', 'quiz', 'coding', 'text'] as const).map((t) => (
                    <button 
                      key={t}
                      onClick={() => setLessonFormType(t)}
                      className={`py-2 rounded-lg text-xs font-bold uppercase tracking-wide flex flex-col items-center gap-1 transition ${lessonFormType === t ? 'bg-violet-500/20 border-violet-500/50 text-violet-400 border' : 'bg-slate-800/50 border border-transparent text-slate-500 hover:bg-slate-800 hover:text-slate-300'}`}
                    >
                      {t === 'video' && <Video size={16}/>}
                      {t === 'quiz' && <CheckSquare size={16}/>}
                      {t === 'coding' && <Code size={16}/>}
                      {t === 'text' && <FileText size={16}/>}
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              {/* Common Fields */}
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">Lesson Title</label>
                <input type="text" value={lessonForm.title} onChange={e => setLessonForm({...lessonForm, title: e.target.value})} placeholder="e.g. Introduction to Variables" className="w-full bg-[#0B0C10] border border-slate-700 rounded-lg py-2 px-3 text-sm text-slate-200 outline-none focus:border-violet-500" />
              </div>

              {/* VIDEO EDITOR */}
              {lessonFormType === 'video' && (
                <>
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">Upload MP4 Video</label>
                    <input
                      type="file"
                      accept="video/mp4"
                      onChange={(e) => handleVideoUpload(e.target.files?.[0])}
                      className="w-full bg-[#0B0C10] border border-slate-700 rounded-lg py-2 px-3 text-sm text-slate-200 outline-none focus:border-violet-500"
                    />
                    <p className="text-[11px] text-slate-500 mt-2">
                      {uploadingVideo ? 'Uploading...' : (lessonForm.videoUrl ? `Saved URL: ${lessonForm.videoUrl}` : 'No video uploaded yet')}
                    </p>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">Video Description</label>
                    <textarea value={lessonForm.content} onChange={e => setLessonForm({...lessonForm, content: e.target.value})} rows={3} placeholder="Brief summary of the video content..." className="w-full bg-[#0B0C10] border border-slate-700 rounded-lg py-2 px-3 text-sm text-slate-200 outline-none focus:border-violet-500 resize-none" />
                  </div>
                </>
              )}

              {/* TEXT EDITOR */}
              {lessonFormType === 'text' && (
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">Article Content</label>
                  <textarea value={lessonForm.content} onChange={e => setLessonForm({...lessonForm, content: e.target.value})} rows={8} placeholder="Write your markdown/text content here..." className="w-full bg-[#0B0C10] border border-slate-700 rounded-lg py-2 px-3 text-sm text-slate-200 outline-none focus:border-violet-500 resize-none font-mono" />
                </div>
              )}

              {/* QUIZ EDITOR */}
              {lessonFormType === 'quiz' && (
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Auto-Evaluated Questions</label>
                  </div>
                  
                  {quizQuestions.map((q, idx) => (
                    <div key={idx} className="p-3 bg-[#0B0C10] border border-slate-800 rounded-xl space-y-3 relative">
                      <div className="absolute top-2 right-2 text-[10px] font-bold text-slate-600">Q{idx+1}</div>
                      <input type="text" value={q.q} onChange={e => updateQuizQuestion(idx, 'q', e.target.value)} placeholder="Question text..." className="w-full bg-transparent border-b border-slate-700 pb-1 text-sm text-slate-200 outline-none focus:border-indigo-500 font-semibold" />
                      
                      <div className="space-y-2">
                        {q.options.map((opt, optIdx) => (
                          <div key={optIdx} className="flex items-center gap-2">
                            <input type="radio" checked={q.answer === optIdx} onChange={() => updateQuizQuestion(idx, 'answer', String(optIdx))} name={`q${idx}-answer`} className="accent-indigo-500 w-4 h-4 cursor-pointer" />
                            <input type="text" value={opt} onChange={e => updateQuizQuestion(idx, optIdx.toString(), e.target.value)} placeholder={`Option ${optIdx+1}`} className={`flex-1 bg-transparent border ${q.answer === optIdx ? 'border-indigo-500/50 text-white' : 'border-slate-800 text-slate-400'} rounded py-1 px-2 text-xs outline-none focus:border-indigo-500`} />
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                  <button onClick={addQuizQuestion} className="w-full py-2 border border-dashed border-indigo-500/50 text-indigo-400 font-bold text-xs rounded-xl hover:bg-indigo-500/10">
                    + Add Another Question
                  </button>
                </div>
              )}

              {/* CODING EDITOR */}
              {lessonFormType === 'coding' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">Target Language</label>
                    <select value={codingLang} onChange={e => setCodingLang(e.target.value)} className="w-full bg-[#0B0C10] border border-slate-700 rounded-lg py-2 px-3 text-sm text-slate-200 outline-none focus:border-violet-500 appearance-none">
                      <option value="javascript">JavaScript / TypeScript</option>
                      <option value="python">Python</option>
                      <option value="java">Java</option>
                      <option value="cpp">C++</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">Boilerplate Code</label>
                    <div className="border border-slate-700 rounded-lg overflow-hidden flex flex-col bg-[#0B0C10]">
                      <div className="bg-[#13151A] px-3 py-1.5 border-b border-slate-800 flex items-center gap-2">
                        <div className="w-2.5 h-2.5 rounded-full bg-red-500"/>
                        <div className="w-2.5 h-2.5 rounded-full bg-amber-500"/>
                        <div className="w-2.5 h-2.5 rounded-full bg-emerald-500"/>
                        <span className="text-[10px] font-mono text-slate-500 ml-2">{codingLang}</span>
                      </div>
                      <textarea value={codingBoilerplate} onChange={e => setCodingBoilerplate(e.target.value)} rows={6} className="w-full bg-transparent p-3 text-xs text-slate-300 font-mono outline-none resize-none" spellCheck={false} />
                    </div>
                  </div>
                </div>
              )}

            </div>
            
            <div className="p-4 border-t border-slate-800 bg-[#13151A]">
              <button onClick={handleCreateLesson} className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold tracking-wide transition shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2">
                <CheckSquare size={18} /> Save & Append Lesson
              </button>
            </div>
          </div>
        ) : (
          <div className="glass-card flex flex-col items-center justify-center h-64 text-slate-500 border border-dashed border-slate-700">
            <AlignLeft size={48} className="mb-4 opacity-20" />
            <p className="text-sm font-semibold max-w-[200px] text-center">Select &quot;Add Lesson&quot; in any module to open the editor.</p>
          </div>
        )}
      </div>

    </div>
  );
}
