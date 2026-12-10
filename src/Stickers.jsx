import { Deco } from './Y2K.jsx';

// Every sticker is one of the ORIGINAL objects from Y2K.jsx (digicam, flip, landline, ipod, earphones, cd, cursor, heart, star, sparkle).
// Older kind names are aliased to the closest original object.
const ALIAS = { butterfly: 'flip', flower: 'ipod' };

export default function Sticker({ kind, className = '', r = 0, w = 64, delay = 0 }) {
  return (
    <span className={'yx-sticker ' + className} aria-hidden='true' style={{ '--r': r + 'deg', '--w': w + 'px', '--dl': delay + 's' }}>
      <Deco kind={ALIAS[kind] || kind} className='w-m' depth={0} r='0deg' />
    </span>
  );
}
