import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { REELS } from './media.js';
import { SOCIALS } from './site.js';
import Sticker from './Stickers.jsx';
import './reelcarousel.css';

const FALLBACK = ['GRWM', 'outfit check', 'nail reel', 'photo dump', 'behind the scenes', 'pov: press-ons'].map((title, i) => ({ id: 'f' + i, title }));
const SPEED = 0.16;          // cards per second: slow and continuous
const GAP = 1.1;             // card pitch = card width x 1.1, so every gap is the same
const RADIUS = 3.4;          // cylinder radius = card width x 3.4 (CSS perspective is 3x that)
const PHI = GAP / RADIUS;    // angle between neighbouring cards (radians)
const MAX_TH = 1.36;         // cards turned more than ~78 degrees are hidden (they are off-screen anyway)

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

export default function ReelsCarousel() {
  const base = REELS.length ? REELS : FALLBACK;
  const reps = Math.max(2, Math.ceil(10 / base.length)); // the reels repeat so the loop is endless
  const list = Array.from({ length: base.length * reps }, (_, i) => ({ ...base[i % base.length], key: 'c' + i }));
  const N = list.length;
  const insta = (SOCIALS || []).find((s) => /insta/i.test(s.label));
  const [playing, setPlaying] = useState(null);
  const stage = useRef(null);
  const items = useRef([]);
  const pos = useRef(0);
  const hold = useRef(false);
  const modal = useRef(false);
  const moved = useRef(false);
  const cw = useRef(200);
  const calm = useRef(false);

  modal.current = playing !== null;

  // Put every card on the inside of a cylinder: angle = distance from the centre x PHI.
  // Centre card sits furthest back; cards on each side swing in (rotateY) and come forward (translateZ).
  const render = () => {
    const R = cw.current * RADIUS;
    const half = N / 2;
    items.current.forEach((el, k) => {
      if (!el) return;
      let d = (((k - pos.current) % N) + N) % N;
      if (d > half) d -= N;
      const th = d * PHI;
      const show = Math.abs(th) < MAX_TH;
      const v = el.dataset.v === '1';
      if (!show) {
        if (v || el.dataset.v === undefined) { el.style.visibility = 'hidden'; el.dataset.v = '0'; const vid = el.querySelector('video'); if (vid) vid.pause(); }
        return;
      }
      if (!v) {
        el.style.visibility = 'visible'; el.dataset.v = '1';
        const vid = el.querySelector('video');
        if (vid && !calm.current) { vid.muted = true; const p = vid.play(); if (p && p.catch) p.catch(() => {}); }
      }
      const x = R * Math.sin(th);
      const z = R * (1 - Math.cos(th));
      el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,0,' + z.toFixed(1) + 'px) rotateY(' + (-th).toFixed(4) + 'rad)';
    });
  };
  const measure = () => {
    const f = items.current.find(Boolean);
    if (f) cw.current = f.offsetWidth || 200;
    render();
  };
  useLayoutEffect(measure, [N]);

  useEffect(() => {
    const el = stage.current;
    calm.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0, last = performance.now(), speed = 0, visible = true, drag = null;

    const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; last = performance.now(); }, { threshold: 0 });
    io.observe(el);

    const loop = (t) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      if (!visible) return;
      const target = calm.current || hold.current || modal.current || drag ? 0 : SPEED;
      speed += (target - speed) * Math.min(1, dt * 3);
      if (Math.abs(speed) > 0.0001) { pos.current += speed * dt; render(); }
    };
    raf = requestAnimationFrame(loop);

    const down = (e) => { drag = { x: e.clientX }; moved.current = false; };
    const move = (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (Math.abs(dx) > 4) moved.current = true;
      pos.current -= dx / (cw.current * GAP);
      drag.x = e.clientX;
      render();
    };
    const up = () => { drag = null; };
    el.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    const ro = new ResizeObserver(measure);
    ro.observe(el);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      el.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  }, [N]);

  const pick = (r) => {
    if (moved.current) { moved.current = false; return; }
    if (!r.video && !r.thumb && r.href) { window.open(r.href, '_blank', 'noopener'); return; }
    setPlaying(r);
  };

  return (
    <section id='reels' className='section yx-reels'>
      <Sticker kind='cd' className='rs1' r={14} w={72} />
      <Sticker kind='sparkle' className='rs2' r={-10} w={44} delay={.5} />
      <p className='eyebrow'>/ reel life</p>
      <h2 className='h2'>scroll her <span className='hl'>reels</span></h2>
      <p className='lead'>GRWMs, nail drops and behind-the-scenes. Drag to spin it, tap a reel to play it.</p>

      <div className='rc-stage' ref={stage} role='region' aria-roledescription='carousel' aria-label='Instagram reels carousel'
        onMouseEnter={() => { hold.current = true; }} onMouseLeave={() => { hold.current = false; }}>
        <ul className='rc-track'>
          {list.map((r, k) => (
            <li key={r.key} className='rc-item' ref={(e) => { items.current[k] = e; }}>
              <button type='button' className='rc-reel' aria-label={'Play reel: ' + r.title} onClick={() => pick(r)}>
                {r.video ? (
                  <video src={r.video} poster={r.thumb || undefined} muted loop playsInline preload='metadata' aria-hidden='true' />
                ) : r.thumb ? (
                  <img src={r.thumb} alt='' loading='lazy' draggable='false' />
                ) : (
                  <span className='yx-reel-ph'>{r.title}</span>
                )}
                <span className='yx-reel-chip'>REEL</span>
                <span className='yx-reel-cap'>{r.title}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      {insta && (
        <div className='yx-reels-ctl'>
          <a className='btn pink' href={insta.href} target='_blank' rel='noopener noreferrer'>Follow on Instagram</a>
        </div>
      )}
      {playing && <ReelModal reel={playing} onClose={() => setPlaying(null)} />}
    </section>
  );
}
