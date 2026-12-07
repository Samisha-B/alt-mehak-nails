import { UNIVERSE_ITEMS } from './media.js';
import { Deco } from './Y2K.jsx';
import Clip from './Clip.jsx';

// Index of the tile -> small Y2K object overlapping its edge.
const TILE_DECO = {
  0: { kind: 'cursor', cls: 'br w-s', r: '-6deg' },
  2: { kind: 'digicam', cls: 'bl w-m', r: '8deg' },
  4: { kind: 'heart', cls: 'bl w-s', r: '-8deg' },
  5: { kind: 'star', cls: 'tl w-s', r: '10deg' },
};

function Tile({ t, i }) {
  const d = TILE_DECO[i];
  const inner = (
    <>
      {t.clip ? (
        <Clip src={t.clip} poster={t.src} />
      ) : t.src ? (
        <img src={t.src} alt={t.caption} loading="lazy" />
      ) : (
        <div className="ph" role="img" aria-label={t.caption}>
          <span className="rec">● REC</span>
          <span className="ph-label">{t.label}</span>
        </div>
      )}
      {t.video && !t.clip && <span className="play-badge" aria-hidden="true">▶</span>}
    </>
  );
  return (
    <figure className={`tile t${i + 1} reveal`} style={{ '--rot': t.rot, '--d': `${i * 70}ms` }}>
      {t.href ? <a className="tile-link" href={t.href} target="_blank" rel="noopener noreferrer" aria-label={`Open: ${t.caption}`}>{inner}</a> : inner}
      {t.sticker && <span className="sticker">{t.sticker}</span>}
      <figcaption>{t.caption}</figcaption>
      {d && <Deco kind={d.kind} className={d.cls} r={d.r} depth={12} />}
    </figure>
  );
}

export default function Universe() {
  return (
    <section id="universe" className="section dark">
      <p className="eyebrow reveal">/ the alt mehak universe</p>
      <h2 className="h2 reveal">her little <span className="hl">corner</span> of the internet</h2>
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
