import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { supabase, supabaseConfigured } from './supabase.js';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

const NOT_CONFIGURED = {
  data: null,
  error: { message: 'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to .env.local and restart the dev server.' },
};
const call = (fn) => (supabase ? fn(supabase) : Promise.resolve(NOT_CONFIGURED));
const site = () => window.location.origin + '/';
const AUTH_PARAMS = ['code', 'error', 'error_code', 'error_description', 'recovery'];

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(supabaseConfigured);
  const [profile, setProfile] = useState(null);
  const [profileReady, setProfileReady] = useState(!supabaseConfigured);
  const user = session ? session.user : null;
  const uid = user ? user.id : null;

  useEffect(() => {
    if (!supabase) return undefined;
    let alive = true;
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      if (!alive) return;
      setSession(s);
      if (event === 'PASSWORD_RECOVERY') window.location.hash = '#/reset';
    });
    supabase.auth.getSession().then(({ data }) => {
      if (!alive) return;
      setSession(data.session);
      setLoading(false);
      const u = new URL(window.location.href);
      if (AUTH_PARAMS.some((k) => u.searchParams.has(k))) {
        const recovery = u.searchParams.get('recovery') === '1';
        AUTH_PARAMS.forEach((k) => u.searchParams.delete(k));
        window.history.replaceState(null, '', u.pathname + u.search + u.hash);
        if (recovery && data.session) window.location.hash = '#/reset';
      }
    });
    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const loadProfile = useCallback(async (id) => {
    const { data } = await supabase.from('profiles').select('*').eq('id', id).maybeSingle();
    setProfile(data || null);
    setProfileReady(true);
  }, []);

  useEffect(() => {
    if (!supabase) return;
    if (!uid) {
      setProfile(null);
      setProfileReady(true);
      return;
    }
    setProfileReady(false);
    loadProfile(uid);
  }, [uid, loadProfile]);

  const value = useMemo(() => ({
    session,
    user,
    profile,
    profileReady,
    loading,
    role: profile ? profile.role : null,
    isStaff: Boolean(profile && (profile.role === 'staff' || profile.role === 'admin')),
    isAdmin: Boolean(profile && profile.role === 'admin'),
    refreshProfile: () => (uid ? loadProfile(uid) : null),
    signUp: (email, password, fullName) => call((s) => s.auth.signUp({ email, password, options: { data: { full_name: fullName }, emailRedirectTo: site() } })),
    signIn: (email, password) => call((s) => s.auth.signInWithPassword({ email, password })),
    signOut: () => call((s) => s.auth.signOut()),
    sendReset: (email) => call((s) => s.auth.resetPasswordForEmail(email, { redirectTo: site() + '?recovery=1' })),
    updatePassword: (password) => call((s) => s.auth.updateUser({ password })),
    signInGoogle: () => call((s) => s.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: site() } })),
  }), [session, user, profile, profileReady, loading, uid, loadProfile]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
