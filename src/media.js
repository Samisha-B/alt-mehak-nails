// Replaceable assets. Most are picked up automatically from src/assets/* (see the README in each folder).

const files = (g) =>
  Object.fromEntries(
    Object.entries(g).map(([p, u]) => [p.split('/').pop().replace(/\.[^.]+$/, ''), u])
  );

const reelThumbs = files(import.meta.glob('./assets/reels/*.{jpg,jpeg,png,webp}', { eager: true, query: '?url', import: 'default' }));
const reelVideos = files(import.meta.glob('./assets/reels/*.{mp4,webm}', { eager: true, query: '?url', import: 'default' }));
const universeFiles = files(import.meta.glob('./assets/universe/*.{jpg,jpeg,png,webp}', { eager: true, query: '?url', import: 'default' }));
const universeClips = files(import.meta.glob('./assets/universe/*.{mp4,webm}', { eager: true, query: '?url', import: 'default' }));
const coverFiles = files(import.meta.glob('./assets/collections/*.{jpg,jpeg,png,webp}', { eager: true, query: '?url', import: 'default' }));
const productFiles = files(import.meta.glob('./assets/products/*.{jpg,jpeg,png,webp}', { eager: true, query: '?url', import: 'default' }));

// Hero reel cards. A reel is a video (reel-1.mp4), an image (reel-1.jpg), or both (the image becomes the poster).
// REEL_LINKS: { 'reel-1': 'https://www.instagram.com/reel/...' } makes the card open the original reel.
export const REEL_LINKS = {};
// REEL_TITLES: { 'reel-1': 'GRWM' }
export const REEL_TITLES = {};
const TONES = ['a', 'b', 'c', 'd', 'e'];
const reelIds = [...new Set([...Object.keys(reelThumbs), ...Object.keys(reelVideos)])].sort();
export const REELS = reelIds.map((k, i) => ({
  id: k,
  title: REEL_TITLES[k] || k.replace(/[-_]+/g, ' '),
  thumb: reelThumbs[k] || null,
  video: reelVideos[k] || null,
  href: REEL_LINKS[k] || null,
  tone: TONES[i % TONES.length],
}));

// Scroll-scrubbed campaign film: public/video/campaign.mp4. If missing, the aqua placeholder shows.
// Optional poster: set poster to '/video/poster.jpg'.
export const CAMPAIGN = { src: '/video/campaign.mp4', poster: null };

// Collection covers: src/assets/collections/<collection-id>.jpg
export const COLLECTION_COVERS = coverFiles;

// Product images: src/assets/products/<id>.jpg and <id>-hover.jpg
export const PRODUCT_IMAGES = (() => {
  const out = {};
  for (const [k, u] of Object.entries(productFiles)) {
    const m = k.match(/^(\d+)(-hover)?$/);
    if (!m) continue;
    out[m[1]] = out[m[1]] || [];
    out[m[1]][m[2] ? 1 : 0] = u;
  }
  for (const id of Object.keys(out)) if (!out[id][0]) delete out[id];
  return out;
})();

// Links for the video tiles in the Universe section: { grwm: 'https://...', bts: 'https://...' }
export const UNIVERSE_LINKS = {};

// Universe scrapbook. Photos: src/assets/universe/<id>.jpg. Looping muted clips: src/assets/universe/<id>.mp4.
export const UNIVERSE_ITEMS = [
  { id: 'grwm', label: 'GRWM', caption: 'get ready with me', sticker: 'GRWM', rot: '-2deg', video: true },
  { id: 'outfit', label: 'OUTFIT CHECK', caption: 'outfit check, girl', sticker: '', rot: '1.5deg' },
  { id: 'portrait', label: 'FLASH PORTRAIT', caption: 'flash on, no filter', sticker: 'ALT PICK', rot: '2deg' },
  { id: 'bts', label: 'BEHIND THE SCENES', caption: 'behind the scenes', sticker: '', rot: '-1.5deg', video: true },
  { id: 'nails', label: 'NAIL CLOSE-UP', caption: 'nails of the week', sticker: 'NEW', rot: '1deg' },
  { id: 'dump', label: 'PHOTO DUMP', caption: 'photo dump #01', sticker: '', rot: '-2.5deg' },
  { id: 'fit', label: 'FIT PIC', caption: 'excuze moi', sticker: '', rot: '2deg' },
].map((t) => ({
  ...t,
  src: universeFiles[t.id] || null,
  clip: universeClips[t.id] || null,
  href: UNIVERSE_LINKS[t.id] || null,
}));
