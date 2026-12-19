import { useEffect, useState } from 'react';
import { useAuth } from './lib/auth.jsx';
import { supabaseConfigured } from './lib/supabase.js';

const GOOGLE = import.meta.env.VITE_ENABLE_GOOGLE === 'true';

const COPY = {
  login: { file: 'login.exe', title: 'log in', blurb: 'welcome back, bestie.', cta: 'log in' },
  signup: { file: 'signup.exe', title: 'create account', blurb: 'save your sizes, track orders and check out faster.', cta: 'sign me up' },
  forgot: { file: 'forgot.exe', title: 'forgot password', blurb: 'we will email you a reset link.', cta: 'send reset link' },
  reset: { file: 'reset.exe', title: 'new password', blurb: 'pick a new password for your account.', cta: 'save password' },
};

function nice(error) {
  const m = (error && error.message) || 'Something went wrong. Try again.';
  if (/invalid login/i.test(m)) return 'Wrong email or password.';
  if (/not confirmed/i.test(m)) return 'Please confirm your email first. Check your inbox.';
  if (/already registered/i.test(m)) return 'That email already has an account. Try logging in.';
  return m;
}

export default function AuthPage({ mode }) {
  const { user, profile, signIn, signUp, sendReset, updatePassword, signInGoogle } = useAuth();
  const c = COPY[mode] || COPY.login;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    setErr('');
    setMsg('');
  }, [mode]);

  useEffect(() => {
    if ((mode === 'login' || mode === 'signup') && user && profile) {
      const next = sessionStorage.getItem('an_next');
      sessionStorage.removeItem('an_next');
      const staff = profile.role === 'admin' || profile.role === 'staff';
      const ok = next && next.startsWith('#/') && !/^#[/](login|signup|forgot|reset)/.test(next);
      window.location.hash = ok ? next : staff ? '#/admin' : '#/account';
    }
  }, [mode, user, profile]);

  async function onSubmit(e) {
    e.preventDefault();
    setErr('');
    setMsg('');
    if ((mode === 'signup' || mode === 'reset') && password.length < 8) {
      setErr('Password needs at least 8 characters.');
      return;
    }
    setBusy(true);
    try {
      if (mode === 'login') {
        const { error } = await signIn(email.trim(), password);
        if (error) setErr(nice(error));
      } else if (mode === 'signup') {
        const { data, error } = await signUp(email.trim(), password, name.trim());
        if (error) setErr(nice(error));
        else if (!data.session) setMsg('Almost there! Check your inbox and confirm your email, then log in.');
      } else if (mode === 'forgot') {
        const { error } = await sendReset(email.trim());
        if (error) setErr(nice(error));
        else setMsg('If that email has an account, a reset link is on its way.');
      } else if (mode === 'reset') {
        const { error } = await updatePassword(password);
        if (error) setErr(nice(error));
        else {
          setMsg('Password updated.');
          window.location.hash = '#/account';
        }
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className='authpage'>
      <div className='authwin'>
        <div className='auth-title'><span>{c.file}</span><span aria-hidden='true'>- x</span></div>
        <form className='authform' onSubmit={onSubmit}>
          <h1 className='auth-h'>{c.title}</h1>
          <p className='auth-sub'>{c.blurb}</p>
          {!supabaseConfigured && (
            <p className='auth-warn' role='alert'>Supabase is not configured yet. Add your keys to .env.local and restart the dev server.</p>
          )}
          {mode === 'signup' && (
            <label className='auth-f'>name
              <input value={name} onChange={(e) => setName(e.target.value)} autoComplete='name' required maxLength={80} />
            </label>
          )}
          {mode !== 'reset' && (
            <label className='auth-f'>email
              <input type='email' value={email} onChange={(e) => setEmail(e.target.value)} autoComplete='email' required />
            </label>
          )}
          {mode !== 'forgot' && (
            <label className='auth-f'>{mode === 'reset' ? 'new password' : 'password'}
              <input type='password' value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required minLength={mode === 'login' ? undefined : 8} />
            </label>
          )}
          <p className='auth-err' role='alert' aria-live='polite'>{err}</p>
          <p className='auth-ok' aria-live='polite'>{msg}</p>
          <button className='btn pink auth-go' disabled={busy || !supabaseConfigured}>{busy ? 'one sec...' : c.cta}</button>
          {GOOGLE && (mode === 'login' || mode === 'signup') && (
            <button type='button' className='btn auth-go' onClick={() => signInGoogle()}>continue with Google</button>
          )}
          <div className='auth-links'>
            {mode === 'login' && (<><a href='#/signup'>create an account</a><a href='#/forgot'>forgot password?</a></>)}
            {mode === 'signup' && <a href='#/login'>already have an account? log in</a>}
            {(mode === 'forgot' || mode === 'reset') && <a href='#/login'>back to log in</a>}
          </div>
        </form>
      </div>
    </section>
  );
}
