import type { Session } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { getMyMember } from './api';
import { demo } from './demo';
import { isDemo, supabase } from './supabase';
import type { Member } from './types';

type AuthState = {
  loading: boolean;
  session: Session | null;
  member: Member | null;
  refreshMember: () => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(!isDemo);
  const [session, setSession] = useState<Session | null>(null);
  const [member, setMember] = useState<Member | null>(isDemo ? demo.me : null);

  async function load(s: Session | null) {
    setSession(s);
    if (!s) {
      setMember(null);
    } else {
      try {
        setMember(await getMyMember(s.user.id));
      } catch {
        setMember(null);
      }
    }
    setLoading(false);
  }

  useEffect(() => {
    if (isDemo) return;
    supabase.auth.getSession().then(({ data }) => load(data.session));
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      // Token refreshes don't change who is signed in.
      if (event === 'TOKEN_REFRESHED') return setSession(s);
      // Defer so we don't call Supabase inside its own callback.
      setTimeout(() => load(s), 0);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const value: AuthState = {
    loading,
    session,
    member,
    refreshMember: async () => {
      if (isDemo) return setMember({ ...demo.me });
      if (session) setMember(await getMyMember(session.user.id));
    },
    signOut: async () => {
      if (isDemo) return;
      await supabase.auth.signOut();
    },
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be inside AuthProvider');
  return ctx;
}

/** The signed-in member. Only use inside screens that are behind the sign-in gate. */
export function useMember(): Member {
  const { member } = useAuth();
  if (!member) throw new Error('Not signed in');
  return member;
}
