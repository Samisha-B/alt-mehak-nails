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

export function parseRoute(hash) {
  const m = hash.match(/^#\/c\/([\w-]+)/);
  if (m) return { page: 'collection', slug: m[1] };
  if (hash === '#/shop') return { page: 'shop', slug: '' };
  return { page: 'home', slug: '' };
}
