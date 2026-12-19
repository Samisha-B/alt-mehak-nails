import { useEffect, useState } from 'react';

export function useHash() {
  const [h, setH] = useState(window.location.hash);
  useEffect(() => {
    const f = () => setH(window.location.hash);
    window.addEventListener('hashchange', f);
    return () => window.removeEventListener('hashchange', f);
  }, []);
  return h;
}

const AUTH_PAGES = { '#/login': 'login', '#/signup': 'signup', '#/forgot': 'forgot', '#/reset': 'reset' };

export function parseRoute(hash) {
  const [h, q = ''] = hash.split('?');
  const m = h.match(/^#\/c\/([\w-]+)/);
  if (m) return { page: 'collection', slug: m[1] };
  if (h === '#/shop') return { page: 'shop', slug: '' };
  if (h === '#/checkout') return { page: 'checkout', slug: '' };
  const o = h.match(/^#\/order\/([\w-]+)\/?$/);
  if (o) return { page: 'order', slug: o[1], token: new URLSearchParams(q).get('t') || '' };
  if (AUTH_PAGES[h]) return { page: AUTH_PAGES[h], slug: '' };
  const a = h.match(/^#\/(account|admin)(?:\/([\w-]+))?(?:\/([\w-]+))?\/?$/);
  if (a) return { page: a[1], slug: a[2] || '', id: a[3] || '' };
  return { page: 'home', slug: '' };
}
