// Tiny event hook. Phase 2 only emits events locally (visible in the browser console in dev).
// The analytics tables and /api/track endpoint arrive with the admin insights phase and will subscribe here.
const listeners = new Set();

export function onTrack(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function track(type, data = {}) {
  const evt = { type, ...data, at: Date.now() };
  if (import.meta.env.DEV) console.debug('[track]', evt);
  listeners.forEach((fn) => {
    try {
      fn(evt);
    } catch (e) {
      /* never let analytics break the site */
    }
  });
}
