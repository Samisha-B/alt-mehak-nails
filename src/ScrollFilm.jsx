import { useEffect, useRef, useState } from 'react';
import { CAMPAIGN } from './media.js';

export default function ScrollFilm() {
  const wrap = useRef(null);
  const stick = useRef(null);
  const vid = useRef(null);
  const count = useRef(null);
  const [failed, setFailed] = useState(false);
  const [reduce] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const hasVideo = Boolean(CAMPAIGN.src) && !failed;

  useEffect(() => {
    if (reduce) return;
    const navH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) || 64;
    let raf = 0, target = 0, cur = 0, run = false;

    const paint = () => {
      const v = vid.current;
      if (v && isFinite(v.duration) && v.duration > 0) {
        const t = cur * v.duration;
        if (Math.abs(v.currentTime - t) > 0.03) v.currentTime = t;
      }
      if (count.current) count.current.textContent = `FRAME ${String(Math.round(cur * 240)).padStart(4, '0')} / 0240`;
      if (stick.current) stick.current.style.setProperty('--p', cur.toFixed(4));
    };
    const tick = () => {
      cur += (target - cur) * 0.1;
      if (Math.abs(target - cur) < 0.0004) {
        cur = target;
        run = false;
      }
      paint();
      if (run) raf = requestAnimationFrame(tick);
    };
    const onScroll = () => {
      const r = wrap.current.getBoundingClientRect();
      const total = Math.max(1, r.height - stick.current.offsetHeight);
      target = Math.min(1, Math.max(0, (navH - r.top) / total));
      if (!run) {
        run = true;
        raf = requestAnimationFrame(tick);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    onScroll();
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      cancelAnimationFrame(raf);
    };
  }, [reduce, hasVideo]);

  return (
    <section id="film" className={`film ${reduce ? 'static' : ''}`} ref={wrap} aria-label="Campaign film">
      <div className="film-stick" ref={stick}>
        {hasVideo ? (
          <video
            ref={vid}
            src={CAMPAIGN.src}
            poster={CAMPAIGN.poster || undefined}
            muted
            playsInline
            preload="auto"
            controls={reduce}
            onError={() => setFailed(true)}
          />
        ) : (
          <div className="film-fallback" aria-hidden="true">
            <span className="fb-orb" /><span className="fb-orb o2" /><span className="fb-orb o3" />
          </div>
        )}
        <div className="film-ui">
          <div className="film-top">
            <span className="chip dark">● REC</span>
            <span className="chip dark" ref={count}>FRAME 0000 / 0240</span>
          </div>
          <p className="chip dark film-say">scroll to move through her world ↓</p>
        </div>
      </div>
    </section>
  );
}
