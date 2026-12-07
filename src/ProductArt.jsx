import { useId } from 'react';

const HEIGHT = { Short: 46, Medium: 58, Long: 72, XL: 82 };
const HALF = 13;

function nailPath(shape, h) {
  const t = -h / 2;
  const b = h / 2;
  const w = HALF;
  const base = `Q 0 ${b + 5} ${-w} ${b} Z`;
  switch ((shape || '').toLowerCase()) {
    case 'square':
      return `M ${-w} ${b} V ${t + 3} Q ${-w} ${t} ${-w + 3} ${t} H ${w - 3} Q ${w} ${t} ${w} ${t + 3} V ${b} ${base}`;
    case 'round':
      return `M ${-w} ${b} V ${t + w} A ${w} ${w} 0 0 1 ${w} ${t + w} V ${b} ${base}`;
    case 'oval':
      return `M ${-w} ${b} V ${t + h * 0.3} Q ${-w} ${t} 0 ${t} Q ${w} ${t} ${w} ${t + h * 0.3} V ${b} ${base}`;
    case 'stiletto':
      return `M ${-w} ${b} V ${t + h * 0.35} L 0 ${t} L ${w} ${t + h * 0.35} V ${b} ${base}`;
    case 'coffin':
      return `M ${-w} ${b} V ${t + h * 0.5} L ${-w * 0.55} ${t} H ${w * 0.55} L ${w} ${t + h * 0.5} V ${b} ${base}`;
    case 'ballerina':
      return `M ${-w} ${b} V ${t + h * 0.3} L ${-w * 0.4} ${t} H ${w * 0.4} L ${w} ${t + h * 0.3} V ${b} ${base}`;
    default:
      return `M ${-w} ${b} V ${t + h * 0.45} Q ${-w} ${t + h * 0.12} 0 ${t} Q ${w} ${t + h * 0.12} ${w} ${t + h * 0.45} V ${b} ${base}`;
  }
}

const LAYOUTS = [
  [[-60, 18, -14], [-30, 0, -6], [0, -6, 0], [30, 0, 6], [60, 18, 14]],
  [[-48, 10, -30], [-16, -4, -12], [16, -4, 12], [48, 10, 30], [0, 44, 0]],
];

export default function ProductArt({ color, variant = 0, shape = 'Almond', length = 'Medium', finish = '' }) {
  const uid = useId().replace(/:/g, '');
  const bg = `bg${uid}`;
  const g = `g${uid}`;
  const h = HEIGHT[length] || 58;
  const d = nailPath(shape, h);
  const shiny = /chrome|mirror|metal|holo/i.test(finish);
  const matte = /matte/i.test(finish);
  return (
    <svg viewBox="0 0 200 250" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <radialGradient id={bg} cx="50%" cy="35%" r="80%">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.6" stopColor="#F7F5EC" />
          <stop offset="1" stopColor="#A4E9EF" />
        </radialGradient>
        <linearGradient id={g} x1="0" y1="0" x2="1" y2="1">
          {shiny ? (
            <>
              <stop offset="0" stopColor="#ffffff" />
              <stop offset="0.28" stopColor={color} />
              <stop offset="0.5" stopColor="#ffffff" stopOpacity="0.85" />
              <stop offset="0.75" stopColor={color} />
              <stop offset="1" stopColor={color} />
            </>
          ) : (
            <>
              <stop offset="0" stopColor="#ffffff" stopOpacity={matte ? 0.2 : 0.9} />
              <stop offset="0.4" stopColor={color} />
              <stop offset="1" stopColor={color} />
            </>
          )}
        </linearGradient>
      </defs>
      <rect width="200" height="250" fill={`url(#${bg})`} />
      <circle cx={variant ? 46 : 152} cy="58" r="22" fill="#fff" fillOpacity="0.35" stroke="#fff" strokeOpacity="0.9" />
      <circle cx={variant ? 160 : 40} cy="205" r="10" fill="#fff" fillOpacity="0.35" stroke="#fff" strokeOpacity="0.9" />
      <g transform="translate(100 125)">
        {LAYOUTS[variant].map(([x, y, r], i) => (
          <g key={i} transform={`translate(${x} ${y}) rotate(${r})`}>
            <path d={d} fill={`url(#${g})`} stroke="#252C38" strokeOpacity="0.3" />
            {!matte && <rect x={-HALF + 5} y={-h / 2 + h * 0.4} width="4" height={h * 0.35} rx="2" fill="#fff" fillOpacity="0.7" />}
          </g>
        ))}
      </g>
    </svg>
  );
}
