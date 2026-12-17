'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { getMe } from '@/lib/api';
import { getUser, setUser, setToken, clearAuth, getToken } from '@/lib/auth';
import { clearStoreSettingsCache } from '@/lib/storeSettings';
import type { User } from '@/lib/auth';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (token: string, user: User) => void;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUserState] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const savedUser = getUser();
    const token = getToken();
    if (savedUser && token) setUserState(savedUser);
    setLoading(false);
  }, []);

  const login = (token: string, u: User) => {
    setToken(token);
    setUser(u);
    setUserState(u);
    if (typeof window !== 'undefined') localStorage.setItem('sparepart_active_user', u.id);
  };

  const logout = () => {
    clearAuth();
    clearStoreSettingsCache(); // 🆕 Clear cache logo saat logout
    if (typeof window !== 'undefined') localStorage.removeItem('sparepart_active_user');
    setUserState(null);
    if (typeof window !== 'undefined') window.location.href = "/";
  };

  const refreshUser = async () => {
    const token = getToken();
    if (!token) return;
    try {
      const data = await getMe(token);
      setUser(data.user);
      setUserState(data.user);
    } catch (error) {
      console.error('Failed to refresh user:', error);
      logout();
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}