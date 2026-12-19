import { useEffect, useState } from 'react';
import { supabase } from './supabase.js';

let cache = null;

// Shop text edited in admin > content. Read-only for visitors; empty until loaded or if nothing is set.
export function useSiteContent() {
  const [v, setV] = useState(cache || {});
  useEffect(() => {
    if (cache) return undefined;
    let alive = true;
    supabase.from('site_content').select('key,value').then(({ data }) => {
      if (!data) return;
      cache = Object.fromEntries(data.map((r) => [r.key, r.value]));
      if (alive) setV(cache);
    });
    return () => {
      alive = false;
    };
  }, []);
  return v;
}
