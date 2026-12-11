import { useEffect, useId, useRef, useState } from 'react';
import Sticker from './Stickers.jsx';
import HeroReels from './HeroReels.jsx';
import { PRODUCT_IMAGES, ANY_PRODUCT_IMAGES, COLLECTION_COVERS } from './media.js';
import './herochar.css';

// Layered Y2K desktop hero.
//   back   (data-depth 8)  : clouds, grid floor, twinkling sparkles, rising hearts, shooting stars
//   middle (data-depth 16) : headline block and the reel phone (the phone sits at 3deg and tilts up to 6deg toward the cursor)
//   front  (data-depth 35) : windows, CD, charms, stickers
// Parallax (outer wrapper, transform) and bob / pop (inner element, translate / scale) are on DIFFERENT elements and properties, so they never overwrite each other.
// One requestAnimationFrame loop drives mouse + scroll parallax; it only touches transform.

const SPARKS = [[6, 14, 14, 0], [18, 70, 10, 1.2], [31, 9, 12, 2.1], [47, 78, 9, .6], [58, 18, 11, 1.7], [66, 62, 13, 2.6], [78, 10, 10, .9], [88, 44, 14, 1.4], [93, 82, 9, 2.2], [12, 44, 9, 2.9], [40, 40, 11, 1.9], [74, 28, 9, .3]];
const HEARTS = [[8, 7, 0], [22, 9, 2.4], [38, 6, 4.6], [55, 10, 1.2], [70, 7, 3.4], [84, 9, 5.6]];
const SHOOT = [[78, 8, 0], [58, 22, 3.2], [92, 34, 6]];

function Word({ text, from }) {
  return [...text].map((c, k) => <span key={k} className='hx-ch' style={{ '--k': from + k }}>{c}</span>);
}

function ChromeStar() {
  const id = 'cs' + useId().replace(/:/g, '');
  return (
    <svg viewBox='0 0 40 40' aria-hidden='true'>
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

// Outer slot = position + parallax. Inner = pop-in + bob. Width is fixed in CSS (--w) and the svg / img inside is width:100%; height:auto.
function Slot({ cls, pd = 0, bd = '5s', dl = '0s', children }) {
  return (
    <div className={'hy-slot ' + cls} data-depth='35' style={{ '--pd': pd, '--bd': bd, '--dl': dl }} aria-hidden='true'>
      <div className='hy-in'>{children}</div>
    </div>
  );
}

// Retro window: gradient title bar, minimise + close, draggable by the title bar, pops in with a small bounce.
function Win({ title, cls, pd, children }) {
  const [open, setOpen] = useState(true);
  const [mini, setMini] = useState(false);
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
    <div className={'hy-slot ' + cls} data-depth='35' style={{ '--pd': pd }}>
      <div className='hy-win' ref={el} role='dialog' aria-label={title}>
        <div className='hy-bar' onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
          <b>{title}</b>
          <button type='button' className='hy-btn' aria-label={mini ? 'Restore window' : 'Minimise window'} onClick={() => setMini((m) => !m)}>–</button>
          <button type='button' className='hy-btn hy-x' aria-label='Close window' onClick={() => setOpen(false)}>×</button>
        </div>
        {!mini && <div className='hy-wbody'>{children}</div>}
      </div>
    </div>
  );
}

export default function CursorHero() {
  const ref = useRef(null);
  const charms = [...new Set([...Object.values(PRODUCT_IMAGES).map((a) => a[0]), ...ANY_PRODUCT_IMAGES, ...Object.values(COLLECTION_COVERS)])].filter(Boolean).slice(0, 3);

  useEffect(() => {
    const hero = ref.current;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (calm) return undefined;
    const fine = window.matchMedia('(pointer: fine)').matches && window.innerWidth >= 900;
    const layers = Array.from(hero.querySelectorAll('[data-depth]')).map((el) => ({ el, d: +el.dataset.depth }));
    const tilt = hero.querySelector('.hx-tilt');
    let tx = 0, ty = 0, cx = 0, cy = 0, sy = 0, raf = 0, dirty = true, vis = true;
    const k = (d) => 0.3 - 0.01 * d; // each layer travels at its own speed on scroll

    const apply = () => {
      layers.forEach(({ el, d }) => {
        el.style.transform = 'translate3d(' + (-cx * d).toFixed(2) + 'px,' + (-cy * d + sy * k(d)).toFixed(2) + 'px,0)';
      });
      if (tilt) tilt.style.transform = 'rotate(3deg) rotateX(' + (cy * -6).toFixed(2) + 'deg) rotateY(' + (cx * 6).toFixed(2) + 'deg)';
    };
    const onScroll = () => { sy = Math.min(window.scrollY, hero.offsetHeight); dirty = true; };
    const onMove = (e) => {
      const r = hero.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width) * 2 - 1;
      ty = ((e.clientY - r.top) / r.height) * 2 - 1;
    };
    const onLeave = () => { tx = 0; ty = 0; };
    const io = new IntersectionObserver(([en]) => { vis = en.isIntersecting; if (vis) dirty = true; });
    io.observe(hero);
    window.addEventListener('scroll', onScroll, { passive: true });
    if (fine) { hero.addEventListener('pointermove', onMove, { passive: true }); hero.addEventListener('pointerleave', onLeave); }
    onScroll();

    const loop = () => {
      raf = requestAnimationFrame(loop);
      if (!vis) return;
      if (fine) { cx += (tx - cx) * 0.07; cy += (ty - cy) * 0.07; }
      if (dirty || Math.abs(tx - cx) > 0.001 || Math.abs(ty - cy) > 0.001) { apply(); dirty = false; }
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
        {HEARTS.map(([l, s, d], i) => <span key={i} className='hy-rh' style={{ left: l + '%', fontSize: 10 + s + 'px', '--rd': d + 's' }}>♥</span>)}
        {SHOOT.map(([l, t, d], i) => <span key={i} className='hy-shoot' style={{ left: l + '%', top: t + '%', '--sd': d + 's' }} />)}
      </div>

      <div className='hx-body'>
        {/* MIDDLE layer: headline block (62%) */}
        <div className='hx-copy' data-depth='16'>
          <p className='hx-hello'>heLLooOOOoooooo</p>
          <h1 className='hx-title' aria-label='WASSUP WASSUP WASSUP!!!'>
            <span className='hx-l hx-l1' style={{ '--i': 0 }} aria-hidden='true'><Word text='WASSUP' from={0} /></span>
            <span className='hx-l hx-l2' style={{ '--i': 1 }} aria-hidden='true'><Word text='WASSUP' from={6} /></span>
            <span className='hx-l hx-l3' style={{ '--i': 2 }} aria-hidden='true'><Word text='WASSUP!!!' from={12} /></span>
          </h1>
          <p className='hx-tag'>the internet's favourite nail addiction.</p>
          <div className='hx-cta'>
            <a className='btn pink big-btn' href='#collections'>Shop the press-ons</a>
            <a className='btn big-btn' href='#size'>Find your size</a>
            <span className='chip' aria-hidden='true'>vol. 01</span>
          </div>
        </div>

        {/* phone column (38%): the phone + everything grouped around its corners */}
        <div className='hx-media'>
          <span className='hy-halo' aria-hidden='true' />
          <div className='hx-pw' data-depth='16'>
            <div className='hx-rise'><div className='hx-tilt'><HeroReels /></div></div>
          </div>

          <Win title='inbox.exe' cls='s-inbox' pd={0}>
            <p className='hy-msg'>new message from alt mehak: <strong>ur nails miss u</strong></p>
          </Win>
          <Win title='buddies' cls='s-buddy' pd={1}>
            <p className='hy-row'><i className='hy-dot' /><span className='hy-name'>alt mehak</span><em>online</em></p>
          </Win>

          <Slot cls='s-cd' pd={2} bd='6s' dl='-1s'><div className='hy-cd'><span className='hy-disc' /></div></Slot>
          {charms[0] && <Slot cls='s-ch1' pd={3} bd='4.6s' dl='-.6s'><span className='hy-charm'><img src={charms[0]} alt='' loading='lazy' /></span></Slot>}
          {charms[1] && <Slot cls='s-ch2' pd={4} bd='5.8s' dl='-2.2s'><span className='hy-charm'><img src={charms[1]} alt='' loading='lazy' /></span></Slot>}
          {charms[2] && <Slot cls='s-ch3' pd={5} bd='4.2s' dl='-1.4s'><span className='hy-charm'><img src={charms[2]} alt='' loading='lazy' /></span></Slot>}

          <Slot cls='s-heart' pd={6} bd='4.4s' dl='-1.1s'><Sticker kind='heart' r={10} w={56} /></Slot>
          <Slot cls='s-cam' pd={7} bd='6.2s' dl='-3s'><Sticker kind='digicam' r={-8} w={90} /></Slot>
          <Slot cls='s-starA' pd={8} bd='4.8s' dl='-.4s'><ChromeStar /></Slot>
          <Slot cls='s-starB' pd={8} bd='5.6s' dl='-2s'><ChromeStar /></Slot>
        </div>
      </div>
    </section>
  );
}
