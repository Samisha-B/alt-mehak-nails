import { useCallback, useEffect, useRef, useState } from 'react';
import { REELS } from './media.js';
import { SOCIALS } from './site.js';
import Sticker from './Stickers.jsx';
import './reelcarousel.css';

const FALLBACK = ['GRWM', 'outfit check', 'nail reel', 'photo dump', 'behind the scenes', 'pov: press-ons'].map((title, i) => ({ id: 'f' + i, title }));

// One reel card. Only the centred (active) card plays its video; the others wait.
function Card({ reel, offset, onPick }) {
  const vid = useRef(null);
  const active = offset === 0;
  const ao = Math.abs(offset);
  useEffect(() => {
    const v = vid.current;
    if (!v) return;
    if (active) { const p = v.play(); if (p && p.catch) p.catch(() => {}); } else v.pause();
  }, [active]);
  const Tag = reel.href && active ? 'a' : 'div';
  const props = reel.href && active ? { href: reel.href, target: '_blank', rel: 'noopener noreferrer', 'aria-label': 'Open reel: ' + reel.title } : { role: 'button', tabIndex: active ? -1 : 0, 'aria-label': 'Show reel: ' + reel.title, onClick: onPick, onKeyDown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(); } } };
  return (
    <li className={'rc-item' + (active ? ' is-active' : '')} data-ao={ao > 3 ? 4 : ao} style={{ '--o': offset, '--ao': ao, '--sc': active ? 1.08 : 1, '--op': ao > 3 ? 0 : 1, '--pe': ao > 3 ? 'none' : 'auto' }}>
      <Tag className='rc-reel' {...props}>
        {reel.video ? (
          <video ref={vid} src={reel.video} poster={reel.thumb || undefined} muted loop playsInline preload={reel.thumb ? 'none' : 'metadata'} />
        ) : reel.thumb ? (
          <img src={reel.thumb} alt='' loading='lazy' draggable='false' />
        ) : (
          <span className='yx-reel-ph'>{reel.title}</span>
        )}
        <span className='yx-reel-chip'>REEL</span>
        {!active && <span className='yx-play' aria-hidden='true'>▶</span>}
        <span className='yx-reel-cap'>{reel.title}</span>
      </Tag>
    </li>
  );
}

export default function ReelsCarousel() {
  const list = REELS.length ? REELS : FALLBACK;
  const n = list.length;
  const [i, setI] = useState(Math.floor((n - 1) / 2));
  const insta = (SOCIALS || []).find((s) => /insta/i.test(s.label));
  const go = useCallback((k) => setI((v) => Math.max(0, Math.min(n - 1, v + k))), [n]);

  // drag / swipe on the stage (vertical page scroll still works: touch-action: pan-y in CSS)
  const drag = useRef(null);
  const moved = useRef(false);
  const down = (e) => { drag.current = e.clientX; moved.current = false; };
  const move = (e) => { if (drag.current !== null && Math.abs(e.clientX - drag.current) > 8) moved.current = true; };
  const up = (e) => {
    if (drag.current === null) return;
    const dx = e.clientX - drag.current;
    drag.current = null;
    if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
  };
  const swallow = (e) => { if (moved.current) { e.preventDefault(); e.stopPropagation(); moved.current = false; } };
  const key = (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
  };

  return (
    <section id='reels' className='section yx-reels'>
      <Sticker kind='cd' className='rs1' r={14} w={72} />
      <Sticker kind='sparkle' className='rs2' r={-10} w={44} delay={.5} />
      <p className='eyebrow'>/ reel life</p>
      <h2 className='h2'>scroll her <span className='hl'>reels</span></h2>
      <p className='lead'>GRWMs, nail drops and behind-the-scenes. Swipe, drag or use the arrows.</p>

      <div className='rc-stage' tabIndex={0} role='region' aria-roledescription='carousel' aria-label='Instagram reels carousel' onKeyDown={key}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { drag.current = null; }} onClickCapture={swallow}>
        <ul className='rc-track'>
          {list.map((r, k) => <Card key={r.id} reel={r} offset={k - i} onPick={() => setI(k)} />)}
        </ul>
      </div>

      <div className='rc-dots' role='tablist' aria-label='Choose a reel'>
        {list.map((r, k) => <button key={r.id} type='button' role='tab' aria-selected={k === i} aria-label={'Reel ' + (k + 1)} className={k === i ? 'on' : ''} onClick={() => setI(k)} />)}
      </div>
      <div className='yx-reels-ctl'>
        <button type='button' className='yx-arrow' aria-label='Previous reel' onClick={() => go(-1)} disabled={i === 0}>‹</button>
        {insta && <a className='btn pink' href={insta.href} target='_blank' rel='noopener noreferrer'>Follow on Instagram</a>}
        <button type='button' className='yx-arrow' aria-label='Next reel' onClick={() => go(1)} disabled={i === n - 1}>›</button>
      </div>
    </section>
  );
}
