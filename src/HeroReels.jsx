import { createPortal } from 'react-dom';
import { useEffect, useRef, useState } from 'react';
import { REELS } from './media.js';
import './heroreels.css';

const FALLBACK = ['GRWM', 'outfit check', 'nail reel', 'photo dump', 'behind the scenes', 'pov: press-ons'].map((title, i) => ({ id: 'f' + i, title }));
const EVERY = 4500; // ms between reels

function ReelModal({ reel, onClose }) {
  const closeRef = useRef(null);
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    if (closeRef.current) closeRef.current.focus();
    const key = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', key);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', key); };
  }, [onClose]);
  return (
    <div className='lb' role='dialog' aria-modal='true' aria-label={reel.title} onClick={onClose}>
      <div className='lb-card' onClick={(e) => e.stopPropagation()}>
        <button ref={closeRef} type='button' className='lb-x' aria-label='Close' onClick={onClose}>×</button>
        <div className='lb-media'>
          {reel.video ? <video src={reel.video} poster={reel.thumb || undefined} controls loop playsInline autoPlay /> : reel.thumb ? <img src={reel.thumb} alt={reel.title} /> : null}
        </div>
        <div className='lb-cap'>
          <span>{reel.title}</span>
          {reel.href && <a className='btn small pink' href={reel.href} target='_blank' rel='noopener noreferrer'>Open original</a>}
        </div>
      </div>
    </div>
  );
}

const Rail = () => (
  <span className='hr-rail' aria-hidden='true'>
    <svg viewBox='0 0 24 24'><path d='M12 21s-8-5.2-8-11a4.6 4.6 0 0 1 8-3 4.6 4.6 0 0 1 8 3c0 5.8-8 11-8 11z' fill='none' stroke='#fff' strokeWidth='2' strokeLinejoin='round' /></svg>
    <svg viewBox='0 0 24 24'><path d='M4 5h16v11H9l-5 4z' fill='none' stroke='#fff' strokeWidth='2' strokeLinejoin='round' /></svg>
    <svg viewBox='0 0 24 24'><path d='M21 3L3 10l7 3 3 7z' fill='none' stroke='#fff' strokeWidth='2' strokeLinejoin='round' /></svg>
  </span>
);

export default function HeroReels() {
  const base = REELS.length ? REELS : FALLBACK;
  const n = base.length;
  // three copies stacked, so the feed loops forever with no visible jump
  const list = [0, 1, 2].flatMap((c) => base.map((r, j) => ({ ...r, key: c + '-' + j })));
  const [i, setI] = useState(n);
  const [anim, setAnim] = useState(true);
  const [open, setOpen] = useState(null);
  const root = useRef(null);
  const hold = useRef(false);
  const vis = useRef(true);
  const moved = useRef(false);
  const calm = useRef(false);
  const openRef = useRef(null);
  openRef.current = open;

  const go = (d) => {
    if (calm.current) setI((v) => ((((v + d - n) % n) + n) % n) + n);
    else setI((v) => v + d);
  };

  useEffect(() => {
    calm.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const el = root.current;
    const io = new IntersectionObserver(([en]) => { vis.current = en.isIntersecting; }, { threshold: 0.2 });
    io.observe(el);
    const t = setInterval(() => { if (!calm.current && !hold.current && vis.current && !openRef.current) setI((v) => v + 1); }, EVERY);
    return () => { clearInterval(t); io.disconnect(); };
  }, []);

  // jump back into the middle copy once the slide finishes (identical cards, so nothing visibly moves)
  const onEnd = (e) => {
    if (e.target !== e.currentTarget || e.propertyName !== 'transform') return;
    if (i >= 2 * n) { setAnim(false); setI(i - n); } else if (i < n) { setAnim(false); setI(i + n); }
  };
  useEffect(() => {
    if (anim) return undefined;
    let b = 0;
    const a = requestAnimationFrame(() => { b = requestAnimationFrame(() => setAnim(true)); });
    return () => { cancelAnimationFrame(a); cancelAnimationFrame(b); };
  }, [anim]);

  // only the current reel and its neighbours play
  useEffect(() => {
    root.current.querySelectorAll('li').forEach((li, k) => {
      const v = li.querySelector('video');
      if (!v) return;
      if (Math.abs(k - i) <= 1 && !calm.current) { v.muted = true; const p = v.play(); if (p && p.catch) p.catch(() => {}); } else v.pause();
    });
  }, [i]);

  // vertical drag / swipe
  const drag = useRef(null);
  const down = (e) => { drag.current = e.clientY; moved.current = false; hold.current = true; };
  const move = (e) => { if (drag.current !== null && Math.abs(e.clientY - drag.current) > 8) moved.current = true; };
  const up = (e) => {
    if (drag.current === null) return;
    const dy = e.clientY - drag.current;
    drag.current = null;
    if (Math.abs(dy) > 40) go(dy < 0 ? 1 : -1);
  };
  const pick = (r) => {
    if (moved.current) { moved.current = false; return; }
    if (!r.video && !r.thumb && r.href) { window.open(r.href, '_blank', 'noopener'); return; }
    setOpen(r);
  };

  return (
    <div className='hr-phone' ref={root} role='region' aria-roledescription='carousel' aria-label='Alt Mehak reels'
      onMouseEnter={() => { hold.current = true; }} onMouseLeave={() => { hold.current = false; }}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { drag.current = null; }}>
      <div className='hr-view'>
        <ul className={'hr-track' + (anim ? '' : ' no-anim')} style={{ '--i': i }} onTransitionEnd={onEnd}>
          {list.map((r, k) => (
            <li key={r.key} className={'hr-card' + (k === i ? ' on' : '')}>
              <button type='button' className='hr-reel' aria-label={'Play reel: ' + r.title} onClick={() => pick(r)}>
                {r.video ? (
                  <video src={r.video} poster={r.thumb || undefined} muted loop playsInline preload='metadata' aria-hidden='true' />
                ) : r.thumb ? (
                  <img src={r.thumb} alt='' loading='lazy' draggable='false' />
                ) : (
                  <span className='yx-reel-ph'>{r.title}</span>
                )}
                <span className='yx-reel-chip'>REEL</span>
                <Rail />
                <span className='yx-reel-cap'>{r.title}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      {/* portal: the hero's layers are transformed, which would break position: fixed inside them */}
      {open && createPortal(<ReelModal reel={open} onClose={() => setOpen(null)} />, document.body)}
    </div>
  );
}
