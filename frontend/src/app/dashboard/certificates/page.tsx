'use client';

import { useEffect, useState } from 'react';
import api from '@/lib/api';
import type { Certificate } from '@/types';
import { Award } from 'lucide-react';

export default function CertificatesPage() {
  const [certs, setCerts] = useState<Certificate[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    api.get('/certificates')
      .then((r) => setCerts(r.data))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    const onFocus = () => load();
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);
    return () => {
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
    };
  }, []);

  if (loading) return <div className="skeleton h-40" />;

  return (
    <div className="max-w-3xl mx-auto">
      <p className="text-[10px] font-bold tracking-widest uppercase text-slate-500 mb-1">Achievements</p>
      <h1 className="text-2xl font-extrabold mb-6">My Certificates</h1>

      {certs.length === 0 ? (
        <div className="glass-card p-10 text-center">
          <div className="flex justify-center mb-3"><Award size={48} className="text-slate-400" /></div>
          <p className="text-lg font-bold mb-2">No certificates yet</p>
          <p className="text-sm text-slate-400">Complete a course to earn your first certificate!</p>
        </div>
      ) : (
        <div className="space-y-4">
          {certs.map((cert) => (
            <div key={cert.id} className="glass-card p-5 flex items-center gap-4">
              <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-amber-500 to-amber-600 flex items-center justify-center text-2xl flex-shrink-0">
                <Award className="w-8 h-8 text-white" />
              </div>
              <div className="flex-grow">
                <h3 className="text-sm font-bold">{cert.course?.title || 'Course'}</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Certificate #{cert.certificateNumber} · Issued {new Date(cert.issuedAt).toLocaleDateString()}
                </p>
              </div>
              <a href={`/verify-certificate/${cert.certificateNumber}`} target="_blank"
                className="px-4 py-2 rounded-xl bg-violet-500/15 text-violet-400 text-xs font-semibold hover:bg-violet-500/25 transition">
                Verify
              </a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
