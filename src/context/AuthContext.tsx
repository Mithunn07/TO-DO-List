import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { dataService } from '../lib/dataService';
import { supabase } from '../lib/supabase';
import type { Profile } from '../types';
import { useTheme } from './ThemeContext';

interface AuthUser {
  id: string;
  email: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  profile: Profile | null;
  loading: boolean;
  isSupabaseMode: boolean;
  passwordRecovery: boolean;
  clearPasswordRecovery: () => void;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, fullName: string) => Promise<{ needsEmailConfirmation?: boolean }>;
  signOut: () => Promise<void>;
  updateProfile: (updates: Partial<Profile>) => Promise<Profile>;
  refreshSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [passwordRecovery, setPasswordRecovery] = useState(false);
  const { setTheme } = useTheme();
  const isSupabaseMode = dataService.isSupabaseMode();

  const refreshSession = useCallback(async () => {
    try {
      const session = await dataService.getSession();
      if (session) {
        setUser(session.user);
        setProfile(session.profile);
        if (session.profile.theme_preference) {
          setTheme(session.profile.theme_preference);
        }
      } else {
        setUser(null);
        setProfile(null);
      }
    } catch {
      setUser(null);
      setProfile(null);
    } finally {
      setLoading(false);
    }
  }, [setTheme]);

  useEffect(() => {
    refreshSession();

    if (isSupabaseMode && supabase) {
      const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
        if (event === 'PASSWORD_RECOVERY') {
          setPasswordRecovery(true);
        }
        if (!session?.user) {
          setUser(null);
          setProfile(null);
          setLoading(false);
        } else {
          refreshSession();
        }
      });
      return () => {
        listener.subscription.unsubscribe();
      };
    }
  }, [isSupabaseMode, refreshSession]);

  const signIn = async (email: string, password: string) => {
    const res = await dataService.signIn(email, password);
    setUser(res.user);
    setProfile(res.profile);
    if (res.profile.theme_preference) {
      setTheme(res.profile.theme_preference);
    }
  };

  const signUp = async (email: string, password: string, fullName: string) => {
    const res = await dataService.signUp(email, password, fullName);
    if (!res.needsEmailConfirmation) {
      setUser(res.user);
      setProfile(res.profile);
    }
    return { needsEmailConfirmation: res.needsEmailConfirmation };
  };

  const signOut = async () => {
    await dataService.signOut();
    setPasswordRecovery(false);
    setUser(null);
    setProfile(null);
  };

  const updateProfile = async (updates: Partial<Profile>) => {
    if (!user) throw new Error('Not authenticated');
    const updated = await dataService.updateProfile(user.id, user.email, updates);
    setProfile(updated);
    return updated;
  };

  const clearPasswordRecovery = () => setPasswordRecovery(false);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        isSupabaseMode,
        passwordRecovery,
        clearPasswordRecovery,
        signIn,
        signUp,
        signOut,
        updateProfile,
        refreshSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
