import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { COLLECTIONS as STATIC_COLLECTIONS, PRODUCTS_FULL as STATIC_PRODUCTS } from '../catalog.js';
import { supabase } from './supabase.js';

const SIZE_ORDER = ['XXS', 'XS', 'S', 'M', 'L', 'XL'];
const PHOTO_BASE = (import.meta.env.VITE_SUPABASE_URL || '') + '/storage/v1/object/public/product-images/';
const Ctx = createContext(null);
export const useCatalog = () => useContext(Ctx);

function mapCollection(c) {
  return { id: c.slug, uuid: c.id, name: c.name, tone: c.tone, glyph: c.glyph, blurb: c.blurb };
}

// Photos uploaded in admin. null when a set has none, so the older images / drawn art still show.
function mapPhotos(list) {
  const ims = [...(list || [])].sort((a, b) => a.sort_order - b.sort_order);
  if (!ims.length) return null;
  const hover = ims.find((i) => i.is_hover_image) || ims[1] || ims[0];
  return { main: PHOTO_BASE + ims[0].storage_path, hover: PHOTO_BASE + hover.storage_path, alt: ims[0].alt || '' };
}

function mapProduct(p, slugById) {
  const vs = [...(p.product_variants || [])].sort((a, b) => SIZE_ORDER.indexOf(a.size) - SIZE_ORDER.indexOf(b.size));
  const variants = {};
  vs.forEach((v) => {
    variants[v.size] = { id: v.id, inStock: v.in_stock, low: v.low_stock };
  });
  return {
    id: p.legacy_id != null ? p.legacy_id : p.id,
    uuid: p.id,
    slug: p.slug,
    name: p.name,
    description: p.description || '',
    collection: slugById[p.collection_id] || '',
    shape: p.shape || '',
    length: p.length || '',
    finish: p.finish || '',
    price: p.base_price_paise / 100,
    color: p.color_hex,
    tag: p.tag || '',
    sizes: vs.map((v) => v.size),
    variants,
    photos: mapPhotos(p.product_images),
    comingSoon: Boolean(p.coming_soon),
    available: vs.some((v) => v.in_stock) && !p.coming_soon,
  };
}

export function CatalogProvider({ children }) {
  const [state, setState] = useState({
    collections: STATIC_COLLECTIONS,
    products: STATIC_PRODUCTS,
    source: 'static',
    loading: Boolean(supabase),
    error: null,
  });

  useEffect(() => {
    if (!supabase) return undefined;
    let alive = true;
    (async () => {
      const [c, p] = await Promise.all([
        supabase.from('collections').select('id,slug,name,tone,glyph,blurb,sort_order').order('sort_order'),
        supabase
          .from('products')
          .select('id,legacy_id,slug,name,description,collection_id,shape,length,finish,color_hex,tag,base_price_paise,coming_soon,created_at,product_variants(id,size,in_stock,low_stock),product_images(storage_path,alt,sort_order,is_hover_image)')
          .order('legacy_id', { ascending: true, nullsFirst: false })
          .order('created_at', { ascending: true }),
      ]);
      if (!alive) return;
      if (c.error || p.error) {
        setState((s) => ({ ...s, loading: false, error: (c.error || p.error).message }));
        return;
      }
      const slugById = {};
      c.data.forEach((x) => {
        slugById[x.id] = x.slug;
      });
      setState({
        collections: c.data.map(mapCollection),
        products: p.data.map((x) => mapProduct(x, slugById)),
        source: 'db',
        loading: false,
        error: null,
      });
    })();
    return () => {
      alive = false;
    };
  }, []);

  const value = useMemo(
    () => ({
      ...state,
      getCollection: (id) => state.collections.find((c) => c.id === id),
      productsIn: (id) => state.products.filter((p) => p.collection === id),
    }),
    [state]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
