import { useEffect, useState } from 'react';
import { ProductMedia } from './ProductCard.jsx';
import { track } from './lib/track.js';

// size saved from the customer dashboard (my nail sizes -> use this size)
function preferredSize(p) {
  try {
    const s = localStorage.getItem('an_pref_size');
    if (!s || !p.sizes.includes(s)) return null;
    const ok = p.variants && p.variants[s] ? p.variants[s].inStock : p.available;
    return ok ? s : null;
  } catch (e) {
    return null;
  }
}

export default function QuickView({ p, onClose, onAdd }) {
  const [size, setSize] = useState(() => preferredSize(p));

  useEffect(() => {
    track('view_product', { productId: p.id });
  }, [p.id]);

  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', k);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  const stock = (s) => (p.variants && p.variants[s] ? p.variants[s] : { inStock: p.available, low: false });
  const canBuy = Boolean(size && p.available && stock(size).inStock);
  const status = p.comingSoon ? 'Coming soon' : p.available ? 'Available' : 'Sold out';

  return (
    <div className='qv-back' onClick={onClose}>
      <div className='qv' role='dialog' aria-modal='true' aria-label={p.name} onClick={(e) => e.stopPropagation()}>
        <button className='qv-close' onClick={onClose} aria-label='Close' autoFocus>×</button>
        <div className='qv-media'><ProductMedia p={p} /></div>
        <div className='qv-body'>
          <p className='micro'>quick view</p>
          <h3>{p.name}</h3>
          <p className='price'>₹{p.price}</p>
          <p>{p.description}</p>
          <dl className='specs'>
            <div><dt>Shape</dt><dd>{p.shape}</dd></div>
            <div><dt>Length</dt><dd>{p.length}</dd></div>
            <div><dt>Finish</dt><dd>{p.finish}</dd></div>
            <div><dt>Availability</dt><dd>{status}</dd></div>
          </dl>
          <p className='micro'>select size</p>
          <div className='sizes' role='group' aria-label='Size'>
            {p.sizes.map((s) => {
              const st = stock(s);
              return (
                <button
                  key={s}
                  className={`size-opt ${size === s ? 'on' : ''} ${st.inStock ? '' : 'out'}`}
                  aria-pressed={size === s}
                  disabled={!st.inStock}
                  title={st.inStock ? (st.low ? 'Only a few left' : undefined) : 'Sold out'}
                  onClick={() => setSize(s)}
                >
                  {s}
                  {st.inStock && st.low && <i className='size-low'>few left</i>}
                  {!st.inStock && <i className='size-low'>sold out</i>}
                </button>
              );
            })}
          </div>
          <p className='note'>
            Not sure?{' '}
            <a href='#size' onClick={onClose}>Find your size</a>. XXS and XL are available for selected styles only.
          </p>
          <button className='btn big-btn' disabled={!canBuy} onClick={() => onAdd(p, size)}>
            {size ? `Add to cart — ${size}` : 'Pick a size'}
          </button>
        </div>
      </div>
    </div>
  );
}
