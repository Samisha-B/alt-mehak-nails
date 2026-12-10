import { useEffect, useRef, useState } from 'react';
import './herochar.css';
import Sticker from './Stickers.jsx';

// Character assets live in src/assets/hero/ (see the README there).
//  1) frame-00.webp ... frame-NN.webp : ordered LEFT -> RIGHT
//  2) look.mp4 / look.webm            : decoded ONCE into in-memory frames on load, so scrubbing never seeks the video.
//  3) nothing                         : built-in SVG character
// FLIP: set to false if she turns the wrong way for your clip.
const FLIP = true;

const frameFiles = import.meta.glob('./assets/hero/*.{png,webp,jpg,jpeg}', { eager: true, query: '?url', import: 'default' });
const videoFiles = import.meta.glob('./assets/hero/*.{mp4,webm}', { eager: true, query: '?url', import: 'default' });
const FRAMES = Object.entries(frameFiles)
  .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))
  .map(([, u]) => u);
const VIDEO = Object.values(videoFiles)[0] || null;
const MODE = FRAMES.length ? 'frames' : VIDEO ? 'video' : 'svg';

const DEAD = 0.08;
const EASE = 0.1;
const CAP = MODE === 'video' ? 900 : 1600;

const clamp = (v) => Math.max(-1, Math.min(1, v));
const deadzone = (v) => {
  const a = Math.abs(v);
  return a < DEAD ? 0 : Math.sign(v) * Math.min(1, (a - DEAD) / (1 - DEAD));
};

const seek = (v, t) => new Promise((res) => {
  let done = false;
  const fin = () => { if (done) return; done = true; v.removeEventListener('seeked', fin); res(); };
  v.addEventListener('seeked', fin);
  setTimeout(fin, 2000);
  v.currentTime = Math.min(Math.max(0, t), Math.max(0, v.duration - 0.001));
});

function CharacterSVG() {
  return (
    <svg className='yx-svg' viewBox='0 0 400 520' role='img' aria-label='Illustrated Y2K girl who looks where your cursor goes'>
      <g className='yx-hair-back'>
        <path d='M92 250C78 130 140 58 200 58C260 58 322 130 308 250L326 478C286 490 254 446 248 404L152 404C146 446 114 490 74 478Z' fill='#1b1b24' stroke='#111' strokeWidth='3' />
      </g>
      <g className='yx-body'>
        <path d='M50 520C50 436 118 394 200 388C282 394 350 436 350 520Z' fill='#ff2e93' stroke='#111' strokeWidth='4' />
        <path d='M168 330L168 392Q200 412 232 392L232 330Z' fill='#f1b698' stroke='#111' strokeWidth='3' />
        <path d='M150 396Q200 440 250 396' fill='none' stroke='#c8dce1' strokeWidth='6' strokeLinecap='round' />
        <path d='M200 428l8 10-8 12-8-12z' fill='#62E6DF' stroke='#111' strokeWidth='2' />
      </g>
      <g className='yx-head'>
        <ellipse cx='200' cy='236' rx='90' ry='106' fill='#f6c5a8' stroke='#111' strokeWidth='3.5' />
        <g className='yx-face'>
          <circle cx='142' cy='268' r='17' fill='#ff7ac0' opacity='.45' /><circle cx='258' cy='268' r='17' fill='#ff7ac0' opacity='.45' />
          <g>
            <ellipse cx='162' cy='226' rx='19' ry='12' fill='#fff' stroke='#111' strokeWidth='2.5' />
            <ellipse cx='238' cy='226' rx='19' ry='12' fill='#fff' stroke='#111' strokeWidth='2.5' />
            <g className='yx-pupils'>
              <circle cx='162' cy='226' r='8' fill='#168EAB' /><circle cx='162' cy='226' r='4' fill='#111' />
              <circle cx='238' cy='226' r='8' fill='#168EAB' /><circle cx='238' cy='226' r='4' fill='#111' />
              <circle cx='159' cy='223' r='2' fill='#fff' /><circle cx='235' cy='223' r='2' fill='#fff' />
            </g>
            <ellipse className='yx-lid' cx='162' cy='226' rx='20' ry='13' fill='#f6c5a8' />
            <ellipse className='yx-lid' cx='238' cy='226' rx='20' ry='13' fill='#f6c5a8' />
            <path d='M140 220Q162 204 184 218M216 218Q238 204 260 220' fill='none' stroke='#111' strokeWidth='4' strokeLinecap='round' />
            <path d='M144 196Q162 186 182 194M218 194Q238 186 256 196' fill='none' stroke='#111' strokeWidth='3' strokeLinecap='round' />
          </g>
          <path d='M198 246Q194 262 202 264' fill='none' stroke='#b86f55' strokeWidth='3' strokeLinecap='round' />
          <path d='M172 292Q200 282 228 292Q214 316 200 316Q186 316 172 292Z' fill='#ff2e93' stroke='#111' strokeWidth='3' strokeLinejoin='round' />
          <ellipse cx='198' cy='295' rx='13' ry='3' fill='#fff' opacity='.7' />
        </g>
        <path d='M108 232C100 118 166 88 200 92C238 88 304 120 292 232C276 172 244 150 200 150C158 150 124 172 108 232Z' fill='#1b1b24' stroke='#111' strokeWidth='3' />
        <path d='M128 196C130 232 124 262 118 296' fill='none' stroke='#ff2e93' strokeWidth='9' strokeLinecap='round' />
        <path d='M274 196C272 232 278 262 284 296' fill='none' stroke='#62E6DF' strokeWidth='9' strokeLinecap='round' />
        <g className='yx-ear l'><circle cx='108' cy='290' r='16' fill='none' stroke='#c8dce1' strokeWidth='6' /><circle cx='108' cy='290' r='16' fill='none' stroke='#fff' strokeWidth='2' strokeDasharray='6 40' /></g>
        <g className='yx-ear r'><circle cx='292' cy='290' r='16' fill='none' stroke='#c8dce1' strokeWidth='6' /><circle cx='292' cy='290' r='16' fill='none' stroke='#fff' strokeWidth='2' strokeDasharray='6 40' /></g>
      </g>
    </svg>
  );
}

export default function CursorHero() {
  const stage = useRef(null);
  const canvas = useRef(null);
  const vid = useRef(null);
  const [ratio, setRatio] = useState(null);

  useEffect(() => {
    const hero = stage.current;
    const fine = window.matchMedia('(pointer: fine)').matches;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;
    let alive = true, ready = false, dirty = true, visible = true, sampled = false;
    let imgs = [];
    const video = vid.current;
    const c = canvas.current;
    const ctx = c ? c.getContext('2d', { willReadFrequently: true }) : null;

    // cursor position RELATIVE TO THE HERO, with a dead zone around its centre
    const onMove = (e) => {
      if (e.pointerType === 'touch') return;
      const r = hero.getBoundingClientRect();
      tx = deadzone(clamp(((e.clientX - r.left) / r.width) * 2 - 1));
      ty = deadzone(clamp(((e.clientY - r.top) / r.height) * 2 - 1));
    };
    const onLeave = () => { tx = 0; ty = 0; };
    if (fine && !calm) {
      hero.addEventListener('pointermove', onMove, { passive: true });
      hero.addEventListener('pointerleave', onLeave);
    }

    const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) dirty = true; });
    io.observe(hero);

    const size = (w, h) => {
      const k = Math.min(1, CAP / w);
      c.width = Math.round(w * k);
      c.height = Math.round(h * k);
      setRatio(w / h);
    };

    // Read the video's own backdrop colour (left edge strip: top / middle / bottom) and paint the hero with it,
    // so the video and the hero background are the same colour and no rectangle is visible.
    const sample = () => {
      try {
        const W = c.width, H = c.height;
        const w = Math.max(2, Math.round(W * 0.05));
        const h = Math.max(2, Math.round(H * 0.05));
        const avg = (y) => {
          const d = ctx.getImageData(0, y, w, h).data;
          const n = d.length / 4;
          let r = 0, g = 0, b = 0;
          for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
          return 'rgb(' + Math.round(r / n) + ',' + Math.round(g / n) + ',' + Math.round(b / n) + ')';
        };
        hero.style.setProperty('--hx-t', avg(0));
        hero.style.setProperty('--hx-m', avg(Math.round(H / 2 - h / 2)));
        hero.style.setProperty('--hx-b', avg(H - h));
        sampled = true;
      } catch (err) {
        sampled = true;
      }
    };

    const draw = (p, y) => {
      const W = c.width, H = c.height;
      const ox = -W * 0.015, oy = -H * 0.015 + y * H * 0.012, dw = W * 1.03, dh = H * 1.03;
      const n = imgs.length;
      const f = p * (n - 1);
      const i = Math.floor(f);
      const j = Math.min(n - 1, i + 1);
      const a = f - i;
      ctx.clearRect(0, 0, W, H);
      ctx.globalAlpha = 1;
      ctx.drawImage(imgs[i], ox, oy, dw, dh);
      if (a > 0.001 && j !== i) { ctx.globalAlpha = a; ctx.drawImage(imgs[j], ox, oy, dw, dh); ctx.globalAlpha = 1; }
      if (!sampled) sample();
    };

    if (MODE === 'frames') {
      Promise.all(FRAMES.map((u) => new Promise((res) => {
        const im = new Image();
        im.decoding = 'async';
        im.onload = () => res(im);
        im.onerror = () => res(null);
        im.src = u;
      }))).then((list) => {
        if (!alive) return;
        imgs = list.filter(Boolean);
        if (!imgs.length) return;
        size(imgs[0].naturalWidth, imgs[0].naturalHeight);
        ready = true; dirty = true;
      });
    } else if (MODE === 'video' && video) {
      // Decode the clip once into in-memory frames; after that nothing seeks the video.
      video.muted = true;
      video.pause();
      const bake = async () => {
        size(video.videoWidth, video.videoHeight);
        const d = video.duration;
        await seek(video, d / 2);
        if (!alive) return;
        ctx.drawImage(video, 0, 0, c.width, c.height); // placeholder still while baking
        sample();
        const n = Math.max(24, Math.min(48, Math.round(d * 20)));
        const list = [];
        for (let i = 0; i < n && alive; i++) {
          await seek(video, (i / (n - 1)) * d);
          const oc = document.createElement('canvas');
          oc.width = c.width;
          oc.height = c.height;
          oc.getContext('2d').drawImage(video, 0, 0, oc.width, oc.height);
          list.push(oc);
        }
        if (!alive) return;
        imgs = list;
        ready = true; dirty = true;
      };
      video.addEventListener('loadedmetadata', bake, { once: true });
      video.load();
    }

    const loop = () => {
      raf = requestAnimationFrame(loop);
      const px = cx, py = cy;
      cx += (tx - cx) * EASE;
      cy += (ty - cy) * EASE;
      if (Math.abs(tx - cx) < 0.0005) cx = tx;
      if (Math.abs(ty - cy) < 0.0005) cy = ty;
      if (cx !== px || cy !== py) {
        dirty = true;
        hero.style.setProperty('--lx', cx.toFixed(4));
        hero.style.setProperty('--ly', cy.toFixed(4));
      }
      if (MODE === 'svg' || !ready || !visible || !dirty) return;
      draw(((FLIP ? -cx : cx) + 1) / 2, cy);
      dirty = false;
    };
    raf = requestAnimationFrame(loop);

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      io.disconnect();
      hero.removeEventListener('pointermove', onMove);
      hero.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  return (
    <section className='hx-hero' id='hero' ref={stage} style={{ '--lx': 0, '--ly': 0 }}>
      <div className='hx-copy'>
        <p className='hx-hello'>heLLooOOOoooooo</p>
        <h1 className='hx-title' aria-label='WASSUP WASSUP WASSUP!!!'>
          <span className='hx-l hx-l1' data-t='WASSUP' aria-hidden='true'>WASSUP</span>
          <span className='hx-l hx-l2' data-t='WASSUP' aria-hidden='true'>WASSUP</span>
          <span className='hx-l hx-l3' data-t='WASSUP!!!' aria-hidden='true'>WASSUP!!!</span>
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

      <div className='hx-stage' data-mode={MODE} data-wide={ratio && ratio > 1.15 ? 'true' : undefined} aria-hidden='true'>
        {MODE === 'svg' ? <CharacterSVG /> : <canvas ref={canvas} className='hx-canvas' width='16' height='9' />}
        {MODE === 'video' && <video ref={vid} className='hx-vidsrc' src={VIDEO} muted playsInline preload='auto' tabIndex={-1} />}
        <Sticker kind='star' className='hx1' r={-12} w={48} />
        <Sticker kind='sparkle' className='hx2' r={8} w={40} delay={.9} />
        <Sticker kind='cd' className='hx3' r={14} w={64} delay={.5} />
        <Sticker kind='digicam' className='hx4' r={-8} w={92} delay={1.1} />
        <Sticker kind='heart' className='hx5' r={10} w={42} delay={.3} />
      </div>
    </section>
  );
}
