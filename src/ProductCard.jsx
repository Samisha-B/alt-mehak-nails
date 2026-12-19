import ProductArt from './ProductArt.jsx';
import { PRODUCT_IMAGES } from './media.js';
import { useCatalog } from './lib/catalog.jsx';
import { useWishlist } from './lib/wishlist.jsx';
import { Deco, DECO_KINDS } from './Y2K.jsx';

export function ProductMedia({ p }) {
  // photos uploaded in admin come first, then the older bundled images, then the drawn art
  const ph = p.photos;
  if (ph) {
    return (
      <div className='media'>
        <img className='layer a' src={ph.main} alt={ph.alt || p.name} loading='lazy' />
        <img className='layer b' src={ph.hover} alt='' loading='lazy' />
      </div>
    );
  }
  const imgs = PRODUCT_IMAGES[p.id];
  if (imgs && imgs.length) {
    return (
      <div className='media'>
        <img className='layer a' src={imgs[0]} alt={p.name} loading='lazy' />
        <img className='layer b' src={imgs[1] || imgs[0]} alt='' loading='lazy' />
      </div>
    );
  }
  const art = { color: p.color, shape: p.shape, length: p.length, finish: p.finish };
  return (
    <div className='media'>
      <div className='layer a'><ProductArt {...art} variant={0} /></div>
      <div className='layer b'><ProductArt {...art} variant={1} /></div>
    </div>
  );
}

export default function ProductCard({ p, onQuick, i = 0, showCollection = false }) {
  const { getCollection } = useCatalog();
  const wish = useWishlist();
  const col = showCollection ? getCollection(p.collection) : null;
  // Rhythm: clean card, expressive card with an object, card with a tiny pixel sticker.
  const slot = i % 3;
  const kind = slot === 1 ? DECO_KINDS[Math.floor(i / 3) % DECO_KINDS.length] : null;
  const mini = slot === 2 ? (i % 2 ? 'heart' : 'star') : null;
  const hearted = Boolean(p.uuid && wish.has(p.uuid));
  return (
    <article className='card reveal' style={{ '--d': `${slot * 80}ms` }}>
      {kind && <Deco kind={kind} className={`tr w-m ${i % 2 ? 'alt' : ''}`} r={i % 2 ? '10deg' : '-8deg'} depth={14} />}
      {mini && <Deco kind={mini} className='tr w-s' r='6deg' depth={10} />}
      <button className='media-wrap media-btn' onClick={() => onQuick(p)} aria-label={`Quick view ${p.name}`}>
        {p.tag && <span className='sticker'>{p.tag}</span>}
        <ProductMedia p={p} />
      </button>
      <div className='card-body'>
        {col && <p className='coll-tag'>{col.name}</p>}
        <h3>{p.name}</h3>
        <p className='desc'>{p.description}</p>
        <p className='spec'>{p.shape} · {p.length} · {p.finish}</p>
        <div className='buy'>
          <span className='price'>₹{p.price}</span>
          <span className='buy-actions'>
            {wish.enabled && p.uuid && (
              <button
                className={`wish-btn ${hearted ? 'on' : ''}`}
                onClick={() => wish.toggle(p.uuid)}
                aria-pressed={hearted}
                aria-label={hearted ? `Remove ${p.name} from wishlist` : `Add ${p.name} to wishlist`}
              >
                {hearted ? '♥' : '♡'}
              </button>
            )}
            <button className='btn small' onClick={() => onQuick(p)} disabled={!p.available}>
              {p.comingSoon ? 'Coming soon' : p.available ? 'Choose size' : 'Sold out'}
            </button>
          </span>
        </div>
      </div>
    </article>
  );
}
