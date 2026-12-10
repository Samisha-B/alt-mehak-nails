import { useEffect, useRef } from 'react';
import './herochar.css';
import Sticker from './Stickers.jsx';

// Character assets live in src/assets/hero/ (see the README there).
//  1) look.mp4 / look.webm            : shown as a <video>; its currentTime is eased toward the cursor position.
//  2) frame-00.webp ... frame-NN.webp : ordered LEFT -> RIGHT, drawn to a canvas sized to its displayed size x devicePixelRatio.
//  3) nothing                         : built-in SVG character
// FLIP: set to false if she turns the wrong way for your clip.
const FLIP = true;

const frameFiles = import.meta.glob('./assets/hero/*.{png,webp,jpg,jpeg}', { eager: true, query: '?url', import: 'default' });
const videoFiles = import.meta.glob('./assets/hero/*.{mp4,webm}', { eager: true, query: '?url', import: 'default' });
const FRAMES = Object.entries(frameFiles)
  .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))
  .map(([, u]) => u);
const VIDEO = Object.values(videoFiles)[0] || null;
const MODE = VIDEO ? 'video' : FRAMES.length ? 'frames' : 'svg';

const DEAD = 0.08;
const EASE = 0.12;
const DRAG = 2.4;
// vertical positions (0 = top, 1 = bottom) sampled along the video's left edge to rebuild its backdrop gradient
const POINTS = [0, 0.14, 0.28, 0.42, 0.56, 0.7, 0.85, 1];

const clamp = (v) => Math.max(-1, Math.min(1, v));
const deadzone = (v) => {
  const a = Math.abs(v);
  return a < DEAD ? 0 : Math.sign(v) * Math.min(1, (a - DEAD) / (1 - DEAD));
};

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
  const heroRef = useRef(null);
  const mediaRef = useRef(null);
  const canvas = useRef(null);
  const vid = useRef(null);

  useEffect(() => {
    const hero = heroRef.current;
    const media = mediaRef.current;
    const video = vid.current;
    const c = canvas.current;
    const ctx = c ? c.getContext('2d') : null;
    const fine = window.matchMedia('(pointer: fine)').matches;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;
    let alive = true, ready = false, dirty = true, visible = true, sampled = false, tries = 0;
    let dur = 0, lastSet = -1, fw = 0, fh = 0;
    let imgs = [];

    // Mouse: tracked across the WHOLE hero, with a dead zone around its centre.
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

    // Touch: horizontal drag on the media (CSS touch-action: pan-y keeps vertical page scroll working).
    let drag = null;
    const down = (e) => { if (e.pointerType === 'touch') drag = { x: e.clientX, t: tx }; };
    const move = (e) => {
      if (!drag || e.pointerType !== 'touch') return;
      const w = media.getBoundingClientRect().width || 1;
      tx = clamp(drag.t + ((e.clientX - drag.x) / w) * DRAG);
    };
    const up = () => { drag = null; };
    media.addEventListener('pointerdown', down, { passive: true });
    media.addEventListener('pointermove', move, { passive: true });
    media.addEventListener('pointerup', up);
    media.addEventListener('pointercancel', up);

    const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) dirty = true; });
    io.observe(hero);

    // Rebuild the video's own backdrop gradient: sample several points down its LEFT edge and paint the hero with them.
    // A black / not-yet-decoded frame is rejected (returns false) and sampling is retried on a later frame.
    const trySample = (src) => {
      if (sampled) return true;
      try {
        const W = 96, H = 54;
        const t = document.createElement('canvas');
        t.width = W; t.height = H;
        const g = t.getContext('2d', { willReadFrequently: true });
        g.drawImage(src, 0, 0, W, H);
        const cols = POINTS.map((f) => {
          const y = Math.min(H - 3, Math.round(f * (H - 3)));
          const d = g.getImageData(0, y, 3, 3).data;
          let r = 0, gg = 0, b = 0;
          for (let i = 0; i < d.length; i += 4) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; }
          const n = d.length / 4;
          return [Math.round(r / n), Math.round(gg / n), Math.round(b / n)];
        });
        const bright = cols.every(([r, gg, b]) => r * 0.3 + gg * 0.59 + b * 0.11 > 90);
        if (!bright) return false;
        const stops = cols.map((k, i) => 'rgb(' + k.join(',') + ') ' + Math.round(POINTS[i] * 100) + '%');
        hero.style.setProperty('--hx-bg', 'linear-gradient(to bottom,' + stops.join(',') + ')');
        hero.style.setProperty('--hx-c0', 'rgb(' + cols[0].join(',') + ')');
        hero.style.setProperty('--hx-c1', 'rgb(' + cols[cols.length - 1].join(',') + ')');
        sampled = true;
        return true;
      } catch (err) {
        sampled = true; // unreadable canvas: keep the default aqua gradient
        return true;
      }
    };
    const sampleNow = () => {
      if (sampled) return;
      if (MODE === 'video') trySample(video);
      else if (MODE === 'frames' && imgs[0]) trySample(imgs[0]);
    };

    // Keep the gradient aligned to the video's height; keep canvas resolution = displayed size x devicePixelRatio (capped at native).
    const fit = () => {
      const r = media.getBoundingClientRect();
      hero.style.setProperty('--hx-vh', Math.round(r.height) + 'px');
      if (MODE === 'frames' && c && fw && r.width) {
        const w = Math.min(Math.round(r.width * (window.devicePixelRatio || 1)), fw);
        const h = Math.max(1, Math.round((w * r.height) / r.width));
        if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
        dirty = true;
      }
    };
    const ro = new ResizeObserver(fit);
    ro.observe(media);
    fit();

    const drawFrame = (p) => {
      const W = c.width, H = c.height;
      const s = Math.max(W / fw, H / fh); // exact fit on desktop (same ratio); cover, anchored right, on mobile
      const dw = fw * s, dh = fh * s, dx = W - dw, dy = (H - dh) / 2;
      const n = imgs.length;
      const f = p * (n - 1);
      const i = Math.floor(f);
      const j = Math.min(n - 1, i + 1);
      const a = f - i;
      ctx.clearRect(0, 0, W, H);
      ctx.globalAlpha = 1;
      ctx.drawImage(imgs[i], dx, dy, dw, dh);
      if (a > 0.001 && j !== i) { ctx.globalAlpha = a; ctx.drawImage(imgs[j], dx, dy, dw, dh); ctx.globalAlpha = 1; }
    };

    if (MODE === 'video' && video) {
      video.muted = true;
      video.pause();
      const init = () => {
        if (!alive) return;
        if (!ready) {
          dur = video.duration || 0;
          fw = video.videoWidth; fh = video.videoHeight;
          if (!fw || !fh || !dur) return;
          hero.style.setProperty('--hx-nw', fw + 'px');
          hero.style.setProperty('--hx-r', (fw / fh).toFixed(5));
          console.info('[hero] video ' + fw + 'x' + fh + ', ' + dur.toFixed(2) + 's');
          ready = true; dirty = true;
          fit();
        }
        sampleNow();
      };
      video.addEventListener('loadedmetadata', init);
      video.addEventListener('loadeddata', init);
      video.addEventListener('canplay', init);
      video.addEventListener('seeked', sampleNow);
      if (video.readyState >= 2) init();
    } else if (MODE === 'frames') {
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
        fw = imgs[0].naturalWidth; fh = imgs[0].naturalHeight;
        hero.style.setProperty('--hx-nw', fw + 'px');
        hero.style.setProperty('--hx-r', (fw / fh).toFixed(5));
        ready = true; dirty = true;
        fit();
        sampleNow();
      });
    }

    const loop = () => {
      raf = requestAnimationFrame(loop);
      if (ready && !sampled && tries++ < 240) sampleNow();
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
      const p = ((FLIP ? -cx : cx) + 1) / 2;
      if (MODE === 'video') {
        // Never start a new seek while one is running.
        const t = Math.min(p * dur, dur - 0.001);
        if (!video.seeking && Math.abs(t - lastSet) > 0.002 && Math.abs(t - video.currentTime) > 0.012) {
          lastSet = t;
          video.currentTime = t;
        }
        if (cx === tx && !video.seeking) dirty = false;
      } else {
        drawFrame(p);
        dirty = false;
      }
    };
    raf = requestAnimationFrame(loop);

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      hero.removeEventListener('pointermove', onMove);
      hero.removeEventListener('pointerleave', onLeave);
      media.removeEventListener('pointerdown', down);
      media.removeEventListener('pointermove', move);
      media.removeEventListener('pointerup', up);
      media.removeEventListener('pointercancel', up);
    };
  }, []);

  return (
    <section className='hx-hero' id='hero' ref={heroRef} style={{ '--lx': 0, '--ly': 0 }}>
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

      <div className='hx-media' ref={mediaRef} data-mode={MODE} aria-hidden='true'>
        <div className='hx-fx'>
          {MODE === 'svg' && <CharacterSVG />}
          {MODE === 'frames' && <canvas ref={canvas} className='hx-canvas' width='16' height='9' />}
          {MODE === 'video' && <video ref={vid} className='hx-video' src={VIDEO} muted playsInline preload='auto' disablePictureInPicture tabIndex={-1} />}
        </div>
        <Sticker kind='star' className='hx1' r={-12} w={48} />
        <Sticker kind='cd' className='hx2' r={14} w={64} delay={.5} />
        <Sticker kind='sparkle' className='hx3' r={8} w={40} delay={.9} />
        <Sticker kind='digicam' className='hx4' r={-8} w={92} delay={1.1} />
        <Sticker kind='heart' className='hx5' r={10} w={42} delay={.3} />
      </div>
    </section>
  );
}
