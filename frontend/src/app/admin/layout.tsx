'use client';

import { useAuth } from '@/contexts/AuthContext';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useEffect } from 'react';

import { LayoutDashboard, Users, TrendingUp, ShieldAlert } from 'lucide-react';

const NAV = [
  { href: '/admin', icon: <LayoutDashboard className="w-5 h-5" />, label: 'Dashboard' },
  { href: '/admin/users', icon: <Users className="w-5 h-5" />, label: 'Users' },
  { href: '/admin/analytics', icon: <TrendingUp className="w-5 h-5" />, label: 'System Analytics' },
  { href: '/admin/proctoring', icon: <ShieldAlert className="w-5 h-5" />, label: 'Proctoring' },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!loading && (!user || user.role !== 'admin')) router.replace('/login');
  }, [user, loading, router]);

  if (loading || !user) return <div className="min-h-screen flex items-center justify-center"><div className="w-10 h-10 border-3 border-red-500 border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div className="flex min-h-screen">
      <aside className="w-[260px] bg-slate-900/95 border-r border-slate-800 flex flex-col p-4 hidden lg:flex">
        <Link href="/admin" className="flex items-center gap-3 mb-6 px-2">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-red-500 to-red-600 flex items-center justify-center text-white font-bold text-sm">A</div>
          <span className="text-lg font-extrabold tracking-tight text-red-400">Admin Panel</span>
        </Link>
        <nav className="flex flex-col gap-0.5">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${pathname === item.href ? 'bg-red-500/15 text-red-400' : 'text-slate-400 hover:bg-slate-800/60'}`}>
              <span>{item.icon}</span>{item.label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto pt-3 border-t border-slate-800">
          <button onClick={logout} className="w-full py-2 rounded-lg text-xs text-slate-400 hover:text-red-400 transition">Sign Out</button>
        </div>
      </aside>
      <main className="flex-1 p-6 lg:p-8 animate-fade-up">{children}</main>
    </div>
  );
}
