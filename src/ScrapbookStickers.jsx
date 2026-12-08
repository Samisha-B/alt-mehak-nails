import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { UNIVERSE_ITEMS } from './media.js';
import { Deco } from './Y2K.jsx';

const stickers = [['portrait', 'flash diary', 'portrait'], ['outfit', 'outfit files', 'outfit'], ['nails', 'nail notes', 'nails']];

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
    <div className="scrap-stickers" aria-hidden="true">
      <Deco kind="digicam" className="scrap-camera" r="-9deg" depth={4} />
      <Deco kind="flip" className="scrap-phone" r="11deg" depth={3} />
      <Deco kind="heart" className="scrap-heart" r="-10deg" depth={0} />
      <Deco kind="sparkle" className="scrap-sparkle" r="8deg" depth={0} />
      {stickers.map(([id, caption, position]) => {
        const photo = UNIVERSE_ITEMS.find((item) => item.id === id)?.src;
        return photo && <div key={id} className={`scrap-photo scrap-${position}`}><span><img src={photo} alt="" loading="lazy" decoding="async" /></span><small>{caption}</small></div>;
      })}
    </div>, target
  );
}
