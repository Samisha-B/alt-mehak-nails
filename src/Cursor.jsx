import { useEffect, useRef } from 'react';
import './trail.css';

// The grey cursor dot is gone. Instead the pointer leaves a short pink sparkle trail (mouse only; off for touch and for prefers-reduced-motion).
// A small pool of sparkles is reused; each one animates transform + opacity only, and spawning is paced inside one requestAnimationFrame loop.
const N = 16;

export default function Cursor() {
  const box = useRef(null);
  useEffect(() => {
    const ok = window.matchMedia('(pointer: fine)').matches && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!ok) return undefined;
    const dots = Array.from(box.current.children);
    let mx = 0, my = 0, lx = -99, ly = -99, last = 0, pi = 0, raf = 0, moved = false;
    const mv = (e) => { mx = e.clientX; my = e.clientY; moved = true; };
    const loop = (t) => {
      raf = requestAnimationFrame(loop);
      if (!moved || t - last < 45 || Math.hypot(mx - lx, my - ly) < 10) return;
      last = t; lx = mx; ly = my; moved = false;
      const el = dots[pi++ % dots.length];
      if (!el.animate) return;
      el.getAnimations().forEach((a) => a.cancel());
      const dx = (Math.random() - 0.5) * 26;
      el.animate(
        [
          { transform: 'translate3d(' + mx + 'px,' + my + 'px,0) scale(.3) rotate(0deg)', opacity: 1 },
          { transform: 'translate3d(' + (mx + dx) + 'px,' + (my + 22) + 'px,0) scale(1) rotate(90deg)', opacity: 0 },
        ],
        { duration: 600, easing: 'ease-out' }
      );
    };
    window.addEventListener('mousemove', mv, { passive: true });
    raf = requestAnimationFrame(loop);
    return () => { window.removeEventListener('mousemove', mv); cancelAnimationFrame(raf); };
  }, []);
  return (
    <div ref={box} className='sp-trail' aria-hidden='true'>
      {Array.from({ length: N }, (_, i) => <span key={i} className={'sp-dot d' + (i % 3)}>✦</span>)}
    </div>
  );
}
