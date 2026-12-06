import { SIZE_CHART, FINGERS } from './data.js';

const SIZES = Object.keys(SIZE_CHART);

export function closestSize(finger, mm) {
  let best = SIZES[0];
  let bestDiff = Infinity;
  for (const s of SIZES) {
    const d = Math.abs(SIZE_CHART[s][finger] - mm);
    if (d < bestDiff) {
      bestDiff = d;
      best = s;
    }
  }
  return best;
}

function mostCommon(list) {
  const counts = {};
  list.forEach((s) => (counts[s] = (counts[s] || 0) + 1));
  const max = Math.max(...Object.values(counts));
  const tied = SIZES.filter((s) => counts[s] === max);
  return { size: tied[tied.length - 1], spread: Object.keys(counts).length, counts };
}

export function recommend(values) {
  const perHand = {};
  for (const hand of ['left', 'right']) {
    perHand[hand] = FINGERS.map((f) => closestSize(f, Number(values[hand][f])));
  }
  const all = [...perHand.left, ...perHand.right];
  const { size, spread } = mostCommon(all);
  const idx = SIZES.map((s) => all.filter((x) => x === s).length);
  const used = idx.map((c, i) => (c ? i : -1)).filter((i) => i >= 0);
  const range = used.length ? used[used.length - 1] - used[0] : 0;
  return { perHand, size, spread, custom: range >= 2 };
}
