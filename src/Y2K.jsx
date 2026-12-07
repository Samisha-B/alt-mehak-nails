import { useId } from 'react';

// Cursor-reactive depth: sets --px / --py (-1..1) on the root for the .deco objects.
if (typeof window !== 'undefined') {
  const fine = window.matchMedia('(pointer: fine)').matches;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (fine && !calm) {
    let raf = 0;
    window.addEventListener('mousemove', (e) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const s = document.documentElement.style;
        s.setProperty('--px', ((e.clientX / window.innerWidth) * 2 - 1).toFixed(3));
        s.setProperty('--py', ((e.clientY / window.innerHeight) * 2 - 1).toFixed(3));
      });
    });
  }
}

const uid = () => useId().replace(/:/g, '');

function Digicam() {
  const u = uid();
  return (
    <svg viewBox="0 0 120 90">
      <defs>
        <linearGradient id={`s${u}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" /><stop offset=".5" stopColor="#d5e2e7" />
          <stop offset=".56" stopColor="#aebfc7" /><stop offset="1" stopColor="#e9f2f5" />
        </linearGradient>
        <radialGradient id={`l${u}`} cx=".35" cy=".3" r=".8">
          <stop offset="0" stopColor="#ffffff" /><stop offset=".25" stopColor="#62E6DF" />
          <stop offset=".7" stopColor="#168EAB" /><stop offset="1" stopColor="#252C38" />
        </radialGradient>
      </defs>
      <rect x="6" y="20" width="108" height="62" rx="12" fill={`url(#s${u})`} stroke="#8aa3ad" strokeWidth="1.5" />
      <rect x="76" y="12" width="20" height="9" rx="3" fill="#F5B8D7" stroke="#d98bb5" />
      <rect x="14" y="28" width="16" height="9" rx="2" fill="#252C38" />
      <rect x="82" y="29" width="24" height="14" rx="3" fill="#fffbe8" stroke="#8aa3ad" />
      <path d="M94 31l1.6 4.4 4.4 1.6-4.4 1.6L94 43l-1.6-4.4L88 37l4.4-1.6z" fill="#F5B8D7" />
      <circle cx="48" cy="55" r="25" fill="#252C38" stroke="#6b7c85" strokeWidth="2" />
      <circle cx="48" cy="55" r="19" fill={`url(#l${u})`} />
      <circle cx="48" cy="55" r="8" fill="#111" opacity=".55" />
      <circle cx="40" cy="46" r="4" fill="#fff" opacity=".85" />
      <circle cx="102" cy="70" r="3" fill="#F5B8D7" />
      <rect x="76" y="62" width="20" height="3" rx="1.5" fill="#9fb7c0" />
    </svg>
  );
}

function FlipPhone() {
  const u = uid();
  const keys = [0, 1, 2].flatMap((i) => [0, 1, 2].map((j) => [20 + j * 15, 96 + i * 10]));
  return (
    <svg viewBox="0 0 70 130">
      <defs>
        <linearGradient id={`p${u}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffe3f1" /><stop offset=".5" stopColor="#F5B8D7" /><stop offset="1" stopColor="#e58fbd" />
        </linearGradient>
        <linearGradient id={`g${u}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" /><stop offset=".4" stopColor="#62E6DF" /><stop offset="1" stopColor="#168EAB" />
        </linearGradient>
      </defs>
      <rect x="8" y="4" width="54" height="58" rx="11" fill={`url(#p${u})`} stroke="#d98bb5" strokeWidth="1.5" />
      <rect x="15" y="12" width="40" height="30" rx="4" fill={`url(#g${u})`} stroke="#252C38" strokeOpacity=".5" />
      <rect x="20" y="17" width="18" height="3" rx="1.5" fill="#fff" opacity=".85" />
      <circle cx="35" cy="52" r="3" fill="#d9e6ea" />
      <rect x="27" y="62" width="16" height="8" rx="3" fill="#aebfc7" />
      <rect x="8" y="68" width="54" height="58" rx="11" fill={`url(#p${u})`} stroke="#d98bb5" strokeWidth="1.5" />
      <circle cx="35" cy="79" r="6" fill="#dfeaee" stroke="#8aa3ad" />
      {keys.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="3.6" fill="#e9f2f5" stroke="#8aa3ad" strokeWidth=".8" />)}
    </svg>
  );
}

function Landline() {
  const dots = [0, 1, 2].flatMap((i) => [0, 1, 2, 3].map((j) => [40 + j * 11, 62 + i * 9]));
  return (
    <svg viewBox="0 0 130 100">
      <rect x="10" y="48" width="110" height="44" rx="12" fill="#62E6DF" fillOpacity=".42" stroke="#fff" strokeWidth="2" />
      <rect x="14" y="22" width="102" height="22" rx="11" fill="#F5B8D7" fillOpacity=".6" stroke="#fff" strokeWidth="2" />
      <circle cx="26" cy="33" r="7" fill="#fff" fillOpacity=".5" />
      <circle cx="104" cy="33" r="7" fill="#fff" fillOpacity=".5" />
      {dots.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="3" fill="#fff" fillOpacity=".85" />)}
      <path d="M118 44c10 4-6 8 4 12s-6 8 4 12" fill="none" stroke="#252C38" strokeOpacity=".5" strokeWidth="2" strokeLinecap="round" />
      <path d="M20 52c20-4 40-4 60 0" fill="none" stroke="#fff" strokeOpacity=".8" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function IPod() {
  const u = uid();
  return (
    <svg viewBox="0 0 70 110">
      <defs>
        <linearGradient id={`b${u}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#f4f8fa" /><stop offset=".5" stopColor="#ffffff" /><stop offset="1" stopColor="#cfdde2" />
        </linearGradient>
      </defs>
      <rect x="6" y="4" width="58" height="102" rx="10" fill={`url(#b${u})`} stroke="#9fb7c0" strokeWidth="1.5" />
      <rect x="13" y="11" width="44" height="34" rx="3" fill="#A4E9EF" stroke="#252C38" strokeOpacity=".5" />
      <rect x="17" y="16" width="24" height="3" rx="1.5" fill="#252C38" opacity=".7" />
      <rect x="17" y="23" width="30" height="2.5" rx="1.2" fill="#252C38" opacity=".35" />
      <rect x="17" y="29" width="20" height="2.5" rx="1.2" fill="#252C38" opacity=".35" />
      <circle cx="35" cy="77" r="22" fill="#e4edf0" stroke="#9fb7c0" />
      <circle cx="35" cy="77" r="8" fill="#fff" stroke="#9fb7c0" />
      <circle cx="35" cy="58" r="1.6" fill="#F5B8D7" />
    </svg>
  );
}

function Earphones() {
  return (
    <svg viewBox="0 0 120 90">
      <path d="M24 29C24 62 60 44 60 70M96 29C96 62 60 44 60 70" fill="none" stroke="#f7f5ec" strokeWidth="3" strokeLinecap="round" />
      <path d="M24 29C24 62 60 44 60 70M96 29C96 62 60 44 60 70" fill="none" stroke="#9fb7c0" strokeOpacity=".5" strokeWidth="1" strokeLinecap="round" />
      <circle cx="24" cy="20" r="11" fill="#fff" stroke="#9fb7c0" />
      <circle cx="24" cy="20" r="6" fill="#F5B8D7" />
      <circle cx="96" cy="20" r="11" fill="#fff" stroke="#9fb7c0" />
      <circle cx="96" cy="20" r="6" fill="#F5B8D7" />
      <rect x="56" y="70" width="8" height="16" rx="2" fill="#c8dce1" stroke="#8aa3ad" />
    </svg>
  );
}

function MiniCD() {
  const u = uid();
  return (
    <svg viewBox="0 0 80 80">
      <defs>
        <linearGradient id={`c${u}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" /><stop offset=".25" stopColor="#62E6DF" /><stop offset=".5" stopColor="#F5B8D7" />
          <stop offset=".75" stopColor="#c8dce1" /><stop offset="1" stopColor="#ffffff" />
        </linearGradient>
      </defs>
      <circle cx="40" cy="40" r="36" fill={`url(#c${u})`} stroke="#8aa3ad" strokeWidth="1.5" />
      <circle cx="40" cy="40" r="26" fill="none" stroke="#fff" strokeOpacity=".6" />
      <circle cx="40" cy="40" r="16" fill="#fff" fillOpacity=".55" stroke="#8aa3ad" />
      <circle cx="40" cy="40" r="6" fill="#F7F5EC" stroke="#8aa3ad" />
      <path d="M14 28A28 28 0 0 1 32 13" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".9" />
    </svg>
  );
}

function Cursor() {
  return (
    <svg viewBox="0 0 40 52" shapeRendering="crispEdges">
      <path d="M7 5v38l9-8 7 15 7-3-7-15h12z" fill="#F5B8D7" />
      <path d="M4 2v38l9-8 7 15 7-3-7-15h12z" fill="#ffffff" stroke="#252C38" strokeWidth="3" strokeLinejoin="miter" />
    </svg>
  );
}

function Heart() {
  return (
    <svg viewBox="0 0 9 8" shapeRendering="crispEdges">
      <path fill="#F5B8D7" d="M1 0h2v1H1zM6 0h2v1H6zM0 1h4v1H0zM5 1h4v1H5zM0 2h9v2H0zM1 4h7v1H1zM2 5h5v1H2zM3 6h3v1H3zM4 7h1v1H4z" />
      <path fill="#fff" d="M1 1h1v1H1z" />
    </svg>
  );
}

function Star() {
  return (
    <svg viewBox="0 0 7 7" shapeRendering="crispEdges">
      <path fill="#62E6DF" d="M3 0h1v2H3zM2 2h3v1H2zM0 3h7v1H0zM2 4h3v1H2zM1 5h2v1H1zM4 5h2v1H4zM1 6h1v1H1zM5 6h1v1H5z" />
      <path fill="#fff" d="M3 2h1v1H3z" />
    </svg>
  );
}

function Sparkle() {
  const u = uid();
  return (
    <svg viewBox="0 0 40 40">
      <defs>
        <linearGradient id={`k${u}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" /><stop offset=".6" stopColor="#A4E9EF" /><stop offset="1" stopColor="#F5B8D7" />
        </linearGradient>
      </defs>
      <path d="M20 1c1.5 11 7.5 17.5 19 19-11.5 1.5-17.5 8-19 19-1.5-11-7.5-17.5-19-19C12.5 18.5 18.5 12 20 1z" fill={`url(#k${u})`} stroke="#fff" strokeWidth="1" />
    </svg>
  );
}

const OBJECTS = {
  digicam: Digicam,
  flip: FlipPhone,
  landline: Landline,
  ipod: IPod,
  earphones: Earphones,
  cd: MiniCD,
  cursor: Cursor,
  heart: Heart,
  star: Star,
  sparkle: Sparkle,
};

export const DECO_KINDS = ['digicam', 'flip', 'cd', 'ipod', 'earphones', 'landline'];

export function Deco({ kind, className = '', depth = 10, r = '0deg' }) {
  const Obj = OBJECTS[kind];
  if (!Obj) return null;
  const pix = kind === 'heart' || kind === 'star' ? 'pix' : '';
  return (
    <span className={`deco ${pix} ${className}`} aria-hidden="true" style={{ '--depth': depth, '--r': r }}>
      <Obj />
    </span>
  );
}

export function Notif({ children, className = '' }) {
  return (
    <span className={`notif ${className}`} aria-hidden="true">
      <i /> {children}
    </span>
  );
}

export function Tape({ children, tone = 'chrome', flip = false }) {
  const t = `${children} \u2726 `.repeat(6);
  return (
    <div className={`tape ${tone} ${flip ? 'flip' : ''}`} aria-hidden="true">
      <div className="tape-track"><span>{t}</span><span>{t}</span></div>
    </div>
  );
}
