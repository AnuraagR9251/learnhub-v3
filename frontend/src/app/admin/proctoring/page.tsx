'use client';

import { useEffect, useState } from 'react';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { ShieldAlert } from 'lucide-react';

export default function ProctoringPage() {
  const [sessions, setSessions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/proctoring/sessions')
      .then((r) => setSessions(r.data))
      .finally(() => setLoading(false));
  }, []);

  const markReviewed = async (id: string) => {
    try {
      await api.patch(`/proctoring/sessions/${id}/review`);
      setSessions((prev) => prev.map((s) => s.id === id ? { ...s, status: 'reviewed' } : s));
      toast.success('Marked as reviewed');
    } catch { toast.error('Failed'); }
  };

  if (loading) return <div className="skeleton h-60" />;

  return (
    <div className="max-w-5xl mx-auto">
      <h1 className="text-2xl font-extrabold mb-2">Proctoring Monitor</h1>
      <p className="text-sm text-slate-400 mb-6">Review flagged cheating incidents from proctored exams</p>

      {sessions.length === 0 ? (
        <div className="glass-card p-10 text-center">
          <div className="flex justify-center mb-2 text-slate-400"><ShieldAlert size={32} /></div>
          <p className="text-lg font-bold">All Clear</p>
          <p className="text-sm text-slate-400 mt-1">No flagged proctoring sessions</p>
        </div>
      ) : (
        <div className="space-y-3">
          {sessions.map((s) => (
            <div key={s.id} className={`glass-card p-5 border-l-4 ${s.status === 'flagged' ? 'border-red-500 bg-red-500/5' : 'border-emerald-500 bg-emerald-500/5'}`}>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold">{s.user?.fullName || 'Student'}</p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Confidence: <span className={`font-mono font-bold ${s.cheatingConfidence > 0.6 ? 'text-red-400' : 'text-amber-400'}`}>{(s.cheatingConfidence * 100).toFixed(1)}%</span>
                    {' · '}{s.violations?.length || 0} violations
                    {' · '}{s.status}
                  </p>
                  {s.violations?.map((v: any) => (
                    <span key={v.id} className="inline-block text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 mr-1 mt-1">
                      {v.type.replace(/_/g, ' ')}
                    </span>
                  ))}
                </div>
                {s.status === 'flagged' && (
                  <button onClick={() => markReviewed(s.id)}
                    className="px-4 py-2 rounded-xl bg-emerald-500 text-white text-xs font-semibold">
                    Mark Reviewed
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
