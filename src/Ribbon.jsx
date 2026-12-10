const SEP = ['✦', '♥', '★', '✿', '♡'];

export default function Ribbon({ items, tone = 'pink', rot = -3, dir = 1, speed = 30, size = 'md', className = '' }) {
  const reps = Math.max(3, Math.ceil(9 / items.length));
  const half = [];
  for (let r = 0; r < reps; r++) {
    items.forEach((t, i) => {
      half.push(
        <span key={r + '-' + i} className={'yx-rt ' + (i % 2 ? 'alt' : '')}>
          {t}<i className='yx-rs'>{SEP[(i + r) % SEP.length]}</i>
        </span>
      );
    });
  }
  // The wrapper has zero height and sits ON the join between two sections; the tilted band is centred on that line.
  return (
    <div className={'yx-rwrap s-' + size + ' ' + className} aria-hidden='true' style={{ '--rot': rot + 'deg', '--sp': speed + 's', '--dir': dir > 0 ? 'normal' : 'reverse' }}>
      <div className={'yx-rband t-' + tone}>
        <div className='yx-rtrack'>
          <div className='yx-rhalf'>{half}</div>
          <div className='yx-rhalf'>{half}</div>
        </div>
      </div>
    </div>
  );
}
