import { COLLECTIONS, productsIn } from './catalog.js';
import { COLLECTION_COVERS } from './media.js';

export default function Collections() {
  return (
    <section id="collections" className="section shop">
      <p className="eyebrow reveal">/ collection discovery</p>
      <h2 className="h2 reveal">shop the collections</h2>
      <p className="lead reveal">Six little worlds of press-ons. Pick your mood and dive in.</p>
      <div className="colls">
        {COLLECTIONS.map((c, i) => {
          const n = productsIn(c.id).length;
          const cover = COLLECTION_COVERS[c.id];
          return (
            <a key={c.id} href={`#/c/${c.id}`} className={`coll tone-${c.tone} k${i + 1} reveal`} style={{ '--d': `${(i % 3) * 90}ms` }}>
              <div className="coll-art" aria-hidden="true">
                {cover ? <img src={cover} alt="" loading="lazy" /> : <span className="glyph">{c.glyph}</span>}
              </div>
              <div className="coll-info">
                <span className="micro">{String(i + 1).padStart(2, '0')} / {n ? `${n} ${n === 1 ? 'set' : 'sets'}` : 'dropping soon'}</span>
                <h3>{c.name}</h3>
                <p>{c.blurb}</p>
                <span className="coll-cta">Explore collection →</span>
              </div>
            </a>
          );
        })}
      </div>
      <a className="btn shop-cta" href="#/shop">Shop all sets</a>
    </section>
  );
}
