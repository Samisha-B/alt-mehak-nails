import { UNIVERSE_ITEMS } from './media.js';

function Tile({ t, i }) {
  const inner = (
    <>
      {t.src ? (
        <img src={t.src} alt={t.caption} loading="lazy" />
      ) : (
        <div className="ph" role="img" aria-label={t.caption}>
          <span className="rec">● REC</span>
          <span className="ph-label">{t.label}</span>
        </div>
      )}
      {t.video && <span className="play-badge" aria-hidden="true">▶</span>}
    </>
  );
  return (
    <figure className={`tile t${i + 1} reveal`} style={{ '--rot': t.rot, '--d': `${i * 70}ms` }}>
      {t.href ? <a className="tile-link" href={t.href} target="_blank" rel="noopener noreferrer" aria-label={`Open: ${t.caption}`}>{inner}</a> : inner}
      {t.sticker && <span className="sticker">{t.sticker}</span>}
      <figcaption>{t.caption}</figcaption>
    </figure>
  );
}

export default function Universe() {
  return (
    <section id="universe" className="section dark">
      <p className="eyebrow reveal">/ the alt mehak universe</p>
      <h2 className="h2 reveal">her little corner of the internet</h2>
      <p className="lead serif reveal">
        GRWMs, outfit checks, flash-lit portraits and nail moments. A photo dump from a modern Y2K girlie with a digital camera and a lot of opinions.
      </p>
      <div className="scrap">
        {UNIVERSE_ITEMS.map((t, i) => <Tile key={t.id} t={t} i={i} />)}
      </div>
      <p className="fine">Fan-made concept inspired by Alt Mehak's public-facing aesthetic. Not an official store and not endorsed by her.</p>
    </section>
  );
}
