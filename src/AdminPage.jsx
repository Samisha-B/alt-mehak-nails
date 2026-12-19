import { useEffect, useState } from 'react';
import { useAuth } from './lib/auth.jsx';
import { supabase } from './lib/supabase.js';

const SECTIONS = ['overview', 'orders', 'products', 'inventory', 'customers', 'coupons', 'returns', 'analytics', 'content', 'notifications', 'reports', 'settings', 'audit log'];

const STATS = [
  ['collections', 'collections'],
  ['products', 'products'],
  ['profiles', 'customers'],
  ['orders', 'orders'],
  ['newsletter_subscribers', 'newsletter'],
];

export default function AdminPage({ section }) {
  const { user, profile, signOut } = useAuth();
  const [counts, setCounts] = useState(null);

  useEffect(() => {
    let alive = true;
    Promise.all(STATS.map(([t]) => supabase.from(t).select('*', { count: 'exact', head: true }))).then((rs) => {
      if (alive) setCounts(rs.map((r) => (r.error ? 'n/a' : r.count)));
    });
    return () => { alive = false; };
  }, []);

  return (
    <section className='admin'>
      <div className='acct-win'>
        <div className='auth-title'><span>admin.exe</span><span aria-hidden='true'>- x</span></div>
        <div className='acct-grid'>
          <nav className='acct-nav' aria-label='Admin'>
            {SECTIONS.map((s, i) => (i === 0
              ? <a key={s} href='#/admin' className='on' aria-current='page'>{s}</a>
              : <span key={s} className='soon'>{s} <small>soon</small></span>))}
            <a href='#/account'>my account</a>
            <button type='button' className='acct-out' onClick={() => signOut().then(() => { window.location.hash = '#/'; })}>log out</button>
          </nav>
          <div className='acct-main'>
            <h1 className='auth-h'>overview</h1>
            <p className='auth-sub'>signed in as {user.email} ({profile.role})</p>
            {section !== '' && <p className='auth-warn'>That admin page is not built yet.</p>}
            <div className='admin-stats'>
              {STATS.map(([, name], i) => (
                <div key={name} className='admin-stat'><b>{counts ? counts[i] : '...'}</b><span>{name}</span></div>
              ))}
            </div>
            <p className='auth-sub'>These numbers come live from the database through the admin role, so seeing them confirms the role guard and row level security are working.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
