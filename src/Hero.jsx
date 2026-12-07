import { useEffect, useState } from 'react';
import { REELS } from './media.js';
import { Deco } from './Y2K.jsx';
import Clip from './Clip.jsx';

const FALLBACK = [
  { id: 'f1', title: 'GRWM', tone: 'a' },
  { id: 'f2', title: 'outfit check', tone: 'b' },
  { id: 'f3', title: 'nail reel', tone: 'c' },
  { id: 'f4', title: 'photo dump', tone: 'd' },
  { id: 'f5', title: 'behind the scenes', tone: 'e' },
  { id: 'f6', title: 'flash portrait', tone: 'a' },
];

const SLOTS = [
  { w: '48%', x: '2%', y: '4%', r: '-5deg' },
  { w: '38%', x: '56%', y: '0%', r: '4deg' },
  { w: '34%', x: '10%', y: '58%', r: '3deg' },
  { w: '44%', x: '50%', y: '40%', r: '-3deg' },
];

function ReelCard({ reel, slot, i }) {
  const Tag = reel.href ? 'a' : 'div';
  const props = reel.href
    ? { href: reel.href, target: '_blank', rel: 'noopener noreferrer', 'aria-label': `Open reel: ${reel.title}` }
    : {};
  return (
    <Tag className="reel" style={{ '--x': slot.x, '--y': slot.y, '--w': slot.w, '--r': slot.r, '--i': i }} {...props}>
      <div key={reel.id} className={`swap rt-${reel.tone || 'a'}`}>
        {reel.video ? (
          <Clip src={reel.video} poster={reel.thumb} />
        ) : (
          reel.thumb && <img src={reel.thumb} alt="" loading="lazy" />
        )}
        <span className="play" aria-hidden="true">▶</span>
        <span className="cap"><i>REEL</i>{reel.title}</span>
      </div>
    </Tag>
  );
}

export default function Hero() {
  const list = REELS.length ? REELS : FALLBACK;
  const [off, setOff] = useState(0);

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || list.length <= SLOTS.length) return;
    const t = setInterval(() => setOff((o) => (o + 1) % list.length), 6000);
    return () => clearInterval(t);
  }, [list.length]);

  const slots = SLOTS.slice(0, Math.min(SLOTS.length, list.length));

  return (
    <section className="hero" id="hero">
      <div className="bubbles" aria-hidden="true">
        <span className="bubble b1" /><span className="bubble b2" /><span className="bubble b3" />
      </div>
      <div className="hero-copy">
        <p className="micro">heLLooOOOoooooo</p>
        <h1>
          <span className="ln" style={{ '--i': 0 }}>WASSUP</span>
          <span className="ln" style={{ '--i': 1 }}>WASSUP</span>
          <span className="ln last" style={{ '--i': 2 }}>WASSUP!!!</span>
        </h1>
        <p className="tag">the internet's favourite nail addiction.</p>
        <div className="cta-row">
          <a className="btn pink big-btn" href="#collections">Shop the press-ons</a>
          <a className="btn glass-btn" href="#size">Find your size</a>
        </div>
        <div className="hero-labels" aria-hidden="true">
          <span className="chip"><i className="dot" /> ALT MEHAK IS ONLINE</span>
          <span className="chip">vol. 01</span>
        </div>
      </div>
      <div className="hero-art">
        <div className="reels" aria-label="Alt Mehak reels">
          {slots.map((slot, i) => (
            <ReelCard key={i} reel={list[(off + i) % list.length]} slot={slot} i={i} />
          ))}
        </div>
        <Deco kind="digicam" className="h-cam" r="-10deg" depth={18} />
        <Deco kind="sparkle" className="h-sp" r="8deg" depth={22} />
        <Deco kind="heart" className="h-ht" r="-8deg" depth={14} />
      </div>
    </section>
  );
}
