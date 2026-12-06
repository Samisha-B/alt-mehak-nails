import { useEffect } from 'react';

export function useFx(dep) {
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const els = document.querySelectorAll('.reveal');
    if (reduce || !('IntersectionObserver' in window)) {
      els.forEach((e) => e.classList.add('in'));
      return;
    }
    document.documentElement.classList.add('fx');
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add('in');
            io.unobserve(en.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [dep]);

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() =>
        document.documentElement.style.setProperty('--sy', String(Math.min(window.scrollY, 1200)))
      );
    };
    const fine = window.matchMedia('(pointer: fine)').matches && !reduce;
    const mv = (e) => {
      const b = e.target.closest && e.target.closest('.btn:not(:disabled)');
      if (!b) return;
      const r = b.getBoundingClientRect();
      b.style.setProperty('--mx', `${(e.clientX - (r.left + r.width / 2)) * 0.12}px`);
      b.style.setProperty('--my', `${(e.clientY - (r.top + r.height / 2)) * 0.18}px`);
    };
    const lv = (e) => {
      const b = e.target.closest && e.target.closest('.btn');
      if (b) {
        b.style.setProperty('--mx', '0px');
        b.style.setProperty('--my', '0px');
      }
    };
    if (!reduce) window.addEventListener('scroll', onScroll, { passive: true });
    if (fine) {
      document.addEventListener('mousemove', mv);
      document.addEventListener('mouseout', lv);
    }
    return () => {
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('mousemove', mv);
      document.removeEventListener('mouseout', lv);
      cancelAnimationFrame(raf);
    };
  }, []);
}
