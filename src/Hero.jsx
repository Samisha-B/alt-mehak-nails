import { useEffect, useRef, useState } from 'react';
import { REELS } from './media.js';
import { Deco } from './Y2K.jsx';
import Clip from './Clip.jsx';

const FALLBACK = [
  { id: 'f1', title: 'GRWM', tone: 'a' },
  { id: 'f2', title: 'outfit check', tone: 'b' },
  { id: 'f3', title: 'nail reel', tone: 'c' },
  { id: 'f4', title: 'photo dump', tone: 'd' },
  { id: 'f5', title: 'behind the scenes', tone: 'e' },
];

function ReelCard({ reel, d, ad, onPick, moved }) {
  const front = d === 0;
  let Tag = 'div';
  let props = {};
  if (front && reel.href) {
    Tag = 'a';
    props = { href: reel.href, target: '_blank', rel: 'noopener noreferrer', draggable: false, 'aria-label': `Open reel: ${reel.title}` };
  } else if (!front) {
    props = {
      role: 'button',
      tabIndex: ad > 2 ? -1 : 0,
      'aria-label': `Bring forward: ${reel.title}`,
      onClick: () => { if (!moved.current) onPick(); },
      onKeyDown: (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onPick();
        }
      },
    };
  }
  return (
    <Tag
      className={`reel ${front ? 'front' : ''}`}
      data-ad={ad}
      style={{ '--s': Math.sign(d), zIndex: 10 - ad * 3 }}
      aria-hidden={ad > 2 ? true : undefined}
      {...props}
    >
      <div className={`swap rt-${reel.tone || 'a'}`}>
        {reel.video ? (
          <Clip src={reel.video} poster={reel.thumb} />
        ) : (
          reel.thumb && <img src={reel.thumb} alt="" loading="lazy" draggable="false" />
        )}
        <span className="play" aria-hidden="true">▶</span>
        <span className="cap"><i>REEL</i>{reel.title}</span>
      </div>
    </Tag>
  );
}

export default function Hero() {
  const list = REELS.length ? REELS : FALLBACK;
  const n = list.length;
  const [active, setActive] = useState(0);
  const [hold, setHold] = useState(false);
  const startX = useRef(null);
  const moved = useRef(false);

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (n < 2 || hold || reduce) return;
    const t = setInterval(() => setActive((a) => (a + 1) % n), 5000);
    return () => clearInterval(t);
  }, [n, hold]);

  const step = (k) => setActive((a) => (a + k + n) % n);

  // Signed distance from the active card; hide the exact opposite card on even counts so the stack stays symmetrical.
  const place = (i) => {
    let d = (((i - active) % n) + n) % n;
    if (d > n / 2) d -= n;
    let ad = Math.abs(d);
    if (n > 2 && n % 2 === 0 && ad === n / 2) ad = 3;
    if (ad > 2) ad = 3;
    return { d, ad };
  };

  const down = (e) => {
    startX.current = e.clientX;
    moved.current = false;
  };
  const up = (e) => {
    if (startX.current === null) return;
    const dx = e.clientX - startX.current;
    startX.current = null;
    if (Math.abs(dx) > 40) {
      moved.current = true;
      step(dx < 0 ? 1 : -1);
      setTimeout(() => { moved.current = false; }, 50);
    }
  };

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
        <div
          className="reels"
          role="group"
          aria-roledescription="carousel"
          aria-label="Alt Mehak reels"
          tabIndex={0}
          onMouseEnter={() => setHold(true)}
          onMouseLeave={() => setHold(false)}
          onPointerDown={down}
          onPointerUp={up}
          onPointerCancel={() => { startX.current = null; }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') step(1);
            if (e.key === 'ArrowLeft') step(-1);
          }}
        >
          {list.map((reel, i) => {
            const { d, ad } = place(i);
            return <ReelCard key={reel.id} reel={reel} d={d} ad={ad} moved={moved} onPick={() => setActive(i)} />;
          })}
        </div>
        {n > 1 && (
          <div className="reel-dots">
            {list.map((reel, i) => (
              <button key={reel.id} className={i === active ? 'on' : ''} aria-label={`Show reel ${i + 1}`} aria-current={i === active} onClick={() => setActive(i)} />
            ))}
          </div>
        )}
        <Deco kind="digicam" className="h-cam" r="-10deg" depth={18} />
        <Deco kind="sparkle" className="h-sp" r="8deg" depth={22} />
        <Deco kind="heart" className="h-ht" r="-8deg" depth={14} />
      </div>
    </section>
  );
}
