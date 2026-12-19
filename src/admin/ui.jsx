import { useEffect, useState } from 'react';

export const IST = 'Asia/Kolkata';
export const rupee = (paise) => '₹' + ((paise || 0) / 100).toLocaleString('en-IN');
export const fmtTime = (d) => (d ? new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: IST }) : '');
// date-time inputs are treated as India time
export const toIso = (local) => (local ? new Date(local + ':00+05:30').toISOString() : null);
export const fromIso = (iso) => (iso ? new Date(iso).toLocaleString('sv-SE', { timeZone: IST }).slice(0, 16).replace(' ', 'T') : '');
export const imgUrl = (path) => (import.meta.env.VITE_SUPABASE_URL || '') + '/storage/v1/object/public/product-images/' + path;
export const human = (s) => String(s || '').split('_').join(' ');

export function useDebounced(v, ms = 300) {
  const [d, setD] = useState(v);
  useEffect(() => {
    const t = setTimeout(() => setD(v), ms);
    return () => clearTimeout(t);
  }, [v, ms]);
  return d;
}

export function Pager({ page, total, size, onPage }) {
  const pages = Math.max(1, Math.ceil(total / size));
  if (pages <= 1) return null;
  return (
    <div className='adm-pager'>
      <button type='button' className='btn small' disabled={page <= 1} onClick={() => onPage(page - 1)}>prev</button>
      <span>page {page} of {pages}</span>
      <button type='button' className='btn small' disabled={page >= pages} onClick={() => onPage(page + 1)}>next</button>
    </div>
  );
}

export function Msg({ ok, err }) {
  return (
    <>
      <p className='auth-ok' role='status' aria-live='polite'>{ok}</p>
      <p className='auth-err' role='alert' aria-live='polite'>{err}</p>
    </>
  );
}

export function Load({ r, children }) {
  if (r.err && !r.data) return <p className='auth-err' role='alert'>{r.err}</p>;
  if (!r.data) return <p className='auth-sub'>loading...</p>;
  return children;
}

export function Tone({ tone, children }) {
  return <span className={'acct-chip ' + (tone || '')}>{children}</span>;
}
