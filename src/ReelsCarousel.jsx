import { useEffect, useLayoutEffect, useRef } from 'react';
import { REELS } from './media.js';
import { SOCIALS } from './site.js';
import Sticker from './Stickers.jsx';
import './reelcarousel.css';

const FALLBACK = ['GRWM', 'outfit check', 'nail reel', 'photo dump', 'behind the scenes', 'pov: press-ons'].map((title, i) => ({ id: 'f' + i, title }));
const SPEED = 0.2; // reels per second: one reel passes the centre every ~5 seconds
const clamp01 = (v) => Math.max(0, Math.min(1, v));

export default function ReelsCarousel() {
  const list = REELS.length ? REELS : FALLBACK;
  const n = list.length;
  const insta = (SOCIALS || []).find((s) => /insta/i.test(s.label));
  const stage = useRef(null);
  const items = useRef([]);
  const pos = useRef((n - 1) / 2);
  const hold = useRef(false);
  const moved = useRef(false);

  // Place every reel on the curve from its (fractional) distance to the centre.
  const render = () => {
    const half = n / 2;
    const vis = Math.min(window.innerWidth < 700 ? 1.6 : 2.5, half);
    items.current.forEach((el, k) => {
      if (!el) return;
      let o = (((k - pos.current) % n) + n) % n;
      if (o > half) o -= n;
      const ao = Math.abs(o);
      const op = clamp01((vis - ao) / 0.6);
      el.style.setProperty('--o', o.toFixed(3));
      el.style.setProperty('--ao', ao.toFixed(3));
      el.style.setProperty('--act', clamp01(1 - ao).toFixed(3));
      el.style.setProperty('--sc', (1 + 0.08 * clamp01(1 - ao)).toFixed(3));
      el.style.opacity = op.toFixed(3);
      el.style.pointerEvents = op < 0.3 ? 'none' : 'auto';
      el.style.zIndex = String(Math.round(60 - ao * 10));
    });
  };
  useLayoutEffect(render, [n]);

  useEffect(() => {
    const el = stage.current;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0, last = performance.now(), speed = calm ? 0 : SPEED, visible = true;
    let drag = null;

    // the videos play on their own, muted and looping
    const vids = Array.from(el.querySelectorAll('video'));
    const playAll = () => vids.forEach((v) => { v.muted = true; const p = v.play(); if (p && p.catch) p.catch(() => {}); });
    playAll();

    const io = new IntersectionObserver(([en]) => {
      visible = en.isIntersecting;
      if (visible) { last = performance.now(); playAll(); } else vids.forEach((v) => v.pause());
    }, { threshold: 0.05 });
    io.observe(el);

    const loop = (t) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      if (!visible) return;
      const target = calm || hold.current || drag ? 0 : SPEED;
      speed += (target - speed) * Math.min(1, dt * 4);
      pos.current += speed * dt;
      render();
    };
    raf = requestAnimationFrame(loop);

    // drag / swipe to spin it yourself; it carries on by itself afterwards
    const first = () => items.current.find(Boolean);
    const down = (e) => { drag = { x: e.clientX }; moved.current = false; };
    const move = (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (Math.abs(dx) > 6) moved.current = true;
      const cw = (first() && first().offsetWidth) || 240;
      pos.current -= dx / (cw * 0.84);
      drag.x = e.clientX;
      render();
    };
    const up = () => { drag = null; };
    el.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    const swallow = (e) => { if (moved.current) { e.preventDefault(); e.stopPropagation(); moved.current = false; } };
    el.addEventListener('click', swallow, true);
    const onResize = () => render();
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      el.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      el.removeEventListener('click', swallow, true);
      window.removeEventListener('resize', onResize);
    };
  }, [n]);

  return (
    <section id='reels' className='section yx-reels'>
      <Sticker kind='cd' className='rs1' r={14} w={72} />
      <Sticker kind='sparkle' className='rs2' r={-10} w={44} delay={.5} />
      <p className='eyebrow'>/ reel life</p>
      <h2 className='h2'>scroll her <span className='hl'>reels</span></h2>
      <p className='lead'>GRWMs, nail drops and behind-the-scenes. Drag to spin it.</p>

      <div className='rc-stage' ref={stage} role='region' aria-roledescription='carousel' aria-label='Instagram reels carousel'
        onMouseEnter={() => { hold.current = true; }} onMouseLeave={() => { hold.current = false; }}>
        <ul className='rc-track'>
          {list.map((r, k) => {
            const Tag = r.href ? 'a' : 'div';
            const props = r.href ? { href: r.href, target: '_blank', rel: 'noopener noreferrer', draggable: false, 'aria-label': 'Open reel: ' + r.title } : {};
            return (
              <li key={r.id} className='rc-item' ref={(e) => { items.current[k] = e; }}>
                <Tag className='rc-reel' {...props}>
                  {r.video ? (
                    <video src={r.video} poster={r.thumb || undefined} muted loop playsInline autoPlay preload='auto' aria-hidden='true' />
                  ) : r.thumb ? (
                    <img src={r.thumb} alt='' loading='lazy' draggable='false' />
                  ) : (
                    <span className='yx-reel-ph'>{r.title}</span>
                  )}
                  <span className='yx-reel-chip'>REEL</span>
                  <span className='yx-reel-cap'>{r.title}</span>
                </Tag>
              </li>
            );
          })}
        </ul>
      </div>

      {insta && (
        <div className='yx-reels-ctl'>
          <a className='btn pink' href={insta.href} target='_blank' rel='noopener noreferrer'>Follow on Instagram</a>
        </div>
      )}
    </section>
  );
}
