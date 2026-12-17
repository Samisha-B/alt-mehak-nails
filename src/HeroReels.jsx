import { useCallback, useEffect, useRef, useState } from "react";
import { REELS } from "./media.js";
import "./heroreels.css";

/*
  Interactive iPod reels.
  Layer 1: .hr-screen  (video feed, clipped to the iPod's screen)
  Layer 2: .hr-frame   (transparent PNG of the hand + iPod, sits above)
  Reels auto-advance when a video ends (or after a short timeout for images,
  load errors and blocked autoplay). Wheel / swipe / drag / arrow keys still work.
  Only the content inside the screen moves; the page never scrolls.
*/

const FALLBACK = ["GRWM", "nail reel", "chrome set", "press-on pov", "outfit check", "alt after dark"].map(
  (title, i) => ({ id: "f" + i, title, video: null, thumb: null })
);

const IMAGE_MS = 3500;
const STALL_MS = 8000;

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
    const onVis = () => setVisible(!document.hidden && el.getBoundingClientRect().bottom > 0);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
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

  // playback + auto-advance: one video plays at a time
  useEffect(() => {
    const root = screen.current;
    if (!root) return undefined;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const items = Array.from(root.querySelectorAll(".hr-item"));
    items.forEach((it, i) => {
      const v = it.querySelector("video");
      if (v && i !== active) {
        v.pause();
        try { v.currentTime = 0; } catch (e) { /* not seekable yet */ }
      }
    });
    const v = items[active] ? items[active].querySelector("video") : null;
    if (!visible || calm) {
      if (v) v.pause();
      return undefined;
    }

    let timer = 0;
    const next = () => setActive((a) => (a + 1) % n);
    const later = (ms) => {
      clearTimeout(timer);
      if (n > 1) timer = setTimeout(next, ms);
    };

    if (!v) {
      later(IMAGE_MS);
      return () => clearTimeout(timer);
    }

    v.muted = true;
    v.loop = n === 1;
    const onEnded = () => { if (n > 1) next(); };
    const onError = () => later(800);
    const onPlaying = () => clearTimeout(timer);
    v.addEventListener("ended", onEnded);
    v.addEventListener("error", onError);
    v.addEventListener("playing", onPlaying);
    try { v.currentTime = 0; } catch (e) { /* not seekable yet */ }
    const p = v.play();
    if (p && p.catch) p.catch(() => later(IMAGE_MS));
    later(STALL_MS);

    return () => {
      clearTimeout(timer);
      v.removeEventListener("ended", onEnded);
      v.removeEventListener("error", onError);
      v.removeEventListener("playing", onPlaying);
      v.pause();
    };
  }, [active, visible, n]);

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
