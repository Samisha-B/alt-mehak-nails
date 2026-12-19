import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { adm, useAdm } from './api.js';
import { Pager, Msg, Load, Tone, rupee, toIso, fromIso, imgUrl, useDebounced } from './ui.jsx';

const SIZES = ['XXS', 'XS', 'S', 'M', 'L', 'XL'];
const TABS = ['all', 'live', 'draft', 'deleted'];
const EMPTY = { name: '', slug: '', description: '', collectionId: '', shape: '', length: '', finish: '', colorHex: '#ff2e93', tag: '', priceInr: '', compareAtInr: '', hsnCode: '', gstRate: '18', weightGrams: '40', isPublished: false, comingSoon: false, publishAt: '', unpublishAt: '' };

function statusOf(p, tab) {
  if (tab === 'deleted') return ['deleted', 'bad'];
  if (!p.isPublished) return ['draft', 'warn'];
  if (p.comingSoon) return ['coming soon', 'warn'];
  if (p.publishAt && new Date(p.publishAt) > new Date()) return ['scheduled', 'warn'];
  if (p.unpublishAt && new Date(p.unpublishAt) <= new Date()) return ['ended', 'bad'];
  return ['live', ''];
}

export function ProductList() {
  const [tab, setTab] = useState('all');
  const [page, setPage] = useState(1);
  const [qs, setQs] = useState('');
  const [del, setDel] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const q = useDebounced(qs);
  const r = useAdm('products.list', { status: tab, page, q: q || undefined });

  async function act(op, id, ok) {
    setErr('');
    setMsg('');
    try { await adm(op, { id }); setMsg(ok); setDel(''); r.reload(); } catch (e) { setErr(e.message); }
  }

  return (
    <div className='acct-stack'>
      <div className='adm-bar'>
        {TABS.map((t) => <button key={t} type='button' className={'btn small' + (tab === t ? ' pink' : '')} aria-pressed={tab === t} onClick={() => { setTab(t); setPage(1); }}>{t}</button>)}
        <input className='adm-mini' value={qs} onChange={(e) => { setQs(e.target.value); setPage(1); }} placeholder='search name or slug' aria-label='Search products' maxLength={60} />
        <a className='btn small pink' href='#/admin/products/new'>new set</a>
      </div>
      <Msg ok={msg} err={err} />
      <Load r={r}>
        {r.data && (
          <>
            {r.data.rows.length === 0 && <div className='acct-card'><p>Nothing here yet, excuze moi.</p></div>}
            {r.data.rows.length > 0 && (
              <div className='adm-scroll'>
                <table className='adm-table'>
                  <thead><tr><th>set</th><th>collection</th><th>price</th><th>stock</th><th>status</th><th>actions</th></tr></thead>
                  <tbody>
                    {r.data.rows.map((p) => {
                      const st = statusOf(p, tab);
                      return (
                        <tr key={p.id}>
                          <td className='adm-prod'>{p.image ? <img src={imgUrl(p.image)} alt='' /> : <span className='adm-ph' />}<span><a href={'#/admin/products/' + p.id}><b>{p.name}</b></a><br /><small>{p.slug}</small></span></td>
                          <td>{p.collection}</td>
                          <td>{rupee(p.pricePaise)}</td>
                          <td className={p.stock <= 0 ? 'adm-red' : ''}>{p.stock}</td>
                          <td><Tone tone={st[1]}>{st[0]}</Tone></td>
                          <td>
                            {tab === 'deleted' ? (
                              <button type='button' className='btn small' onClick={() => act('products.restore', p.id, 'Restored (still a draft).')}>restore</button>
                            ) : del === p.id ? (
                              <span className='acct-actions'>Delete?<button type='button' className='btn small pink' onClick={() => act('products.delete', p.id, 'Moved to deleted.')}>yes</button><button type='button' className='btn small' onClick={() => setDel('')}>no</button></span>
                            ) : (
                              <span className='acct-actions'>
                                <a className='btn small' href={'#/admin/products/' + p.id}>edit</a>
                                <button type='button' className='btn small' onClick={() => act('products.duplicate', p.id, 'Duplicated as a draft.')}>duplicate</button>
                                <button type='button' className='btn small' onClick={() => setDel(p.id)}>delete</button>
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
            <Pager page={page} total={r.data.total} size={r.data.pageSize} onPage={setPage} />
          </>
        )}
      </Load>
    </div>
  );
}

export function ProductForm({ id }) {
  const isNew = id === 'new';
  const cols = useAdm('collections.list', {});
  const pr = useAdm('products.get', { id }, isNew);
  const [f, setF] = useState(EMPTY);
  const [vars, setVars] = useState([]);
  const [imgs, setImgs] = useState([]);
  const [ready, setReady] = useState(isNew);
  const [drag, setDrag] = useState(-1);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const set = (k, v) => setF((cur) => ({ ...cur, [k]: v }));

  useEffect(() => {
    if (isNew || !pr.data || ready) return;
    const p = pr.data.product;
    setF({
      name: p.name || '', slug: p.slug || '', description: p.description || '', collectionId: p.collection_id || '', shape: p.shape || '', length: p.length || '', finish: p.finish || '',
      colorHex: p.color_hex || '#ff2e93', tag: p.tag || '', priceInr: String(p.base_price_paise / 100), compareAtInr: p.compare_at_price_paise ? String(p.compare_at_price_paise / 100) : '',
      hsnCode: p.hsn_code || '', gstRate: String(p.gst_rate_percent), weightGrams: String(p.weight_grams), isPublished: p.is_published, comingSoon: p.coming_soon,
      publishAt: fromIso(p.publish_at), unpublishAt: fromIso(p.unpublish_at),
    });
    setVars(pr.data.variants.map((v) => ({ id: v.id, size: v.size, sku: v.sku, stock: v.stock_qty, reserved: v.reserved_qty, lowStockThreshold: String(v.low_stock_threshold), priceOverrideInr: v.price_override_paise == null ? '' : String(v.price_override_paise / 100) })));
    setImgs(pr.data.images.map((i) => ({ id: i.id, storagePath: i.storage_path, alt: i.alt || '', isHover: i.is_hover_image, url: imgUrl(i.storage_path) })));
    setReady(true);
  }, [pr.data]);

  const setVar = (i, k, v) => setVars((cur) => cur.map((x, n) => (n === i ? { ...x, [k]: v } : x)));
  const addSize = (s) => { if (s) setVars((cur) => [...cur, { size: s, sku: '', stockQty: '0', lowStockThreshold: '5', priceOverrideInr: '' }]); };
  const setImg = (i, k, v) => setImgs((cur) => cur.map((x, n) => (n === i ? { ...x, [k]: v } : x)));
  const move = (from, to) => setImgs((cur) => { if (to < 0 || to >= cur.length || from === to) return cur; const c = [...cur]; const [x] = c.splice(from, 1); c.splice(to, 0, x); return c; });

  async function onFiles(e) {
    const files = [...e.target.files];
    e.target.value = '';
    setErr('');
    for (const file of files) {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) { setErr('Only jpg, png or webp photos.'); continue; }
      if (file.size > 3 * 1024 * 1024) { setErr(file.name + ' is over 3 MB.'); continue; }
      try {
        const s = await adm('uploads.sign', { contentType: file.type, size: file.size });
        const { error } = await supabase.storage.from('product-images').uploadToSignedUrl(s.path, s.token, file);
        if (error) throw error;
        setImgs((cur) => (cur.length >= 8 ? cur : [...cur, { storagePath: s.path, alt: '', isHover: false, url: s.publicUrl }]));
      } catch (x) { setErr(x.message || 'Upload failed.'); }
    }
  }

  async function save(e) {
    e.preventDefault();
    setErr('');
    if (f.name.trim().length < 2) return setErr('Give the set a name.');
    if (!(Number(f.priceInr) >= 1)) return setErr('Enter a price.');
    if (!vars.length) return setErr('Add at least one size.');
    if (vars.some((v) => v.sku.trim().length < 2)) return setErr('Every size needs a SKU.');
    setBusy(true);
    try {
      await adm('products.save', {
        id: isNew ? undefined : id,
        name: f.name.trim(), slug: f.slug.trim() || undefined, description: f.description, collectionId: f.collectionId || null,
        shape: f.shape, length: f.length, finish: f.finish, colorHex: f.colorHex || null, tag: f.tag,
        priceInr: Number(f.priceInr), compareAtInr: f.compareAtInr ? Number(f.compareAtInr) : null, hsnCode: f.hsnCode,
        gstRate: Number(f.gstRate), weightGrams: Number(f.weightGrams), isPublished: f.isPublished, comingSoon: f.comingSoon,
        publishAt: toIso(f.publishAt), unpublishAt: toIso(f.unpublishAt),
        variants: vars.map((v) => ({ id: v.id, size: v.size, sku: v.sku.trim(), stockQty: v.id ? undefined : Number(v.stockQty || 0), lowStockThreshold: Number(v.lowStockThreshold || 5), priceOverrideInr: v.priceOverrideInr === '' ? null : Number(v.priceOverrideInr) })),
        images: imgs.map((i) => ({ id: i.id, storagePath: i.storagePath, alt: i.alt, isHover: i.isHover })),
      });
      window.location.hash = '#/admin/products';
    } catch (x) { setErr(x.message); }
    setBusy(false);
  }

  if (!isNew && !ready) return <Load r={pr}><p className='auth-sub'>loading...</p></Load>;
  const free = SIZES.filter((s) => !vars.some((v) => v.size === s));
  const cover = imgs[0];

  return (
    <form className='acct-stack' onSubmit={save} noValidate>
      <p><a href='#/admin/products'>← all sets</a></p>
      <div className='adm-split'>
        <div className='acct-stack'>
          <div className='acct-card acct-wide'>
            <p className='micro'>details</p>
            <div className='adm-form'>
              <label className='auth-f'>name<input value={f.name} onChange={(e) => set('name', e.target.value)} maxLength={120} /></label>
              <label className='auth-f'>web address (optional)<input value={f.slug} onChange={(e) => set('slug', e.target.value.toLowerCase())} maxLength={60} placeholder='made from the name' /></label>
              <label className='auth-f adm-wide'>description<textarea rows={3} value={f.description} onChange={(e) => set('description', e.target.value)} maxLength={2000} /></label>
              <label className='auth-f'>collection<select value={f.collectionId} onChange={(e) => set('collectionId', e.target.value)}><option value=''>none</option>{cols.data && cols.data.rows.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
              <label className='auth-f'>tag (like NEW)<input value={f.tag} onChange={(e) => set('tag', e.target.value)} maxLength={30} /></label>
              <label className='auth-f'>shape<input value={f.shape} onChange={(e) => set('shape', e.target.value)} maxLength={40} /></label>
              <label className='auth-f'>length<input value={f.length} onChange={(e) => set('length', e.target.value)} maxLength={40} /></label>
              <label className='auth-f'>finish<input value={f.finish} onChange={(e) => set('finish', e.target.value)} maxLength={40} /></label>
              <label className='auth-f'>colour<input type='color' value={f.colorHex} onChange={(e) => set('colorHex', e.target.value)} /></label>
            </div>
          </div>

          <div className='acct-card acct-wide'>
            <p className='micro'>price and tax</p>
            <div className='adm-form'>
              <label className='auth-f'>price (₹, GST included)<input type='number' min='1' step='0.01' value={f.priceInr} onChange={(e) => set('priceInr', e.target.value)} /></label>
              <label className='auth-f'>compare-at price (₹)<input type='number' min='0' step='0.01' value={f.compareAtInr} onChange={(e) => set('compareAtInr', e.target.value)} /></label>
              <label className='auth-f'>HSN code<input value={f.hsnCode} onChange={(e) => set('hsnCode', e.target.value)} maxLength={10} /></label>
              <label className='auth-f'>GST rate (%)<input type='number' min='0' max='28' step='0.5' value={f.gstRate} onChange={(e) => set('gstRate', e.target.value)} /></label>
              <label className='auth-f'>weight (grams)<input type='number' min='1' value={f.weightGrams} onChange={(e) => set('weightGrams', e.target.value)} /></label>
            </div>
          </div>

          <div className='acct-card acct-wide'>
            <p className='micro'>sizes, SKUs and stock</p>
            <div className='adm-scroll'>
              <table className='adm-table'>
                <thead><tr><th>size</th><th>SKU</th><th>stock</th><th>low-stock alert at</th><th>price override (₹)</th></tr></thead>
                <tbody>
                  {vars.map((v, i) => (
                    <tr key={v.id || v.size}>
                      <td><b>{v.size}</b></td>
                      <td><input className='adm-mini' value={v.sku} onChange={(e) => setVar(i, 'sku', e.target.value)} aria-label={'SKU for ' + v.size} maxLength={40} /></td>
                      <td>{v.id ? <span>{v.stock} <small>({v.reserved} held)</small> <a href='#/admin/inventory'>adjust</a></span> : <input className='adm-mini' type='number' min='0' value={v.stockQty} onChange={(e) => setVar(i, 'stockQty', e.target.value)} aria-label={'Starting stock for ' + v.size} />}</td>
                      <td><input className='adm-mini' type='number' min='0' value={v.lowStockThreshold} onChange={(e) => setVar(i, 'lowStockThreshold', e.target.value)} aria-label={'Low stock level for ' + v.size} /></td>
                      <td><input className='adm-mini' type='number' min='0' step='0.01' value={v.priceOverrideInr} onChange={(e) => setVar(i, 'priceOverrideInr', e.target.value)} aria-label={'Price override for ' + v.size} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {free.length > 0 && <label className='auth-f'>add a size<select value='' onChange={(e) => addSize(e.target.value)}><option value=''>choose...</option>{free.map((s) => <option key={s} value={s}>{s}</option>)}</select></label>}
          </div>

          <div className='acct-card acct-wide'>
            <p className='micro'>photos (jpg, png or webp, up to 3 MB, max 8)</p>
            <input type='file' accept='image/jpeg,image/png,image/webp' multiple onChange={onFiles} aria-label='Upload photos' />
            <ul className='adm-imgs'>
              {imgs.map((im, i) => (
                <li key={im.storagePath} draggable onDragStart={() => setDrag(i)} onDragOver={(e) => e.preventDefault()} onDrop={() => { move(drag, i); setDrag(-1); }}>
                  <img src={im.url} alt={im.alt || 'photo ' + (i + 1)} />
                  <input className='adm-mini' value={im.alt} onChange={(e) => setImg(i, 'alt', e.target.value)} placeholder='describe the photo' aria-label={'Alt text for photo ' + (i + 1)} maxLength={200} />
                  <label className='auth-check'><input type='radio' name='hover' checked={im.isHover} onChange={() => setImgs((cur) => cur.map((x, n) => ({ ...x, isHover: n === i })))} /> hover photo</label>
                  <span className='acct-actions'>
                    <button type='button' className='btn small' onClick={() => move(i, i - 1)} disabled={i === 0} aria-label='Move earlier'>↑</button>
                    <button type='button' className='btn small' onClick={() => move(i, i + 1)} disabled={i === imgs.length - 1} aria-label='Move later'>↓</button>
                    <button type='button' className='btn small' onClick={() => setImgs((cur) => cur.filter((_, n) => n !== i))}>remove</button>
                  </span>
                </li>
              ))}
            </ul>
            <p className='auth-sub'>Drag to reorder, or use the arrows. The first photo is the cover.</p>
          </div>

          <div className='acct-card acct-wide'>
            <p className='micro'>visibility</p>
            <label className='auth-check'><input type='checkbox' checked={f.isPublished} onChange={(e) => set('isPublished', e.target.checked)} /> published</label>
            <label className='auth-check'><input type='checkbox' checked={f.comingSoon} onChange={(e) => set('comingSoon', e.target.checked)} /> show as coming soon</label>
            <div className='adm-form'>
              <label className='auth-f'>goes live at (India time)<input type='datetime-local' value={f.publishAt} onChange={(e) => set('publishAt', e.target.value)} /></label>
              <label className='auth-f'>hidden from (India time)<input type='datetime-local' value={f.unpublishAt} onChange={(e) => set('unpublishAt', e.target.value)} /></label>
            </div>
          </div>
          <Msg ok='' err={err} />
          <div className='acct-actions'>
            <button className='btn pink' disabled={busy}>{isNew ? 'create set' : 'save changes'}</button>
            <a className='btn' href='#/admin/products'>cancel</a>
          </div>
        </div>

        <aside className='adm-preview' aria-label='Live preview'>
          <p className='micro'>live preview</p>
          <div className='adm-card-prev'>
            <div className='adm-prev-art' style={{ background: f.colorHex || '#eee' }}>{cover ? <img src={cover.url} alt='' /> : null}{f.tag && <i>{f.tag}</i>}</div>
            <b>{f.name || 'Set name'}</b>
            <small>{[f.shape, f.length, f.finish].filter(Boolean).join(' · ') || 'shape · length · finish'}</small>
            <span>{f.priceInr ? '₹' + Number(f.priceInr).toLocaleString('en-IN') : '₹ price'}{f.compareAtInr ? <s> ₹{f.compareAtInr}</s> : null}</span>
            <span className='auth-sub'>{vars.map((v) => v.size).join(' ') || 'no sizes yet'}</span>
          </div>
        </aside>
      </div>
    </form>
  );
}
