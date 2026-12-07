import { useEffect, useRef } from 'react';

export default function Cursor() {
  const ref = useRef(null);
  useEffect(() => {
    const ok =
      window.matchMedia('(pointer: fine)').matches &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!ok) return;
    const el = ref.current;
    el.style.display = 'block';
    let x = 0, y = 0, cx = 0, cy = 0, raf = 0;
    const move = (e) => { x = e.clientX; y = e.clientY; };
    const over = (e) => {
      el.classList.toggle('hot', Boolean(e.target.closest && e.target.closest('a, button, input, select, [role="button"]')));
    };
    const loop = () => {
      cx += (x - cx) * 0.2;
      cy += (y - cy) * 0.2;
      el.style.transform = `translate(${cx - 9}px, ${cy - 9}px)`;
      raf = requestAnimationFrame(loop);
    };
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseover', over);
    loop();
    return () => {
      window.removeEventListener('mousemove', move);
      window.removeEventListener('mouseover', over);
      cancelAnimationFrame(raf);
    };
  }, []);
  return <div ref={ref} className="cursor" aria-hidden="true" />;
}
