import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from './supabase.js';
import { useAuth } from './auth.jsx';
import { track } from './track.js';

const KEY = 'an_cart_v1';
const OWNER = 'an_cart_owner';
const MAX = 10;
const Ctx = createContext(null);
export const useCart = () => useContext(Ctx);

const keyOf = (i) => i.variantId || i.productId + ':' + i.size;

function readLocal() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '[]');
    if (!Array.isArray(v)) return [];
    return v
      .filter((i) => i && i.size && Number(i.qty) > 0)
      .map((i) => ({ ...i, key: keyOf(i), qty: Math.min(MAX, Math.max(1, Number(i.qty) || 1)) }));
  } catch (e) {
    return [];
  }
}

export function CartProvider({ children }) {
  const { user, loading: authLoading } = useAuth();
  const uid = user ? user.id : null;
  const [items, setItems] = useState(readLocal);
  const [priced, setPriced] = useState(null);
  const [notice, setNotice] = useState('');
  const dbReady = useRef(false);
  const cartId = useRef(null);
  const synced = useRef(new Map());
  const prevUid = useRef(null);

  // keep a local copy so guests keep their cart across reloads
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(items.map(({ key, ...rest }) => rest)));
    } catch (e) {
      /* storage full or blocked */
    }
  }, [items]);

  // login: merge the guest cart into the saved cart. logout: clear the cart.
  useEffect(() => {
    if (authLoading) return undefined;
    if (!uid) {
      if (prevUid.current) {
        setItems([]);
        setPriced(null);
        try {
          localStorage.removeItem(OWNER);
        } catch (e) {
          /* ignore */
        }
      }
      dbReady.current = false;
      cartId.current = null;
      synced.current = new Map();
      prevUid.current = null;
      return undefined;
    }
    if (!supabase || prevUid.current === uid) return undefined;
    prevUid.current = uid;
    let alive = true;
    (async () => {
      dbReady.current = false;
      const { data: cart, error } = await supabase.from('carts').upsert({ user_id: uid }, { onConflict: 'user_id' }).select('id').single();
      if (error || !alive) return;
      const { data: rows } = await supabase.from('cart_items').select('variant_id, qty').eq('cart_id', cart.id);
      if (!alive) return;
      cartId.current = cart.id;
      const saved = new Map((rows || []).map((r) => [r.variant_id, r.qty]));
      let sameOwner = false;
      try {
        sameOwner = localStorage.getItem(OWNER) === uid;
        localStorage.setItem(OWNER, uid);
      } catch (e) {
        /* ignore */
      }
      synced.current = new Map(saved);
      setItems((local) => {
        const out = new Map(saved);
        const meta = new Map();
        local.forEach((i) => {
          if (!i.variantId) return;
          meta.set(i.variantId, i);
          if (!sameOwner) out.set(i.variantId, Math.min(MAX, (out.get(i.variantId) || 0) + i.qty));
        });
        return [...out].map(([variantId, qty]) => {
          const m = meta.get(variantId);
          return { key: variantId, variantId, qty, productId: m ? m.productId : null, name: m ? m.name : '', size: m ? m.size : '', price: m ? m.price : 0 };
        });
      });
      dbReady.current = true;
    })();
    return () => {
      alive = false;
    };
  }, [uid, authLoading]);

  // push changes to the saved cart (logged-in users)
  useEffect(() => {
    if (!supabase || !uid) return undefined;
    const t = setTimeout(async () => {
      if (!dbReady.current || !cartId.current) return;
      const want = new Map(items.filter((i) => i.variantId).map((i) => [i.variantId, i.qty]));
      const up = [];
      want.forEach((qty, id) => {
        if (synced.current.get(id) !== qty) up.push({ cart_id: cartId.current, variant_id: id, qty });
      });
      const del = [...synced.current.keys()].filter((id) => !want.has(id));
      if (up.length) {
        const { error } = await supabase.from('cart_items').upsert(up, { onConflict: 'cart_id,variant_id' });
        if (!error) up.forEach((r) => synced.current.set(r.variant_id, r.qty));
      }
      if (del.length) {
        const { error } = await supabase.from('cart_items').delete().eq('cart_id', cartId.current).in('variant_id', del);
        if (!error) del.forEach((id) => synced.current.delete(id));
      }
    }, 400);
    return () => clearTimeout(t);
  }, [items, uid]);

  // ask the database for prices; the browser never decides them
  useEffect(() => {
    const withVar = items.filter((i) => i.variantId);
    if (!supabase || withVar.length === 0) {
      setPriced(null);
      return undefined;
    }
    let alive = true;
    const t = setTimeout(async () => {
      const ids = withVar.map((i) => i.variantId);
      const { data, error } = await supabase.rpc('price_cart', { p_items: withVar.map((i) => ({ variant_id: i.variantId, qty: i.qty })) });
      if (alive && !error && data) setPriced({ ...data, ids });
    }, 250);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [items]);

  // drop items the shop no longer sells
  useEffect(() => {
    if (!priced) return;
    const have = new Set(priced.lines.map((l) => l.variant_id));
    const gone = priced.ids.filter((id) => !have.has(id));
    if (gone.length) {
      setItems((cur) => cur.filter((i) => !gone.includes(i.variantId)));
      setNotice('Some items are no longer available and were removed from your cart.');
    }
  }, [priced]);

  const add = useCallback((product, size, qty = 1) => {
    const v = product.variants ? product.variants[size] : null;
    const base = { variantId: v ? v.id : null, productId: product.id, name: product.name, size, price: product.price };
    const key = keyOf(base);
    setNotice('');
    setItems((cur) => {
      if (cur.some((i) => i.key === key)) return cur.map((i) => (i.key === key ? { ...i, qty: Math.min(MAX, i.qty + qty) } : i));
      return [...cur, { ...base, key, qty: Math.min(MAX, qty) }];
    });
    track('add_to_cart', { productId: product.id, size });
  }, []);

  // add several saved variants at once (used by reorder)
  const addVariants = useCallback((list) => {
    setNotice('');
    setItems((cur) => {
      const out = [...cur];
      list.forEach((l) => {
        if (!l.variantId) return;
        const at = out.findIndex((x) => x.key === l.variantId);
        if (at >= 0) out[at] = { ...out[at], qty: Math.min(MAX, out[at].qty + l.qty) };
        else out.push({ key: l.variantId, variantId: l.variantId, productId: l.productId || null, name: l.name, size: l.size, price: l.price, qty: Math.min(MAX, l.qty) });
      });
      return out;
    });
  }, []);

  const setQty = useCallback((key, qty) => {
    setItems((cur) => (qty < 1 ? cur.filter((i) => i.key !== key) : cur.map((i) => (i.key === key ? { ...i, qty: Math.min(MAX, qty) } : i))));
  }, []);

  const remove = useCallback((key) => {
    setItems((cur) => cur.filter((i) => i.key !== key));
    track('remove_from_cart', { key });
  }, []);

  const clear = useCallback(() => setItems([]), []);
  const dismissNotice = useCallback(() => setNotice(''), []);

  const value = useMemo(() => {
    const byVar = new Map((priced ? priced.lines : []).map((l) => [l.variant_id, l]));
    const lines = items.map((i) => {
      const s = i.variantId ? byVar.get(i.variantId) : null;
      return {
        key: i.key,
        variantId: i.variantId,
        qty: i.qty,
        name: s ? s.name : i.name || 'Loading...',
        size: s ? s.size : i.size,
        unit: s ? s.unit_price_paise / 100 : i.price,
        inStock: s ? s.in_stock : true,
      };
    });
    const subtotal = lines.reduce((a, l) => (l.inStock ? a + l.unit * l.qty : a), 0);
    const shipping = priced ? priced.shipping_paise / 100 : null;
    const threshold = priced && priced.free_shipping_threshold_paise ? priced.free_shipping_threshold_paise / 100 : null;
    return {
      lines,
      count: items.reduce((a, i) => a + i.qty, 0),
      subtotal,
      shipping,
      threshold,
      total: subtotal + (shipping || 0),
      notice,
      add,
      addVariants,
      setQty,
      remove,
      clear,
      dismissNotice,
    };
  }, [items, priced, notice, add, addVariants, setQty, remove, clear, dismissNotice]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
