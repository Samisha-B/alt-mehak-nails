import { useCallback, useEffect, useRef, useState } from 'react';
import { UNIVERSE_ITEMS } from './media.js';
import { Deco } from './Y2K.jsx';
import Clip from './Clip.jsx';

// Frame proportions per photo (width / height). Tall ones read as the featured pieces.
const RATIO = { grwm: '5 / 6', outfit: '2 / 3', portrait: '5 / 8', bts: '10 / 9', nails: '2 / 3', dump: '5 / 7', fit: '10 / 9' };
// Per-photo crop focus, e.g. { portrait: '50% 20%' }. Default is centred.
const FOCUS = {};
// At most three small Y2K details, by tile index.
const TILE_DECO = {
  0: { kind: 'cursor', cls: 'tr w-s', r: '-6deg' },
  2: { kind: 'digicam', cls: 'tr w-m', r: '8deg' },
  4: { kind: 'heart', cls: 'br w-s', r: '-8deg' },
};

const tall = (r) => {
  const [w, h] = (r || '1 / 1').split('/').map(Number);
  return h / w;
};

function useCols() {
  const get = () => (window.matchMedia('(max-width: 560px)').matches ? 1 : window.matchMedia('(max-width: 960px)').matches ? 2 : 3);
  const [c, setC] = useState(get);
  useEffect(() => {
    const f = () => setC(get());
    window.addEventListener('resize', f);
    return () => window.removeEventListener('resize', f);
  }, []);
  return c;
}

// Masonry: each photo goes to the currently shortest column, so columns stay balanced and the order reads left to right.
function split(items, cols) {
  const out = Array.from({ length: cols }, () => ({ h: 0, list: [] }));
  items.forEach((t, i) => {
    const col = out.reduce((a, b) => (b.h < a.h ? b : a));
    col.list.push({ t, i });
    col.h += tall(RATIO[t.id]) + 0.25;
  });
  return out.map((c) => c.list);
}

function Tile({ t, i, onOpen }) {
  const d = TILE_DECO[i];
  return (
    <figure className="tile">
      <div className="polaroid">
        <button type="button" className="pol-btn" onClick={(e) => onOpen(i, e.currentTarget)} aria-label={`Open larger view: ${t.caption}`}>
          <span className="pol-img" style={{ aspectRatio: RATIO[t.id] || '4 / 5', '--focus': FOCUS[t.id] || '50% 50%' }}>
            {t.clip ? (
              <Clip src={t.clip} poster={t.src} />
            ) : t.src ? (
              <img src={t.src} alt="" loading="lazy" draggable="false" />
            ) : (
              <span className="ph" aria-hidden="true">
                <span className="rec">● REC</span>
                <span className="ph-label">{t.label}</span>
              </span>
            )}
            {t.clip && <span className="play-badge" aria-hidden="true">▶</span>}
          </span>
        </button>
        <figcaption className="pol-cap">{t.caption}</figcaption>
        {t.sticker && <span className="sticker">{t.sticker}</span>}
        {d && <Deco kind={d.kind} className={d.cls} r={d.r} depth={10} />}
      </div>
    </figure>
  );
}

function Lightbox({ items, index, onClose, onNav }) {
  const t = items[index];
  const closeRef = useRef(null);
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    if (closeRef.current) closeRef.current.focus();
    const key = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') onNav(1);
      if (e.key === 'ArrowLeft') onNav(-1);
    };
    window.addEventListener('keydown', key);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', key);
    };
  }, [onClose, onNav]);
  return (
    <div className="lb" role="dialog" aria-modal="true" aria-label={t.caption} onClick={onClose}>
      <div className="lb-card" onClick={(e) => e.stopPropagation()}>
        <button ref={closeRef} type="button" className="lb-x" aria-label="Close" onClick={onClose}>×</button>
        <div className="lb-media">
          {t.clip ? (
            <video src={t.clip} poster={t.src || undefined} controls muted loop playsInline autoPlay />
          ) : t.src ? (
            <img src={t.src} alt={t.caption} />
          ) : (
            <div className="ph lb-ph" role="img" aria-label={t.caption}><span className="ph-label">{t.label}</span></div>
          )}
        </div>
        <div className="lb-cap">
          <span>{t.caption}</span>
          {t.href && <a className="btn small pink" href={t.href} target="_blank" rel="noopener noreferrer">Open original</a>}
        </div>
        <button type="button" className="lb-nav prev" aria-label="Previous photo" onClick={() => onNav(-1)}>‹</button>
        <button type="button" className="lb-nav next" aria-label="Next photo" onClick={() => onNav(1)}>›</button>
      </div>
    </div>
  );
}

export default function Universe() {
  const cols = useCols();
  const [open, setOpen] = useState(null);
  const trigger = useRef(null);
  const n = UNIVERSE_ITEMS.length;

  const onOpen = (i, el) => {
    trigger.current = el;
    setOpen(i);
  };
  const onClose = useCallback(() => {
    setOpen(null);
    if (trigger.current) trigger.current.focus();
  }, []);
  const onNav = useCallback((k) => setOpen((o) => (o === null ? o : (o + k + n) % n)), [n]);

  const columns = split(UNIVERSE_ITEMS, cols);

  return (
    <section id="universe" className="section dark">
      <p className="eyebrow">/ the alt mehak universe</p>
      <h2 className="h2">her little <span className="hl">corner</span> of the internet</h2>
      <p className="lead serif">
        GRWMs, outfit checks, flash-lit portraits and nail moments. A photo dump from a modern Y2K girlie with a digital camera and a lot of opinions.
      </p>
      <div className="gallery" style={{ '--cols': cols }}>
        {columns.map((col, c) => (
          <div className="g-col" key={c}>
            {col.map(({ t, i }) => <Tile key={t.id} t={t} i={i} onOpen={onOpen} />)}
          </div>
        ))}
      </div>
      <p className="fine">Fan-made concept inspired by Alt Mehak's public-facing aesthetic. Not an official store and not endorsed by her.</p>
      {open !== null && <Lightbox items={UNIVERSE_ITEMS} index={open} onClose={onClose} onNav={onNav} />}
    </section>
  );
}
