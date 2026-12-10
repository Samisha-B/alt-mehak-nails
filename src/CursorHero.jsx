import { useEffect, useRef } from 'react';
import Sticker from './Stickers.jsx';

// Directional frames: src/assets/hero/frame-00.png ... frame-NN.png (left -> right).
const frameFiles = import.meta.glob('./assets/hero/*.{png,webp,jpg,jpeg}', { eager: true, query: '?url', import: 'default' });
const FRAMES = Object.entries(frameFiles)
  .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))
  .map(([, u]) => u);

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
  const img = useRef(null);

  useEffect(() => {
    FRAMES.forEach((u) => { const i = new Image(); i.src = u; });
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let target = 0, cur = 0, raf = 0, shown = -1, lastMove = -1e9;
    const onMove = (e) => {
      target = Math.max(-1, Math.min(1, (e.clientX / window.innerWidth) * 2 - 1));
      lastMove = performance.now();
    };
    const onLeave = () => { target = 0; };
    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    const loop = (t) => {
      let goal = target;
      if (!reduce && t - lastMove > 3500) goal = Math.sin(t / 1800) * 0.22;
      cur += (goal - cur) * 0.08;
      if (stage.current) stage.current.style.setProperty('--lx', cur.toFixed(4));
      if (FRAMES.length && img.current) {
        const i = Math.round(((cur + 1) / 2) * (FRAMES.length - 1));
        if (i !== shown) { shown = i; img.current.src = FRAMES[i]; }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, []);

  return (
    <section className='hero yx-hero' id='hero' ref={stage} style={{ '--lx': 0 }}>
      <div className='yx-hero-copy'>
        <p className='yx-hello'>heLLooOOOoooooo</p>
        <h1 aria-label='WASSUP WASSUP WASSUP!!!'>
          <span className='yx-l l1' data-t='WASSUP' aria-hidden='true'>WASSUP</span>
          <span className='yx-l l2' data-t='WASSUP' aria-hidden='true'>WASSUP</span>
          <span className='yx-l l3' data-t='WASSUP!!!' aria-hidden='true'>WASSUP!!!</span>
        </h1>
        <p className='tag'>the internet's favourite nail addiction.</p>
        <div className='cta-row'>
          <a className='btn pink big-btn' href='#collections'>Shop the press-ons</a>
          <a className='btn big-btn' href='#size'>Find your size</a>
        </div>
        <div className='hero-labels' aria-hidden='true'>
          <span className='chip'><i className='dot' /> ALT MEHAK IS ONLINE</span>
          <span className='chip'>vol. 01</span>
        </div>
      </div>
      <div className='yx-char' aria-hidden='true'>
        {FRAMES.length ? <img ref={img} className='yx-frame' src={FRAMES[Math.floor(FRAMES.length / 2)]} alt='' draggable='false' /> : <CharacterSVG />}
      </div>
      <Sticker kind='star' className='hs1' r={-12} w={74} />
      <Sticker kind='butterfly' className='hs2' r={14} w={92} delay={.6} />
      <Sticker kind='digicam' className='hs3' r={-8} w={96} delay={1.1} />
      <Sticker kind='heart' className='hs4' r={10} w={58} delay={.3} />
      <Sticker kind='sparkle' className='hs5' r={0} w={46} delay={.9} />
    </section>
  );
}
