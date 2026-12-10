import { useCallback, useEffect, useRef, useState } from 'react';
import { UNIVERSE_ITEMS, UNIVERSE_EXTRA } from './media.js';
import Clip from './Clip.jsx';
import Sticker from './Stickers.jsx';

// Each board photo has a fixed slot (see y2k2.css .yx-s-*), a tape colour, a tilt and at most two stickers.
// Stickers sit on frame corners only, so faces stay clear. Every sticker is an original Y2K.jsx object.
const META = {
  grwm: { rot: -2.2, tape: 'pink', stk: [['star', 'tr', 44], ['sparkle', 'bl', 40]] },
  outfit: { rot: 1.8, tape: 'aqua', stk: [['ipod', 'tl', 44]] },
  portrait: { rot: -1.2, tape: 'pink', stk: [['digicam', 'br', 84]] },
  bts: { rot: 1.4, tape: 'blue', stk: [['cd', 'tr', 66]] },
  nails: { rot: -1.8, tape: 'pink', stk: [['heart', 'tr', 42], ['sparkle', 'bl', 38]] },
  dump: { rot: 2, tape: 'aqua', stk: [['cursor', 'tl', 36]] },
  fit: { rot: -1.2, tape: 'blue', stk: [['flip', 'br', 46]] },
};
const EXTRA_ROT = [-2, 1.5, -1, 2, -1.5];
const EXTRA_TAPE = ['pink', 'aqua', 'blue'];
const ALL = [...UNIVERSE_ITEMS, ...UNIVERSE_EXTRA];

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
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', key); };
  }, [onClose, onNav]);
  return (
    <div className='lb' role='dialog' aria-modal='true' aria-label={t.caption} onClick={onClose}>
      <div className='lb-card' onClick={(e) => e.stopPropagation()}>
        <button ref={closeRef} type='button' className='lb-x' aria-label='Close' onClick={onClose}>×</button>
        <div className='lb-media'>
          {t.clip ? <video src={t.clip} poster={t.src || undefined} controls muted loop playsInline autoPlay /> : t.src ? <img src={t.src} alt={t.caption} /> : <div className='yx-ph lb-ph'>{t.label}</div>}
        </div>
        <div className='lb-cap'>
          <span>{t.caption}</span>
          {t.href && <a className='btn small pink' href={t.href} target='_blank' rel='noopener noreferrer'>Open original</a>}
        </div>
        <button type='button' className='lb-nav prev' aria-label='Previous photo' onClick={() => onNav(-1)}>‹</button>
        <button type='button' className='lb-nav next' aria-label='Next photo' onClick={() => onNav(1)}>›</button>
      </div>
    </div>
  );
}

function Photo({ t, i, onOpen }) {
  return (
    <>
      <span className='yx-tape' aria-hidden='true' />
      <button type='button' className='yx-photo' onClick={(e) => onOpen(i, e.currentTarget)} aria-label={'Open larger view: ' + t.caption}>
        {t.clip ? <Clip src={t.clip} poster={t.src} /> : t.src ? <img src={t.src} alt='' loading='lazy' draggable='false' /> : <span className='yx-ph'>{t.label}</span>}
        {t.clip && <span className='yx-play small' aria-hidden='true'>▶</span>}
        {t.sticker && <span className='yx-pill'>{t.sticker}</span>}
      </button>
      <figcaption className='yx-cap'>{t.caption}</figcaption>
    </>
  );
}

export default function Scrapbook() {
  const [open, setOpen] = useState(null);
  const trigger = useRef(null);
  const n = ALL.length;
  const onOpen = (i, el) => { trigger.current = el; setOpen(i); };
  const onClose = useCallback(() => { setOpen(null); if (trigger.current) trigger.current.focus(); }, []);
  const onNav = useCallback((k) => setOpen((o) => (o === null ? o : (o + k + n) % n)), [n]);

  return (
    <section id='universe' className='section yx-scrap'>
      <p className='eyebrow'>/ the alt mehak universe</p>
      <h2 className='h2'>her little <span className='hl'>corner</span> of the internet</h2>
      <p className='lead serif'>GRWMs, outfit checks, flash-lit portraits and nail moments. A photo dump from a modern Y2K girlie with a digital camera and a lot of opinions.</p>

      <div className='yx-board'>
        <p className='yx-label l-a'>✦ my little corner ♡</p>
        <p className='yx-label l-b'>↓ nails of the week</p>
        <p className='yx-label l-c'>no filter, just flash ⚡</p>

        {UNIVERSE_ITEMS.map((t, i) => {
          const m = META[t.id] || { rot: 0, stk: [] };
          return (
            <figure key={t.id} className={'yx-pic yx-s-' + t.id} style={{ '--rot': m.rot + 'deg', '--tp': 'var(--tape-' + m.tape + ')' }}>
              <div className='yx-paper'>
                <Photo t={t} i={i} onOpen={onOpen} />
              </div>
              {m.stk.map(([k, p, w]) => <Sticker key={k + p} kind={k} className={'at-' + p} r={p === 'tl' || p === 'br' ? -10 : 10} w={w} delay={i * 0.3} />)}
            </figure>
          );
        })}

        <aside className='yx-top8 window'>
          <div className='titlebar'>my_top_8.txt</div>
          <ol>
            <li>pink, obviously</li><li>chrome everything</li><li>lip gloss (sticky)</li><li>flip phones</li>
            <li>flash photos</li><li>butterfly clips</li><li>press-ons, duh</li><li>you, visiting ♡</li>
          </ol>
        </aside>
      </div>

      {UNIVERSE_EXTRA.length > 0 && (
        <>
          <p className='yx-label yx-album'>✦ more from the album ✦</p>
          <div className='yx-extras'>
            {UNIVERSE_EXTRA.map((t, k) => (
              <figure key={t.id} className='yx-pic yx-ex' style={{ '--rot': EXTRA_ROT[k % EXTRA_ROT.length] + 'deg', '--tp': 'var(--tape-' + EXTRA_TAPE[k % EXTRA_TAPE.length] + ')' }}>
                <div className='yx-paper'>
                  <Photo t={t} i={UNIVERSE_ITEMS.length + k} onOpen={onOpen} />
                </div>
              </figure>
            ))}
          </div>
        </>
      )}

      <p className='fine'>Fan-made concept inspired by Alt Mehak's public-facing aesthetic. Not an official store and not endorsed by her.</p>
      {open !== null && <Lightbox items={ALL} index={open} onClose={onClose} onNav={onNav} />}
    </section>
  );
}
