import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import one from './assets/universe-stickers/1.png';
import two from './assets/universe-stickers/2.png';
import three from './assets/universe-stickers/3.png';
import four from './assets/universe-stickers/4.png';
import five from './assets/universe-stickers/5.png';
import './custom-stickers.css';

const stickers = [[one, '12%', '10deg'], [two, '50%', '-8deg'], [three, '87%', '7deg'], [four, '23%', '-10deg'], [five, '77%', '9deg']];

export default function ScrapbookStickers() {
  const [target, setTarget] = useState(null);
  useEffect(() => {
    const root = document.getElementById('root');
    const sync = () => setTarget(root.querySelector('#universe .gallery'));
    sync();
    const watch = new MutationObserver(sync);
    watch.observe(root, { subtree: true, childList: true });
    return () => watch.disconnect();
  }, []);
  return target && createPortal(
    <div className="scrap-stickers custom-stickers" aria-hidden="true">
      {stickers.map(([src, x, tilt], index) => (
        <img key={src} className={index < 3 ? 'sticker-top' : 'sticker-bottom'} src={src} alt="" loading="lazy" decoding="async" draggable={false} style={{ '--x': x, '--tilt': tilt }} />
      ))}
    </div>, target
  );
}
