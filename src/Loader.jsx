import { useEffect, useState } from 'react';

const LOG = ['dialing alt-nails.net...', '56k handshake ... ok', 'loading bubbles ... ok', 'connected. welcome!'];
const HELLO = 'heLLooOOOoooooo';

export default function Loader() {
  const skip =
    typeof window !== 'undefined' &&
    (sessionStorage.getItem('alt-seen') ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [show, setShow] = useState(!skip);
  const [n, setN] = useState(3);
  const [out, setOut] = useState(false);

  useEffect(() => {
    if (!show) return;
    sessionStorage.setItem('alt-seen', '1');
    let t;
    if (out) t = setTimeout(() => setShow(false), 450);
    else if (n > 0) t = setTimeout(() => setN(n - 1), 700);
    else t = setTimeout(() => setOut(true), 1700);
    return () => clearTimeout(t);
  }, [show, n, out]);

  if (!show) return null;
  return (
    <div className={`loader y2k ${out ? 'out' : ''}`} role="status" aria-label="Loading">
      <div className="bubbles" aria-hidden="true">
        <span className="bubble b1" /><span className="bubble b2" /><span className="bubble b3" />
      </div>
      <div className="window l-win">
        <div className="titlebar">loading.exe</div>
        <div className="l-body">
          {n > 0 ? (
            <p key={n} className="count" aria-hidden="true">{n}</p>
          ) : (
            <p className="hello" role="img" aria-label={HELLO}>
              {[...HELLO].map((c, i) => <span key={i} style={{ '--i': i }}>{c}</span>)}
            </p>
          )}
          <div className="pbar" aria-hidden="true">
            {Array.from({ length: 12 }, (_, i) => <i key={i} className={i < (3 - n) * 4 ? 'on' : ''} />)}
          </div>
          <p className="micro log">{LOG[3 - n]}</p>
          <button className="btn small" onClick={() => setOut(true)}>SKIP</button>
        </div>
      </div>
    </div>
  );
}
