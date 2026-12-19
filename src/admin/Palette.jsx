import { useEffect, useRef, useState } from 'react';
import { adm } from './api.js';
import { useDebounced } from './ui.jsx';

// Ctrl+K (or Cmd+K): jump to an order, set or customer
export default function Palette() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [res, setRes] = useState(null);
  const [cur, setCur] = useState(0);
  const ref = useRef(null);
  const dq = useDebounced(q, 250);

  useEffect(() => {
    const k = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setOpen((o) => !o); }
      if (e.key === 'Escape') setOpen(false);
    };
    const o = () => setOpen(true);
    window.addEventListener('keydown', k);
    window.addEventListener('an-palette', o);
    return () => { window.removeEventListener('keydown', k); window.removeEventListener('an-palette', o); };
  }, []);

  useEffect(() => {
    if (open && ref.current) ref.current.focus();
    if (!open) { setQ(''); setRes(null); }
  }, [open]);

  useEffect(() => {
    if (dq.trim().length < 2) { setRes(null); return undefined; }
    let alive = true;
    adm('search', { q: dq.trim() }).then((r) => { if (alive) { setRes(r); setCur(0); } }).catch(() => {});
    return () => { alive = false; };
  }, [dq]);

  const items = res
    ? [
      ...res.orders.map((x) => ({ ...x, kind: 'order', href: '#/admin/orders/' + x.id })),
      ...res.products.map((x) => ({ ...x, kind: 'set', href: '#/admin/products/' + x.id })),
      ...res.customers.map((x) => ({ ...x, kind: 'customer', href: '#/admin/customers/' + x.id })),
    ]
    : [];

  const go = (it) => { if (it) { window.location.hash = it.href; setOpen(false); } };
  const onKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setCur((c) => Math.min(items.length - 1, c + 1)); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setCur((c) => Math.max(0, c - 1)); }
    if (e.key === 'Enter') go(items[cur]);
  };

  if (!open) return null;
  return (
    <div className='adm-pal-back' onClick={() => setOpen(false)}>
      <div className='adm-pal' role='dialog' aria-modal='true' aria-label='Search' onClick={(e) => e.stopPropagation()}>
        <input ref={ref} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onKey} placeholder='search orders, sets, SKUs, customers...' aria-label='Search' maxLength={60} />
        <ul role='listbox'>
          {items.map((it, i) => (
            <li key={it.kind + it.id} role='option' aria-selected={i === cur} className={i === cur ? 'on' : ''} onMouseEnter={() => setCur(i)} onClick={() => go(it)}>
              <i>{it.kind}</i><b>{it.name}</b><small>{it.sub}</small>
            </li>
          ))}
          {res && items.length === 0 && <li className='none'>Nothing found.</li>}
        </ul>
        <p className='auth-sub'>arrows to move, enter to open, esc to close</p>
      </div>
    </div>
  );
}
