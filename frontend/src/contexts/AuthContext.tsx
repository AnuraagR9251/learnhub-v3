'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import Cookies from 'js-cookie';
import api from '@/lib/api';
import { User, AuthResponse, UserRole } from '@/types';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: { email: string; password: string; fullName: string; role?: UserRole; college?: string }) => Promise<void>;
  logout: () => void;
  isStudent: boolean;
  isInstructor: boolean;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const token = Cookies.get('accessToken');
    if (token) {
      api.get('/auth/me')
        .then(({ data }) => setUser(data))
        .catch(() => {
          Cookies.remove('accessToken');
          Cookies.remove('refreshToken');
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (email: string, password: string) => {
    const { data } = await api.post<AuthResponse>('/auth/login', { email, password });
    Cookies.set('accessToken', data.accessToken, { expires: 1 });
    Cookies.set('refreshToken', data.refreshToken, { expires: 7 });
    const profile = await api.get('/auth/me');
    setUser(profile.data);
    // Route based on role
    if (profile.data.role === 'admin') router.push('/admin');
    else if (profile.data.role === 'instructor') router.push('/instructor');
    else router.push('/dashboard');
  };

  const register = async (data: { email: string; password: string; fullName: string; role?: UserRole; college?: string }) => {
    const { data: res } = await api.post<AuthResponse>('/auth/register', data);
    Cookies.set('accessToken', res.accessToken, { expires: 1 });
    Cookies.set('refreshToken', res.refreshToken, { expires: 7 });
    setUser({ ...res.user, isActive: true, createdAt: new Date().toISOString() } as User);
    router.push('/dashboard');
  };

  const logout = () => {
    Cookies.remove('accessToken');
    Cookies.remove('refreshToken');
    setUser(null);
    router.push('/login');
  };

  return (
    <AuthContext.Provider value={{
      user, loading, login, register, logout,
      isStudent: user?.role === UserRole.STUDENT,
      isInstructor: user?.role === UserRole.INSTRUCTOR,
      isAdmin: user?.role === UserRole.ADMIN,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be inside AuthProvider');
  return ctx;
}
