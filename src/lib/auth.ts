import { create } from 'zustand';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './supabase';

export const ALLOW_SIGNUP = import.meta.env.VITE_ALLOW_SIGNUP === 'true';

interface AuthState {
  session: Session | null;
  loading: boolean;
  init: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (email: string, password: string) => Promise<{ error: string | null }>;
  requestPasswordReset: (email: string) => Promise<void>;
  updatePassword: (password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
}

export const useAuth = create<AuthState>((set) => ({
  session: null,
  loading: true,
  init: async () => {
    const { data } = await supabase.auth.getSession();
    set({ session: data.session, loading: false });
    supabase.auth.onAuthStateChange((_event, session) => {
      set({ session });
    });
  },
  signIn: async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error: error ? error.message : null };
  },
  signUp: async (email, password) => {
    if (!ALLOW_SIGNUP) {
      return { error: 'Account creation is disabled.' };
    }
    const { error } = await supabase.auth.signUp({ email, password });
    if (error) return { error: error.message };
    return { error: null };
  },
  requestPasswordReset: async (email) => {
    const redirectTo = `${window.location.origin}/reset-password`;
    try {
      await supabase.auth.resetPasswordForEmail(email, { redirectTo });
    } catch {
      // Intentionally swallow errors to avoid user enumeration.
    }
  },
  updatePassword: async (password) => {
    const { error } = await supabase.auth.updateUser({ password });
    return { error: error ? error.message : null };
  },
  signOut: async () => {
    await supabase.auth.signOut();
    set({ session: null });
  },
}));
