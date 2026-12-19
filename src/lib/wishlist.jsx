import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { supabase } from './supabase.js';
import { useAuth } from './auth.jsx';

const Ctx = createContext(null);
export const useWishlist = () => useContext(Ctx);

export function WishlistProvider({ children }) {
  const { user } = useAuth();
  const uid = user ? user.id : null;
  const [ids, setIds] = useState(() => new Set());

  useEffect(() => {
    if (!supabase || !uid) {
      setIds(new Set());
      return undefined;
    }
    let alive = true;
    supabase
      .from('wishlist_items')
      .select('product_id')
      .then(({ data }) => {
        if (alive) setIds(new Set((data || []).map((r) => r.product_id)));
      });
    return () => {
      alive = false;
    };
  }, [uid]);

  const toggle = useCallback(
    async (productUuid) => {
      if (!supabase) return;
      if (!uid) {
        sessionStorage.setItem('an_next', window.location.hash || '#/');
        window.location.hash = '#/login';
        return;
      }
      const had = ids.has(productUuid);
      const flip = (s) => {
        const n = new Set(s);
        if (n.has(productUuid)) n.delete(productUuid);
        else n.add(productUuid);
        return n;
      };
      setIds(flip);
      const { error } = had
        ? await supabase.from('wishlist_items').delete().eq('user_id', uid).eq('product_id', productUuid)
        : await supabase.from('wishlist_items').insert({ user_id: uid, product_id: productUuid });
      if (error) setIds(flip);
    },
    [uid, ids]
  );

  const value = useMemo(() => ({ enabled: Boolean(supabase), ids, has: (id) => ids.has(id), toggle }), [ids, toggle]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
