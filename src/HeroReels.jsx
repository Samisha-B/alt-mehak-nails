import { createPortal } from 'react-dom';
import { useEffect, useRef, useState } from 'react';
import { REELS } from './media.js';
import './heroreels.css';

const FALLBACK = ['GRWM', 'outfit check', 'nail reel', 'photo dump', 'behind the scenes', 'pov: press-ons'].map((title, i) => ({ id: 'f' + i, title }));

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

// A nonstop vertical feed: the track scrolls continuously (CSS animation, transform only), 3 seconds per reel, and never pauses on hover.
// The list is shown twice and the animation moves exactly one list length, so the loop has no jump. It only stands still while the player is open
// and for prefers-reduced-motion. Only the reels inside the phone play.
export default function HeroReels() {
  const base = REELS.length ? REELS : FALLBACK;
  const n = base.length;
  const list = [0, 1].flatMap((c) => base.map((r, j) => ({ ...r, key: c + '-' + j })));
  const [open, setOpen] = useState(null);
  const root = useRef(null);

  useEffect(() => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const view = root.current.querySelector('.hr-view');
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        const v = en.target.querySelector('video');
        if (!v) return;
        if (en.isIntersecting && !calm) { v.muted = true; const p = v.play(); if (p && p.catch) p.catch(() => {}); } else v.pause();
      });
    }, { root: view, threshold: 0.1 });
    root.current.querySelectorAll('li').forEach((li) => io.observe(li));
    return () => io.disconnect();
  }, []);

  const pick = (r) => {
    if (!r.video && !r.thumb && r.href) { window.open(r.href, '_blank', 'noopener'); return; }
    setOpen(r);
  };

  return (
    <div className='hr-phone' ref={root} role='region' aria-roledescription='carousel' aria-label='Alt Mehak reels'>
      <div className='hr-view'>
        <ul className={'hr-track' + (open ? ' paused' : '')} style={{ '--n': n }}>
          {list.map((r) => (
            <li key={r.key} className='hr-card'>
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
