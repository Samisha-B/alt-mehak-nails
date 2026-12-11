import { useEffect, useId, useRef, useState } from 'react';
import Sticker from './Stickers.jsx';
import HeroReels from './HeroReels.jsx';
import { PRODUCT_IMAGES } from './media.js';
import './herochar.css';

// Layered Y2K desktop hero.
//   back   (data-depth 8)  : clouds, grid floor, sparkles
//   middle (data-depth 16) : headline block and the reel phone (the phone also tilts in 3D toward the cursor)
//   front  (data-depth 35) : chrome stars, pixel hearts, camera, holographic CD, popup window, buddy window, nail charms
// Mouse parallax + scroll parallax + the sparkle trail run in ONE requestAnimationFrame loop and only touch transform / opacity.

const SPARKS = [[6, 14, 14, 0], [18, 70, 10, 1.2], [31, 9, 12, 2.1], [47, 78, 9, .6], [58, 18, 11, 1.7], [66, 62, 13, 2.6], [78, 10, 10, .9], [88, 44, 14, 1.4], [93, 82, 9, 2.2], [12, 44, 9, 2.9]];
const TRAIL = 14;

function Word({ text }) {
  return [...text].map((c, k) => <span key={k} className='hx-ch'>{c}</span>);
}

function ChromeStar({ className }) {
  const id = 'cs' + useId().replace(/:/g, '');
  return (
    <svg className={'hy-cstar ' + className} viewBox='0 0 40 40' aria-hidden='true'>
      <defs>
        <linearGradient id={id} x1='0' y1='0' x2='1' y2='1'>
          <stop offset='0' stopColor='#ffffff' /><stop offset='.35' stopColor='#c8dce1' /><stop offset='.55' stopColor='#8fa6b0' /><stop offset='.8' stopColor='#e9f2f5' /><stop offset='1' stopColor='#ffffff' />
        </linearGradient>
      </defs>
      <path d='M20 1c1.6 11 7.4 17.4 19 19-11.6 1.6-17.4 8-19 19-1.6-11-7.4-17.4-19-19C12.6 18.4 18.4 12 20 1z' fill={'url(#' + id + ')'} stroke='#111' strokeWidth='1.6' strokeLinejoin='round' />
      <path d='M14 14l3-1' stroke='#fff' strokeWidth='2' strokeLinecap='round' opacity='.9' />
    </svg>
  );
}

// Draggable retro popup. The title bar drags it; the x closes it.
function Popup() {
  const [open, setOpen] = useState(true);
  const el = useRef(null);
  const pos = useRef({ x: 0, y: 0 });
  const drag = useRef(null);
  if (!open) return null;
  const down = (e) => {
    if (e.target.closest('button')) return;
    drag.current = { x: e.clientX - pos.current.x, y: e.clientY - pos.current.y };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e) => {
    if (!drag.current) return;
    pos.current = { x: e.clientX - drag.current.x, y: e.clientY - drag.current.y };
    el.current.style.translate = pos.current.x + 'px ' + pos.current.y + 'px';
  };
  const up = () => { drag.current = null; };
  return (
    <div className='hy-win hy-pop' data-depth='35' ref={el} style={{ '--pd': 5 }} role='dialog' aria-label='New message from Alt Mehak'>
      <div className='hy-bar' onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <b>inbox.exe</b>
        <button type='button' className='hy-x' aria-label='Close message' onClick={() => setOpen(false)}>×</button>
      </div>
      <p className='hy-msg'>new message from alt mehak: <strong>ur nails miss u</strong></p>
    </div>
  );
}

export default function CursorHero() {
  const ref = useRef(null);
  const trail = useRef(null);
  const charms = Object.values(PRODUCT_IMAGES).map((a) => a[0]).filter(Boolean).slice(0, 3);

  useEffect(() => {
    const hero = ref.current;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (calm) return undefined;
    const fine = window.matchMedia('(pointer: fine)').matches && window.innerWidth >= 900;
    const layers = Array.from(hero.querySelectorAll('[data-depth]')).map((el) => ({ el, d: +el.dataset.depth }));
    const tilt = hero.querySelector('.hx-tilt');
    const dots = trail.current ? Array.from(trail.current.children) : [];
    let tx = 0, ty = 0, cx = 0, cy = 0, sy = 0, raf = 0, dirty = true, vis = true, pi = 0;
    let mouse = null, lastSpawn = 0, lastX = -999, lastY = -999;
    const k = (d) => 0.3 - 0.01 * d; // different scroll speed per layer: back lags, middle lags less, front runs ahead

    const apply = () => {
      layers.forEach(({ el, d }) => {
        el.style.transform = 'translate3d(' + (-cx * d).toFixed(2) + 'px,' + (-cy * d + sy * k(d)).toFixed(2) + 'px,0)';
      });
      if (tilt) tilt.style.transform = 'rotateX(' + (cy * -6).toFixed(2) + 'deg) rotateY(' + (cx * 8).toFixed(2) + 'deg)';
    };
    const onScroll = () => { sy = Math.min(window.scrollY, hero.offsetHeight); dirty = true; };
    const onMove = (e) => {
      const r = hero.getBoundingClientRect();
      mouse = { x: e.clientX - r.left, y: e.clientY - r.top };
      tx = (mouse.x / r.width) * 2 - 1;
      ty = (mouse.y / r.height) * 2 - 1;
    };
    const onLeave = () => { tx = 0; ty = 0; mouse = null; };
    const spawn = (x, y) => {
      const el = dots[pi++ % dots.length];
      if (!el || !el.animate) return;
      el.getAnimations().forEach((a) => a.cancel());
      const dx = (Math.random() - 0.5) * 30;
      el.animate(
        [
          { transform: 'translate3d(' + x + 'px,' + y + 'px,0) scale(.3) rotate(0deg)', opacity: 1 },
          { transform: 'translate3d(' + (x + dx) + 'px,' + (y + 26) + 'px,0) scale(1) rotate(90deg)', opacity: 0 },
        ],
        { duration: 650, easing: 'ease-out' }
      );
    };
    const io = new IntersectionObserver(([en]) => { vis = en.isIntersecting; if (vis) dirty = true; });
    io.observe(hero);
    window.addEventListener('scroll', onScroll, { passive: true });
    if (fine) { hero.addEventListener('pointermove', onMove, { passive: true }); hero.addEventListener('pointerleave', onLeave); }
    onScroll();

    const loop = (t) => {
      raf = requestAnimationFrame(loop);
      if (!vis) return;
      if (fine) { cx += (tx - cx) * 0.08; cy += (ty - cy) * 0.08; }
      if (dirty || Math.abs(tx - cx) > 0.001 || Math.abs(ty - cy) > 0.001) { apply(); dirty = false; }
      if (fine && mouse && t - lastSpawn > 55 && Math.hypot(mouse.x - lastX, mouse.y - lastY) > 14) {
        spawn(mouse.x, mouse.y); lastSpawn = t; lastX = mouse.x; lastY = mouse.y;
      }
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener('scroll', onScroll);
      hero.removeEventListener('pointermove', onMove);
      hero.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  return (
    <section className='hx-hero' id='hero' ref={ref}>
      {/* BACK layer */}
      <div className='hy-back' data-depth='8' aria-hidden='true'>
        <span className='hy-cloud c1' /><span className='hy-cloud c2' /><span className='hy-cloud c3' /><span className='hy-cloud c4' />
        <div className='hy-floor' />
        {SPARKS.map(([l, t, s, d], i) => (
          <svg key={i} className='hy-spark' viewBox='0 0 40 40' style={{ left: l + '%', top: t + '%', width: s, height: s, '--td': d + 's' }}>
            <path d='M20 1c1.6 11 7.4 17.4 19 19-11.6 1.6-17.4 8-19 19-1.6-11-7.4-17.4-19-19C12.6 18.4 18.4 12 20 1z' fill='#fff' />
          </svg>
        ))}
      </div>

      <div className='hx-body'>
        {/* MIDDLE layer: headline block */}
        <div className='hx-copy' data-depth='16'>
          <p className='hx-hello'>heLLooOOOoooooo</p>
          <h1 className='hx-title' aria-label='WASSUP WASSUP WASSUP!!!'>
            <span className='hx-l hx-l1' style={{ '--i': 0 }} aria-hidden='true'><Word text='WASSUP' /></span>
            <span className='hx-l hx-l2' style={{ '--i': 1 }} aria-hidden='true'><Word text='WASSUP' /></span>
            <span className='hx-l hx-l3' style={{ '--i': 2 }} aria-hidden='true'><Word text='WASSUP!!!' /></span>
          </h1>
          <p className='hx-tag'>the internet's favourite nail addiction.</p>
          <div className='hx-cta'>
            <a className='btn pink big-btn' href='#collections'>Shop the press-ons</a>
            <a className='btn big-btn' href='#size'>Find your size</a>
          </div>
          <div className='hero-labels' aria-hidden='true'>
            <span className='chip'><i className='dot' /> ALT MEHAK IS ONLINE</span>
            <span className='chip'>vol. 01</span>
          </div>
        </div>

        {/* FRONT layer, middle column: Y2K components between the headline and the phone */}
        <div className='hx-gap'>
          <Popup />
          <div className='hy-f hy-cd' data-depth='35' style={{ '--pd': 7, '--bd': '5.2s', '--dl': '-1s' }} aria-hidden='true'>
            <span className='hy-disc' />
          </div>
          {charms[0] && <div className='hy-f hy-charm ch1' data-depth='35' style={{ '--pd': 8, '--bd': '4.6s', '--dl': '-.6s' }} aria-hidden='true'><span className='hy-charm-in'><img src={charms[0]} alt='' loading='lazy' /></span></div>}
          {charms[1] && <div className='hy-f hy-charm ch2' data-depth='35' style={{ '--pd': 9, '--bd': '5.8s', '--dl': '-2.2s' }} aria-hidden='true'><span className='hy-charm-in'><img src={charms[1]} alt='' loading='lazy' /></span></div>}
          {charms[2] && <div className='hy-f hy-charm ch3' data-depth='35' style={{ '--pd': 10, '--bd': '4.2s', '--dl': '-1.4s' }} aria-hidden='true'><span className='hy-charm-in'><img src={charms[2]} alt='' loading='lazy' /></span></div>}
          <div className='hy-win hy-buddy' data-depth='35' style={{ '--pd': 6 }} aria-hidden='true'>
            <div className='hy-bar'><b>buddies</b></div>
            <p className='hy-row'><i className='hy-dot' /> alt mehak <em>online</em></p>
          </div>
        </div>

        {/* MIDDLE layer: the reel phone (tilts toward the cursor) + FRONT layer stickers around it */}
        <div className='hx-media'>
          <div className='hx-pw' data-depth='16'><div className='hx-tilt'><HeroReels /></div></div>
          <span className='hy-f hs hs-a' data-depth='35' style={{ '--pd': 1, '--bd': '4.8s', '--dl': '-.4s' }}><ChromeStar className='big' /></span>
          <span className='hy-f hs hs-b' data-depth='35' style={{ '--pd': 2, '--bd': '5.6s', '--dl': '-2s' }}><ChromeStar className='small' /></span>
          <span className='hy-f hs hs-c' data-depth='35' style={{ '--pd': 3, '--bd': '4.4s', '--dl': '-1.1s' }}><Sticker kind='heart' r={10} w={44} /></span>
          <span className='hy-f hs hs-d' data-depth='35' style={{ '--pd': 4, '--bd': '6s', '--dl': '-3s' }}><Sticker kind='digicam' r={-8} w={92} /></span>
          <span className='hy-f hs hs-e' data-depth='35' style={{ '--pd': 4, '--bd': '5s', '--dl': '-1.8s' }}><Sticker kind='heart' r={-12} w={34} /></span>
        </div>
      </div>

      <div className='hy-trail' ref={trail} aria-hidden='true'>
        {Array.from({ length: TRAIL }, (_, i) => <span key={i} className={'hy-t t' + (i % 3)}>✦</span>)}
      </div>
    </section>
  );
}
