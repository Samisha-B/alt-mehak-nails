import { useId } from 'react';
import { Deco } from './Y2K.jsx';

function ChromeStar() {
  const u = useId().replace(/:/g, '');
  return (
    <svg viewBox='0 0 60 60'>
      <defs>
        <linearGradient id={'c' + u} x1='0' y1='0' x2='1' y2='1'>
          <stop offset='0' stopColor='#fff' /><stop offset='.35' stopColor='#9fb7c0' /><stop offset='.55' stopColor='#fff' /><stop offset='.8' stopColor='#62E6DF' /><stop offset='1' stopColor='#c8dce1' />
        </linearGradient>
      </defs>
      <path d='M30 2 37 22 58 30 37 38 30 58 23 38 2 30 23 22Z' fill={'url(#c' + u + ')'} stroke='#111' strokeWidth='2.5' strokeLinejoin='round' />
    </svg>
  );
}

function Butterfly() {
  return (
    <svg viewBox='0 0 80 60'>
      <g stroke='#111' strokeWidth='2.5' strokeLinejoin='round'>
        <path d='M40 30C28 4 4 4 6 24C8 38 24 40 40 30Z' fill='#ff7ac0' />
        <path d='M40 30C52 4 76 4 74 24C72 38 56 40 40 30Z' fill='#ff7ac0' />
        <path d='M40 32C26 36 14 52 24 56C34 58 40 44 40 32Z' fill='#62E6DF' />
        <path d='M40 32C54 36 66 52 56 56C46 58 40 44 40 32Z' fill='#62E6DF' />
        <rect x='38' y='16' width='4' height='34' rx='2' fill='#111' />
      </g>
      <path d='M39 16C36 8 32 6 30 4M41 16C44 8 48 6 50 4' stroke='#111' strokeWidth='2' fill='none' strokeLinecap='round' />
      <circle cx='20' cy='20' r='4' fill='#fff' opacity='.8' /><circle cx='60' cy='20' r='4' fill='#fff' opacity='.8' />
    </svg>
  );
}

function Flower() {
  return (
    <svg viewBox='0 0 60 60'>
      <g stroke='#111' strokeWidth='2.5'>
        {[0, 72, 144, 216, 288].map((a) => (
          <circle key={a} cx={30 + 15 * Math.cos((a * Math.PI) / 180)} cy={30 + 15 * Math.sin((a * Math.PI) / 180)} r='11' fill='#A4E9EF' />
        ))}
        <circle cx='30' cy='30' r='8' fill='#ffe066' />
      </g>
    </svg>
  );
}

function Heart() {
  return (
    <svg viewBox='0 0 60 60'>
      <path d='M30 54C4 34 2 12 18 8C26 6 30 12 30 16C30 12 34 6 42 8C58 12 56 34 30 54Z' fill='#ff2e93' stroke='#111' strokeWidth='2.5' strokeLinejoin='round' />
      <ellipse cx='19' cy='17' rx='6' ry='3.5' fill='#fff' opacity='.85' transform='rotate(-30 19 17)' />
    </svg>
  );
}

const ART = { star: ChromeStar, butterfly: Butterfly, flower: Flower, heart: Heart };

export default function Sticker({ kind, className = '', r = 0, w = 64, delay = 0 }) {
  const A = ART[kind];
  return (
    <span className={'yx-sticker ' + className} aria-hidden='true' style={{ '--r': r + 'deg', '--w': w + 'px', '--dl': delay + 's' }}>
      {A ? <A /> : <Deco kind={kind} className='w-m' depth={0} r='0deg' />}
    </span>
  );
}
