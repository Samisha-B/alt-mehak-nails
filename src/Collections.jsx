import { COLLECTIONS } from './catalog.js';
import { COLLECTION_COVERS } from './media.js';
import { Deco } from './Y2K.jsx';
import './collections-editorial.css';

export default function Collections() {
  return (
    <section id="collections" className="section shop" aria-labelledby="collections-title">
      <header className="collection-heading">
        <p className="eyebrow">/ collection discovery</p>
        <h2 className="h2" id="collections-title">Shop the <span className="hl">Collections</span></h2>
        <p className="lead">Six little worlds of press-ons. Pick your mood and dive in.</p>
        <Deco kind="digicam" className="collection-camera" r="-8deg" depth={0} />
      </header>
      <div className="collection-grid">
        {COLLECTIONS.map((collection, index) => {
          const cover = COLLECTION_COVERS[collection.id];
          return (
            <a key={collection.id} href={`#/c/${collection.id}`} className="collection-tile">
              <div className={`collection-image tone-${collection.tone}`} aria-hidden="true">
                {cover ? <img src={cover} alt="" loading="lazy" decoding="async" /> : <span>{collection.glyph}</span>}
              </div>
              <div className="collection-copy">
                <span className="collection-number">{String(index + 1).padStart(2, '0')} / COLLECTION</span>
                <h3>{collection.name}</h3>
                <p>{collection.blurb}</p>
                <span className="collection-link">Explore collection <span aria-hidden="true">→</span></span>
              </div>
            </a>
          );
        })}
      </div>
      <div className="collection-footer">
        <a className="btn shop-cta" href="#/shop">Shop all sets</a>
        <Deco kind="cd" className="collection-disc" r="12deg" depth={0} />
      </div>
    </section>
  );
}
