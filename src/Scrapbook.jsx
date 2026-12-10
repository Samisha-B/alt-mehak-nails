import { useCallback, useEffect, useRef, useState } from 'react';
import { UNIVERSE_ITEMS, UNIVERSE_EXTRA } from './media.js';
import Clip from './Clip.jsx';
import Sticker from './Stickers.jsx';
import './scrapbook.css';

/* One hand-arranged canvas, 1200 x 1240 design units. Every position below is FIXED (nothing is random), so the collage is identical on every load.
   Layers, back to front: 1 paper + scraps (.sb-back)  2 photos in their frames  3 tape / clips / pins / bows (inside each frame)
                          4 stickers + 5 handwritten notes and doodles (.sb-front). Hovering a photo lifts it above everything. */

const W = 1200;
const H = 1240;
const pc = (v, total) => +((v / total) * 100).toFixed(3);
const at = (x, y, w, r = 0, z = 0) => ({ '--x': pc(x, W), '--y': pc(y, H), '--w': pc(w, W), '--r': r + 'deg', '--z': z });

const POS = {
  grwm: [24, 10, 400, -5, 3],
  outfit: [380, 50, 380, 4, 2],
  booth: [700, 24, 160, 6, 6],
  portrait: [862, 30, 318, -4, 4],
  bts: [20, 584, 380, 3, 4],
  film: [330, 604, 500, -3, 7],
  nails: [884, 474, 290, 5, 5],
  fit: [236, 848, 340, -4, 5],
  top8: [640, 888, 460, 2, 6],
};
const place = (k) => at(...POS[k]);

// deterministic torn-paper outline (same every load)
function torn(seed, n = 26, amp = 1.1) {
  let s = seed;
  const r = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  const p = [];
  for (let i = 0; i <= n; i++) p.push((i / n) * 100 + '% ' + (r() * amp).toFixed(2) + '%');
  for (let i = 1; i <= n; i++) p.push((100 - r() * amp).toFixed(2) + '% ' + ((i / n) * 100).toFixed(1) + '%');
  for (let i = n - 1; i >= 0; i--) p.push(((i / n) * 100).toFixed(1) + '% ' + (100 - r() * amp).toFixed(2) + '%');
  for (let i = n - 1; i > 0; i--) p.push((r() * amp).toFixed(2) + '% ' + ((i / n) * 100).toFixed(1) + '%');
  return 'polygon(' + p.join(',') + ')';
}
// scalloped (bumpy) outline
function scallop(nx = 12, ny = 10, a = 2.4) {
  const p = [];
  const bump = (k, m) => a * (1 - Math.sin((Math.PI * k) / m));
  const m = 8;
  for (let i = 0; i < nx; i++) for (let k = 0; k < m; k++) p.push((((i + k / m) / nx) * 100).toFixed(2) + '% ' + bump(k, m).toFixed(2) + '%');
  for (let i = 0; i < ny; i++) for (let k = 0; k < m; k++) p.push((100 - bump(k, m)).toFixed(2) + '% ' + (((i + k / m) / ny) * 100).toFixed(2) + '%');
  for (let i = 0; i < nx; i++) for (let k = 0; k < m; k++) p.push((100 - ((i + k / m) / nx) * 100).toFixed(2) + '% ' + (100 - bump(k, m)).toFixed(2) + '%');
  for (let i = 0; i < ny; i++) for (let k = 0; k < m; k++) p.push(bump(k, m).toFixed(2) + '% ' + (100 - ((i + k / m) / ny) * 100).toFixed(2) + '%');
  return 'polygon(' + p.join(',') + ')';
}
const TORN_A = torn(7, 28, 1.0);
const TORN_B = torn(19, 24, 1.2);
const SCALLOP = scallop();
const SCRAP = { a: torn(3, 14, 2.4), b: torn(11, 14, 2.6), c: torn(23, 14, 2.2), d: torn(31, 12, 2.5), e: torn(41, 12, 2.6), f: torn(53, 10, 2.8) };

const ALL = [...UNIVERSE_ITEMS, ...UNIVERSE_EXTRA];
const byId = (id) => ALL.find((t) => t.id === id);

/* ---------- SVG stickers (drawn in code, so they stay sharp) ---------- */
const Butterfly = () => (
  <svg viewBox='0 0 64 56'>
    <path d='M32 28C24 6 6 2 4 14c-2 12 12 18 28 14z' fill='#ff8fcb' stroke='#111' strokeWidth='2' />
    <path d='M32 28C40 6 58 2 60 14c2 12-12 18-28 14z' fill='#62E6DF' stroke='#111' strokeWidth='2' />
    <path d='M32 28C22 34 12 38 14 48c2 8 14 4 18-20z' fill='#ff2e93' stroke='#111' strokeWidth='2' />
    <path d='M32 28C42 34 52 38 50 48c-2 8-14 4-18-20z' fill='#A4E9EF' stroke='#111' strokeWidth='2' />
    <rect x='30' y='14' width='4' height='30' rx='2' fill='#111' />
    <circle cx='16' cy='15' r='3' fill='#fff' /><circle cx='48' cy='15' r='3' fill='#fff' />
  </svg>
);
const Cherries = () => (
  <svg viewBox='0 0 64 64'>
    <path d='M30 8c-4 10-10 22-14 32M32 8c6 8 12 20 16 32' fill='none' stroke='#111' strokeWidth='3' strokeLinecap='round' />
    <path d='M30 8c8-6 18-4 22 2-8 2-16 2-22-2z' fill='#62E6DF' stroke='#111' strokeWidth='2' />
    <circle cx='16' cy='46' r='13' fill='#ff2e93' stroke='#111' strokeWidth='2.5' />
    <circle cx='48' cy='46' r='13' fill='#ff2e93' stroke='#111' strokeWidth='2.5' />
    <circle cx='12' cy='41' r='3.5' fill='#fff' opacity='.85' /><circle cx='44' cy='41' r='3.5' fill='#fff' opacity='.85' />
  </svg>
);
const LipPrint = () => (
  <svg viewBox='0 0 64 40'>
    <path d='M4 22C12 8 22 6 32 14c10-8 20-6 28 8-8 14-20 16-28 16S12 36 4 22z' fill='#ff2e93' stroke='#111' strokeWidth='2' />
    <path d='M8 22c10 4 18 4 24 0 6 4 14 4 24 0' fill='none' stroke='#9c0b57' strokeWidth='2' />
    <path d='M14 17c4-4 8-4 12-1' fill='none' stroke='#fff' strokeWidth='2' strokeLinecap='round' opacity='.8' />
  </svg>
);
const Bow = () => (
  <svg viewBox='0 0 72 44'>
    <path d='M36 22C24 4 6 2 4 14c-1 12 16 14 32 8z' fill='#ff8fcb' stroke='#111' strokeWidth='2.2' />
    <path d='M36 22C48 4 66 2 68 14c1 12-16 14-32 8z' fill='#ff8fcb' stroke='#111' strokeWidth='2.2' />
    <path d='M36 22L18 40M36 22l18 18' stroke='#111' strokeWidth='2.2' strokeLinecap='round' />
    <circle cx='36' cy='22' r='7' fill='#ff2e93' stroke='#111' strokeWidth='2.2' />
    <path d='M14 12c4-2 10-1 14 3' fill='none' stroke='#fff' strokeWidth='2' strokeLinecap='round' opacity='.8' />
  </svg>
);
const PaperClip = () => (
  <svg viewBox='0 0 24 64'>
    <path d='M7 20v30a5 5 0 0 0 10 0V12a8 8 0 0 0-16 0v36' fill='none' stroke='#8fa6b0' strokeWidth='3' strokeLinecap='round' />
    <path d='M7 20v30a5 5 0 0 0 10 0V12a8 8 0 0 0-16 0v36' fill='none' stroke='#fff' strokeWidth='1' strokeLinecap='round' opacity='.8' />
  </svg>
);
const SafetyPin = () => (
  <svg viewBox='0 0 72 24'>
    <path d='M10 6h46a6 6 0 0 1 0 12H10' fill='none' stroke='#8fa6b0' strokeWidth='3' strokeLinecap='round' />
    <path d='M10 6a6 6 0 0 0 0 12h40' fill='none' stroke='#c8dce1' strokeWidth='3' strokeLinecap='round' />
    <circle cx='10' cy='12' r='5' fill='none' stroke='#8fa6b0' strokeWidth='3' />
  </svg>
);
const Gems = () => (
  <svg viewBox='0 0 80 40'>
    {[[14, 20, 9, '#ff2e93'], [38, 12, 7, '#62E6DF'], [58, 24, 10, '#fff'], [30, 30, 5, '#ff8fcb']].map(([x, y, r, c]) => (
      <g key={x}><circle cx={x} cy={y} r={r} fill={c} stroke='#111' strokeWidth='1.6' /><path d={'M' + (x - r * 0.5) + ' ' + (y - r * 0.2) + 'l' + r * 0.4 + ' ' + (-r * 0.4)} stroke='#fff' strokeWidth='2' strokeLinecap='round' opacity='.9' /></g>
    ))}
  </svg>
);
const ScribbleCircle = () => (
  <svg viewBox='0 0 120 100' fill='none' stroke='#ff2e93' strokeWidth='4' strokeLinecap='round'>
    <path d='M64 8C28 6 6 30 10 54c4 26 40 40 74 30 30-8 38-40 24-60C98 8 70 4 46 12' />
  </svg>
);
const ArrowRight = () => (
  <svg viewBox='0 0 80 40' fill='none' stroke='#111' strokeWidth='4' strokeLinecap='round' strokeLinejoin='round'>
    <path d='M4 26C20 8 44 6 72 20M58 8l14 12-16 8' />
  </svg>
);
const Squiggle = () => (
  <svg viewBox='0 0 160 20' fill='none' stroke='#111' strokeWidth='3.5' strokeLinecap='round'>
    <path d='M4 12c10-10 16 10 26 0s16 10 26 0 16 10 26 0 16 10 26 0 16 10 26 0' />
  </svg>
);

/* ---------- small building blocks ---------- */
const Stk = ({ x, y, w, r = 0, cls = '', children }) => (
  <span className={'sb-stk ' + cls} style={at(x, y, w, r)} aria-hidden='true'>{children}</span>
);
const Tape = ({ x = '50%', r = -4, c = 'pink', w = 96 }) => (
  <i className='sb-tape' style={{ '--tx': x, '--tr': r + 'deg', '--tc': 'var(--tape-' + c + ')', '--tw': w }} aria-hidden='true' />
);
const Corner = ({ cls = '', r = 0, children }) => (
  <span className={'sb-pin ' + cls} style={{ '--pr': r + 'deg' }} aria-hidden='true'>{children}</span>
);

function Pic({ t, ratio, onOpen }) {
  if (!t) return null;
  const i = ALL.indexOf(t);
  return (
    <button type='button' className='sb-pic' style={{ aspectRatio: ratio }} onClick={(e) => onOpen(i, e.currentTarget)} aria-label={'Open larger view: ' + t.caption}>
      {t.clip ? <Clip src={t.clip} poster={t.src} /> : t.src ? <img src={t.src} alt='' loading='lazy' draggable='false' /> : <span className='yx-ph'>{t.label}</span>}
      {t.clip && <span className='yx-play small' aria-hidden='true'>▶</span>}
      {t.sticker && <span className='yx-pill'>{t.sticker}</span>}
    </button>
  );
}

function Lightbox({ items, index, onClose, onNav }) {
  const t = items[index];
  const closeRef = useRef(null);
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    if (closeRef.current) closeRef.current.focus();
    const key = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') onNav(1);
      if (e.key === 'ArrowLeft') onNav(-1);
    };
    window.addEventListener('keydown', key);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', key); };
  }, [onClose, onNav]);
  return (
    <div className='lb' role='dialog' aria-modal='true' aria-label={t.caption} onClick={onClose}>
      <div className='lb-card' onClick={(e) => e.stopPropagation()}>
        <button ref={closeRef} type='button' className='lb-x' aria-label='Close' onClick={onClose}>×</button>
        <div className='lb-media'>
          {t.clip ? <video src={t.clip} poster={t.src || undefined} controls muted loop playsInline autoPlay /> : t.src ? <img src={t.src} alt={t.caption} /> : <div className='yx-ph lb-ph'>{t.label}</div>}
        </div>
        <div className='lb-cap'>
          <span>{t.caption}</span>
          {t.href && <a className='btn small pink' href={t.href} target='_blank' rel='noopener noreferrer'>Open original</a>}
        </div>
        <button type='button' className='lb-nav prev' aria-label='Previous photo' onClick={() => onNav(-1)}>‹</button>
        <button type='button' className='lb-nav next' aria-label='Next photo' onClick={() => onNav(1)}>›</button>
      </div>
    </div>
  );
}

export default function Scrapbook() {
  const [open, setOpen] = useState(null);
  const trigger = useRef(null);
  const n = ALL.length;
  const onOpen = (i, el) => { trigger.current = el; setOpen(i); };
  const onClose = useCallback(() => { setOpen(null); if (trigger.current) trigger.current.focus(); }, []);
  const onNav = useCallback((k) => setOpen((o) => (o === null ? o : (o + k + n) % n)), [n]);

  const g = byId('grwm'), o = byId('outfit'), p = byId('portrait'), b = byId('bts'), na = byId('nails'), f = byId('fit'), d = byId('dump');
  const ex = (k) => UNIVERSE_EXTRA.find((t) => t.id === String(k));
  const Cap = ({ t, tag }) => (t ? <figcaption className={'sb-cap' + (tag ? ' sb-tag' : '')}>{t.caption}</figcaption> : null);

  return (
    <section id='universe' className='section yx-scrap sb'>
      <p className='eyebrow'>/ the alt mehak universe</p>
      <h2 className='h2'>her little <span className='hl'>corner</span> of the internet</h2>
      <p className='lead serif'>GRWMs, outfit checks, flash-lit portraits and nail moments. A photo dump from a modern Y2K girlie with a digital camera and a lot of opinions.</p>

      <div className='sb-canvas'>
        {/* layer 1: torn scraps of gingham, leopard, star paper and notebook pages on the lined paper */}
        <div className='sb-layer sb-back' aria-hidden='true'>
          <span className='sb-scrap sc-note' style={{ ...at(-14, 470, 330, -6), '--h': pc(270, H), '--cp': SCRAP.a }} />
          <span className='sb-scrap sc-ging' style={{ ...at(1010, 690, 200, 4), '--h': pc(470, H), '--cp': SCRAP.b }} />
          <span className='sb-scrap sc-leo' style={{ ...at(10, 940, 270, -5), '--h': pc(270, H), '--cp': SCRAP.c }} />
          <span className='sb-scrap sc-stars' style={{ ...at(742, 548, 200, -8), '--h': pc(270, H), '--cp': SCRAP.d }} />
          <span className='sb-scrap sc-ging' style={{ ...at(520, 8, 190, 5), '--h': pc(140, H), '--cp': SCRAP.e }} />
          <span className='sb-scrap sc-leo' style={{ ...at(560, 1150, 420, 2), '--h': pc(84, H), '--cp': SCRAP.f }} />
          <span className='sb-scrap sc-stars' style={{ ...at(40, 8, 150, -8), '--h': pc(120, H), '--cp': SCRAP.e }} />
        </div>

        {/* layer 2 + 3: photos in mixed frames, each with its own tape / clip / pin / bow */}
        {g && (
          <figure className='sb-item sb-grwm' style={place('grwm')}>
            <div className='sb-paper'><Pic t={g} ratio='4/5' onOpen={onOpen} /><Cap t={g} /></div>
            <Tape x='50%' r={-3} />
            <Corner cls='pin-tl' r={-16}><Bow /></Corner>
          </figure>
        )}
        {o && (
          <figure className='sb-item sb-outfit' style={place('outfit')}>
            <div className='sb-tornwrap'><div className='sb-paper sb-torn' style={{ clipPath: TORN_A }}><Pic t={o} ratio='4/5' onOpen={onOpen} /><Cap t={o} /></div></div>
            <Tape x='22%' r={-6} c='aqua' />
          </figure>
        )}
        <figure className='sb-item sb-booth' style={place('booth')}>
          <div className='sb-boothstrip'>
            {[1, 2, 3].map((k) => ex(k) && (
              <div className='sb-bf' key={k}><Pic t={ex(k)} ratio='1/1.1' onOpen={onOpen} /><Cap t={ex(k)} /></div>
            ))}
          </div>
          <Tape x='50%' r={3} c='blue' w={70} />
        </figure>
        {p && (
          <figure className='sb-item sb-portrait' style={place('portrait')}>
            <div className='sb-win'>
              <div className='sb-wbar'><i /><i /><i /><b aria-hidden='true'>_ □ ×</b></div>
              <div className='sb-wbody'><Pic t={p} ratio='4/5' onOpen={onOpen} /><Cap t={p} /></div>
            </div>
            <Corner cls='pin-tr' r={14}><PaperClip /></Corner>
          </figure>
        )}
        {b && (
          <figure className='sb-item sb-bts' style={place('bts')}>
            <div className='sb-scwrap'><div className='sb-scallop' style={{ clipPath: SCALLOP }}><Pic t={b} ratio='4/3' onOpen={onOpen} /></div></div>
            <Cap t={b} tag />
            <Tape x='80%' r={5} c='pink' w={80} />
          </figure>
        )}
        <figure className='sb-item sb-film' style={place('film')}>
          <div className='sb-filmstrip'>
            {[ex(4), ex(5), d].map((t, k) => t && (
              <div className='sb-ff' key={k}><Pic t={t} ratio='4/5' onOpen={onOpen} /><Cap t={t} /></div>
            ))}
          </div>
        </figure>
        {na && (
          <figure className='sb-item sb-nails' style={place('nails')}>
            <div className='sb-paper'><Pic t={na} ratio='4/5' onOpen={onOpen} /><Cap t={na} /></div>
            <Tape x='28%' r={-5} c='pink' w={80} />
            <Corner cls='pin-tr' r={10}><PaperClip /></Corner>
          </figure>
        )}
        {f && (
          <figure className='sb-item sb-fit' style={place('fit')}>
            <div className='sb-tornwrap'><div className='sb-paper sb-torn' style={{ clipPath: TORN_B }}><Pic t={f} ratio='4/3' onOpen={onOpen} /><Cap t={f} /></div></div>
            <Tape x='50%' r={-2} c='aqua' />
            <Corner cls='pin-tr' r={24}><SafetyPin /></Corner>
          </figure>
        )}

        <aside className='sb-item sb-top8 window' style={place('top8')}>
          <div className='titlebar'>my_top_8.txt</div>
          <ol>
            <li>pink, obviously</li><li>chrome everything</li><li>lip gloss (sticky)</li><li>flip phones</li>
            <li>flash photos</li><li>butterfly clips</li><li>press-ons, duh</li><li>you, visiting ♡</li>
          </ol>
        </aside>

        {/* layers 4 + 5: stickers, then handwritten notes and marker doodles (never over a face, the nails or a caption) */}
        <div className='sb-layer sb-front' aria-hidden='true'>
          <Stk x={338} y={4} w={84} r={-16}><Butterfly /></Stk>
          <Stk x={1148} y={12} w={56} r={12}><Sticker kind='heart' r={0} w={56} /></Stk>
          <Stk x={626} y={543} w={84} r={10}><Sticker kind='cd' r={0} w={84} /></Stk>
          <Stk x={4} y={566} w={70} r={-10}><Cherries /></Stk>
          <Stk x={516} y={1086} w={64} r={18}><LipPrint /></Stk>
          <Stk x={1104} y={942} w={92} r={-8}><Sticker kind='digicam' r={0} w={92} /></Stk>
          <Stk x={22} y={1034} w={92} r={-10}><Sticker kind='flip' r={0} w={92} /></Stk>
          <Stk x={688} y={2} w={40} r={14}><Sticker kind='star' r={0} w={40} /></Stk>
          <Stk x={1000} y={4} w={40} r={8}><Sticker kind='sparkle' r={0} w={40} /></Stk>
          <Stk x={812} y={1146} w={38} r={-6}><Sticker kind='sparkle' r={0} w={38} /></Stk>
          <Stk x={216} y={1158} w={74} r={-12}><Butterfly /></Stk>
          <Stk x={404} y={900} w={64} r={12}><Sticker kind='ipod' r={0} w={64} /></Stk>
          <Stk x={128} y={574} w={78} r={-4}><Gems /></Stk>
          <Stk x={214} y={838} w={74} r={-12}><Bow /></Stk>

          <span className='sb-note' style={{ ...at(520, 6, 190, -3) }}>✦ my little corner ♡</span>
          <span className='sb-doodle' style={{ ...at(528, 40, 150, -3) }}><Squiggle /></span>
          <span className='sb-note sb-vert' style={{ ...at(846, 520, 36, 0) }}>↓ nails of the week</span>
          <span className='sb-doodle' style={{ ...at(840, 640, 44, 0) }}><ArrowRight /></span>
          <span className='sb-note' style={{ ...at(980, 1176, 220, 4) }}>no filter, just flash ⚡</span>
          <span className='sb-doodle' style={{ ...at(604, 526, 118, 0) }}><ScribbleCircle /></span>
          <span className='sb-doodle' style={{ ...at(1088, 918, 120, 0) }}><ScribbleCircle /></span>
        </div>
      </div>

      <p className='fine'>Fan-made concept inspired by Alt Mehak's public-facing aesthetic. Not an official store and not endorsed by her.</p>
      {open !== null && <Lightbox items={ALL} index={open} onClose={onClose} onNav={onNav} />}
    </section>
  );
}
