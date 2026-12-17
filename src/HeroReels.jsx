import { useCallback, useEffect, useRef, useState } from "react";
import { REELS } from "./media.js";
import "./heroreels.css";

/*
  Interactive iPod reels.
  Layer 1: .hr-screen  (video feed, clipped to the iPod's screen)
  Layer 2: .hr-frame   (transparent PNG of the hand + iPod, sits above)
  Put the PNG at public/ipod-hand.png. Screen rect is set in heroreels.css.
*/

const FALLBACK = ["GRWM", "nail reel", "chrome set", "press-on pov", "outfit check", "alt after dark"].map(
  (title, i) => ({ id: "f" + i, title, video: null, thumb: null })
);

export default function HeroReels() {
  const list = REELS.length ? REELS : FALLBACK;
  const n = list.length;
  const [active, setActive] = useState(0);
  const [dragging, setDragging] = useState(false);
  const screen = useRef(null);
  const drag = useRef({ y: 0, id: null, moved: 0 });
  const lock = useRef(0);
  const [visible, setVisible] = useState(true);

  const go = useCallback(
    (dir) => {
      const t = Date.now();
      if (t - lock.current < 650) return;
      lock.current = t;
      setActive((a) => (a + dir + n) % n);
    },
    [n]
  );

  useEffect(() => {
    const el = screen.current;
    if (!el) return undefined;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const el = screen.current;
    if (!el) return undefined;
    const onWheel = (e) => {
      if (Math.abs(e.deltaY) < 8) return;
      e.preventDefault();
      go(e.deltaY > 0 ? 1 : -1);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [go]);

  useEffect(() => {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const vids = screen.current ? screen.current.querySelectorAll("video") : [];
    vids.forEach((v, i) => {
      if (i === active && visible && !calm) {
        v.muted = true;
        const p = v.play();
        if (p && p.catch) p.catch(() => {});
      } else {
        v.pause();
        if (i !== active) v.currentTime = 0;
      }
    });
  }, [active, visible]);

  const down = (e) => {
    drag.current = { y: e.clientY, id: e.pointerId, moved: 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
  };
  const move = (e) => {
    if (drag.current.id !== e.pointerId) return;
    const h = e.currentTarget.clientHeight || 1;
    const dy = Math.max(-h * 0.6, Math.min(h * 0.6, e.clientY - drag.current.y));
    drag.current.moved = dy;
    e.currentTarget.style.setProperty("--drag", dy + "px");
  };
  const up = (e) => {
    if (drag.current.id !== e.pointerId) return;
    const dy = drag.current.moved;
    drag.current.id = null;
    setDragging(false);
    e.currentTarget.style.setProperty("--drag", "0px");
    if (Math.abs(dy) > 40) {
      lock.current = 0;
      go(dy < 0 ? 1 : -1);
    }
  };
  const key = (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowRight") { e.preventDefault(); go(1); }
    if (e.key === "ArrowUp" || e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
  };

  const place = (i) => {
    let d = (((i - active) % n) + n) % n;
    if (d > n / 2) d -= n;
    return d;
  };

  return (
    <div className="hr-scene" role="region" aria-roledescription="carousel" aria-label="Alt Mehak nail reels">
      <div
        className={"hr-screen" + (dragging ? " dragging" : "")}
        ref={screen}
        tabIndex={0}
        onKeyDown={key}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        aria-label="Scroll to browse nail reels"
      >
        {list.map((r, i) => {
          const d = place(i);
          const c = Math.max(-1, Math.min(1, d));
          return (
            <div
              key={r.id}
              className={"hr-item rt-" + "abcde"[i % 5] + (d === 0 ? " on" : "")}
              style={{ "--o": c, visibility: Math.abs(d) > 1 ? "hidden" : "visible" }}
              aria-hidden={d !== 0}
            >
              {r.video ? (
                <video
                  src={r.video}
                  poster={r.thumb || undefined}
                  muted
                  loop
                  playsInline
                  preload={Math.abs(d) <= 1 ? "auto" : "metadata"}
                  draggable={false}
                />
              ) : r.thumb ? (
                <img src={r.thumb} alt="" draggable={false} />
              ) : (
                <span className="hr-ph">{r.title}</span>
              )}
              <span className="hr-cap">{r.title}</span>
            </div>
          );
        })}
        <span className="hr-dots" aria-hidden="true">
          {list.map((r, i) => (
            <i key={r.id} className={i === active ? "on" : ""} />
          ))}
        </span>
      </div>
      <img className="hr-frame" src="/ipod-hand.png" alt="Hand holding a pink iPod" draggable={false} />
    </div>
  );
}
