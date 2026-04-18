'use client';

import { useEffect, useState } from 'react';
import api from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import type { LeaderboardEntry } from '@/types';

export default function LeaderboardPage() {
  const { user } = useAuth();
  const [board, setBoard] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/gamification/leaderboard')
      .then((r) => setBoard(r.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="skeleton h-64" />;

  const medals = ['🥇', '🥈', '🥉'];

  return (
    <div className="max-w-2xl mx-auto">
      <p className="text-[10px] font-bold tracking-widest uppercase text-slate-500 mb-1">Rankings</p>
      <h1 className="text-2xl font-extrabold mb-1">Leaderboard</h1>
      <p className="text-sm text-slate-400 mb-6">Rankings based on total XP earned.</p>

      {/* Podium */}
      {board.length >= 3 && (
        <div className="grid grid-cols-3 gap-3 mb-8 items-end">
          {[board[1], board[0], board[2]].map((p, i) => {
            const heights = ['h-28', 'h-36', 'h-24'];
            const isMe = p.userId === user?.id;
            return (
              <div key={i} className="text-center">
                <p className="text-2xl mb-2">{medals[[1, 0, 2][i]]}</p>
                <div className="w-11 h-11 rounded-xl bg-violet-500 flex items-center justify-center text-white font-bold text-xs mx-auto mb-1 font-mono"
                  style={isMe ? { boxShadow: '0 0 0 3px #7c3aed' } : {}}>
                  {p.userId.slice(0, 2).toUpperCase()}
                </div>
                <p className={`text-xs font-bold truncate ${isMe ? 'text-violet-400' : ''}`}>{isMe ? 'You' : `User ${i + 1}`}</p>
                <p className="text-[11px] text-amber-400 font-mono">{p.totalXp.toLocaleString()} XP</p>
                <div className={`${heights[i]} rounded-t-xl mt-2 ${[1, 0, 2][i] === 0 ? 'bg-violet-500' : [1, 0, 2][i] === 1 ? 'bg-violet-500/50' : 'bg-violet-500/30'}`} />
              </div>
            );
          })}
        </div>
      )}

      {/* Full list */}
      <div className="space-y-2">
        {board.map((entry, i) => {
          const isMe = entry.userId === user?.id;
          return (
            <div key={entry.userId} className={`flex items-center gap-3 p-3 rounded-xl border ${isMe ? 'border-violet-500/30 bg-violet-500/5' : 'border-slate-800'}`}>
              <span className="w-7 font-mono font-bold text-sm text-slate-500">
                {i < 3 ? medals[i] : i + 1}
              </span>
              <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-xs font-mono flex-shrink-0"
                style={{ background: isMe ? '#7c3aed' : '#334155' }}>
                {entry.userId.slice(0, 2).toUpperCase()}
              </div>
              <div className="flex-grow">
                <p className={`text-sm font-semibold ${isMe ? 'text-violet-400' : ''}`}>{isMe ? `${user?.fullName} (You)` : `Student ${i + 1}`}</p>
                <p className="text-[11px] text-slate-500">Lv.{entry.level.level} · {entry.level.title}</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-bold font-mono">{entry.totalXp.toLocaleString()} <span className="text-slate-500 text-xs">XP</span></p>
                <p className="text-[11px] text-slate-500">{entry.streak}d streak</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
