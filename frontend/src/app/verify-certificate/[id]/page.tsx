'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { FileCheck2, FileX2 } from 'lucide-react';

export default function VerifyCertificatePage() {
  const { id } = useParams();
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api'}/verify-certificate/${id}`)
      .then((r) => r.json())
      .then(setResult)
      .catch(() => setResult({ valid: false, message: 'Verification service unavailable' }))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950">
      <div className="w-10 h-10 border-3 border-violet-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6">
      <div className="w-full max-w-md glass-card p-8 text-center animate-pop-in">
        <div className="flex items-center gap-3 justify-center mb-6">
          <div className="w-10 h-10 rounded-xl bg-violet-500 flex items-center justify-center text-white font-bold">L</div>
          <span className="text-xl font-extrabold gradient-text">LearnHub</span>
        </div>

        {result?.valid ? (
          <>
            <div className="w-20 h-20 rounded-full bg-emerald-500/15 flex items-center justify-center mx-auto mb-4">
              <FileCheck2 className="w-10 h-10 text-emerald-400" />
            </div>
            <h1 className="text-xl font-extrabold text-emerald-400 mb-2">Certificate Verified!</h1>
            <p className="text-sm text-slate-400 mb-6">This certificate is authentic and valid.</p>

            <div className="glass-card p-5 text-left space-y-3">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">Student</p>
                <p className="text-sm font-semibold">{result.certificate.studentName}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">Course</p>
                <p className="text-sm font-semibold">{result.certificate.courseName}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">Certificate Number</p>
                <p className="text-sm font-mono text-violet-400">{result.certificate.number}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">Issued</p>
                <p className="text-sm">{new Date(result.certificate.issuedAt).toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="w-20 h-20 rounded-full bg-red-500/15 flex items-center justify-center mx-auto mb-4">
              <FileX2 className="w-10 h-10 text-red-400" />
            </div>
            <h1 className="text-xl font-extrabold text-red-400 mb-2">Verification Failed</h1>
            <p className="text-sm text-slate-400">{result?.message || 'This certificate could not be verified.'}</p>
          </>
        )}
      </div>
    </div>
  );
}
