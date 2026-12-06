import { useEffect, useState } from 'react';

export default function Loader() {
  const skip =
    typeof window !== 'undefined' &&
    (sessionStorage.getItem('alt-seen') ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [show, setShow] = useState(!skip);

  useEffect(() => {
    if (!show) return;
    sessionStorage.setItem('alt-seen', '1');
    const t = setTimeout(() => setShow(false), 1800);
    return () => clearTimeout(t);
  }, [show]);

  if (!show) return null;
  return (
    <div className="loader" role="status" aria-label="Loading">
      <div className="window">
        <div className="titlebar">loading.exe</div>
        <p className="big">heLLooOOOoooooo</p>
        <div className="bar"><span /></div>
        <button className="btn small skip" onClick={() => setShow(false)}>SKIP</button>
      </div>
    </div>
  );
}
