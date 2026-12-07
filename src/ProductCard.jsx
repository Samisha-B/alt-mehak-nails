import ProductArt from './ProductArt.jsx';
import { PRODUCT_IMAGES } from './media.js';
import { getCollection } from './catalog.js';

export function ProductMedia({ p }) {
  const imgs = PRODUCT_IMAGES[p.id];
  if (imgs && imgs.length) {
    return (
      <div className="media">
        <img className="layer a" src={imgs[0]} alt={p.name} loading="lazy" />
        <img className="layer b" src={imgs[1] || imgs[0]} alt="" loading="lazy" />
      </div>
    );
  }
  const art = { color: p.color, shape: p.shape, length: p.length, finish: p.finish };
  return (
    <div className="media">
      <div className="layer a"><ProductArt {...art} variant={0} /></div>
      <div className="layer b"><ProductArt {...art} variant={1} /></div>
    </div>
  );
}

export default function ProductCard({ p, onQuick, i = 0, showCollection = false }) {
  const col = showCollection ? getCollection(p.collection) : null;
  return (
    <article className="card reveal" style={{ '--d': `${(i % 3) * 80}ms` }}>
      <button className="media-wrap media-btn" onClick={() => onQuick(p)} aria-label={`Quick view ${p.name}`}>
        {p.tag && <span className="sticker">{p.tag}</span>}
        <ProductMedia p={p} />
      </button>
      <div className="card-body">
        {col && <p className="coll-tag">{col.name}</p>}
        <h3>{p.name}</h3>
        <p className="desc">{p.description}</p>
        <p className="spec">{p.shape} · {p.length} · {p.finish}</p>
        <div className="buy">
          <span className="price">₹{p.price}</span>
          <button className="btn small" onClick={() => onQuick(p)} disabled={!p.available}>
            {p.available ? 'Choose size' : 'Sold out'}
          </button>
        </div>
      </div>
    </article>
  );
}
