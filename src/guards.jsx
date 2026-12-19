import { useEffect } from 'react';
import { useAuth } from './lib/auth.jsx';

function Splash({ text }) {
  return (
    <section className='gate'>
      <p className='gate-box'>{text}</p>
    </section>
  );
}

function useLoginRedirect(loading, user) {
  useEffect(() => {
    if (!loading && !user) {
      sessionStorage.setItem('an_next', window.location.hash);
      window.location.hash = '#/login';
    }
  }, [loading, user]);
}

export function RequireAuth({ children }) {
  const { user, loading } = useAuth();
  useLoginRedirect(loading, user);
  if (loading) return <Splash text='loading...' />;
  if (!user) return null;
  return children;
}

export function RequireRole({ roles, children }) {
  const { user, profile, loading, profileReady } = useAuth();
  useLoginRedirect(loading, user);
  if (loading || (user && !profileReady)) return <Splash text='loading...' />;
  if (!user) return null;
  if (!profile || !roles.includes(profile.role)) {
    return (
      <section className='gate'>
        <div className='gate-box'>
          <h1>403</h1>
          <p>this area is for the ALT NAILS team.</p>
          <a className='btn' href='#/'>back home</a>
        </div>
      </section>
    );
  }
  return children;
}
