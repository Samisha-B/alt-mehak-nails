import { useEffect, useState } from 'react';
import { ProductMedia } from './ProductCard.jsx';

export default function QuickView({ p, onClose, onAdd }) {
  const [size, setSize] = useState(null);

  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', k);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  return (
    <div className="qv-back" onClick={onClose}>
      <div className="qv" role="dialog" aria-modal="true" aria-label={p.name} onClick={(e) => e.stopPropagation()}>
        <button className="qv-close" onClick={onClose} aria-label="Close" autoFocus>×</button>
        <div className="qv-media"><ProductMedia p={p} /></div>
        <div className="qv-body">
          <p className="micro">quick view</p>
          <h3>{p.name}</h3>
          <p className="price">₹{p.price}</p>
          <p>{p.description}</p>
          <dl className="specs">
            <div><dt>Shape</dt><dd>{p.shape}</dd></div>
            <div><dt>Length</dt><dd>{p.length}</dd></div>
            <div><dt>Finish</dt><dd>{p.finish}</dd></div>
            <div><dt>Availability</dt><dd>{p.available ? 'Available' : 'Sold out'}</dd></div>
          </dl>
          <p className="micro">select size</p>
          <div className="sizes" role="group" aria-label="Size">
            {p.sizes.map((s) => (
              <button key={s} className={`size-opt ${size === s ? 'on' : ''}`} aria-pressed={size === s} onClick={() => setSize(s)}>
                {s}
              </button>
            ))}
          </div>
          <p className="note">
            Not sure?{' '}
            <a href="#size" onClick={onClose}>Find your size</a>. XXS and XL are available for selected styles only.
          </p>
          <button className="btn big-btn" disabled={!size || !p.available} onClick={() => onAdd(p, size)}>
            {size ? `Add to cart — ${size}` : 'Pick a size'}
          </button>
        </div>
      </div>
    </div>
  );
}
