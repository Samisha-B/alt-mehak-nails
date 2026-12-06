import { useId } from 'react';

const LAYOUTS = [
  [[-60, 18, -14], [-30, 0, -6], [0, -6, 0], [30, 0, 6], [60, 18, 14]],
  [[-48, 10, -30], [-16, -4, -12], [16, -4, 12], [48, 10, 30], [0, 44, 0]],
];

export default function ProductArt({ color, variant = 0 }) {
  const uid = useId().replace(/:/g, '');
  const bg = `bg${uid}`;
  const g = `g${uid}`;
  return (
    <svg viewBox="0 0 200 250" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <radialGradient id={bg} cx="50%" cy="35%" r="80%">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.6" stopColor="#F7F5EC" />
          <stop offset="1" stopColor="#A4E9EF" />
        </radialGradient>
        <linearGradient id={g} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.9" />
          <stop offset="0.4" stopColor={color} />
          <stop offset="1" stopColor={color} />
        </linearGradient>
      </defs>
      <rect width="200" height="250" fill={`url(#${bg})`} />
      <circle cx={variant ? 46 : 152} cy="58" r="22" fill="#fff" fillOpacity="0.35" stroke="#fff" strokeOpacity="0.9" />
      <circle cx={variant ? 160 : 40} cy="205" r="10" fill="#fff" fillOpacity="0.35" stroke="#fff" strokeOpacity="0.9" />
      <g transform="translate(100 125)">
        {LAYOUTS[variant].map(([x, y, r], i) => (
          <g key={i} transform={`translate(${x} ${y}) rotate(${r})`}>
            <rect x="-13" y="-30" width="26" height="60" rx="12" fill={`url(#${g})`} stroke="#252C38" strokeOpacity="0.25" />
            <rect x="-8" y="-24" width="5" height="26" rx="2.5" fill="#fff" fillOpacity="0.7" />
          </g>
        ))}
      </g>
    </svg>
  );
}
