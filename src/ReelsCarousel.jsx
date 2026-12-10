import { useRef } from 'react';
import { REELS } from './media.js';
import { SOCIALS } from './site.js';
import Sticker from './Stickers.jsx';

const FALLBACK = ['GRWM', 'outfit check', 'nail reel', 'photo dump', 'behind the scenes', 'pov: press-ons'].map((title, i) => ({ id: 'f' + i, title }));

function Card({ reel }) {
  const vid = useRef(null);
  const Tag = reel.href ? 'a' : 'div';
  const props = reel.href ? { href: reel.href, target: '_blank', rel: 'noopener noreferrer', 'aria-label': 'Open reel: ' + reel.title } : {};
  const play = () => { if (vid.current) { const p = vid.current.play(); if (p && p.catch) p.catch(() => {}); } };
  const stop = () => { if (vid.current) vid.current.pause(); };
  return (
    <li className='yx-reel-li'>
      <Tag className='yx-reel' {...props} onMouseEnter={play} onMouseLeave={stop} onFocus={play} onBlur={stop}>
        {reel.video ? (
          <video ref={vid} src={reel.video} poster={reel.thumb || undefined} muted loop playsInline preload={reel.thumb ? 'none' : 'metadata'} />
        ) : reel.thumb ? (
          <img src={reel.thumb} alt='' loading='lazy' draggable='false' />
        ) : (
          <span className='yx-reel-ph'>{reel.title}</span>
        )}
        <span className='yx-reel-chip'>REEL</span>
        <span className='yx-play' aria-hidden='true'>▶</span>
        <span className='yx-reel-cap'>{reel.title}</span>
      </Tag>
    </li>
  );
}

export default function ReelsCarousel() {
  const track = useRef(null);
  const list = REELS.length ? REELS : FALLBACK;
  const insta = (SOCIALS || []).find((s) => /insta/i.test(s.label));
  const go = (k) => {
    const el = track.current;
    if (el) el.scrollBy({ left: k * Math.max(240, el.clientWidth * 0.7), behavior: 'smooth' });
  };
  return (
    <section id='reels' className='section yx-reels'>
      <Sticker kind='cd' className='rs1' r={14} w={72} />
      <Sticker kind='sparkle' className='rs2' r={-10} w={44} delay={.5} />
      <p className='eyebrow'>/ reel life</p>
      <h2 className='h2'>scroll her <span className='hl'>reels</span></h2>
      <p className='lead'>GRWMs, nail drops and behind-the-scenes. Swipe, drag or use the arrows.</p>
      <ul className='yx-reels-track' ref={track} tabIndex={0} aria-label='Instagram reels carousel'>
        {list.map((r) => <Card key={r.id} reel={r} />)}
      </ul>
      <div className='yx-reels-ctl'>
        <button type='button' className='yx-arrow' aria-label='Previous reels' onClick={() => go(-1)}>‹</button>
        {insta && <a className='btn pink' href={insta.href} target='_blank' rel='noopener noreferrer'>Follow on Instagram</a>}
        <button type='button' className='yx-arrow' aria-label='Next reels' onClick={() => go(1)}>›</button>
      </div>
    </section>
  );
}
