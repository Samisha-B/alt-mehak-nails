import { FINGERS } from '../data.js';
import { recommend } from '../sizing.js';

export const FINGER_LIST = FINGERS;
export const colOf = (f) => f + '_mm';
export const emptyVals = () => Object.fromEntries(FINGERS.map((f) => [f, '']));

export function valid(values) {
  return FINGERS.every((f) => {
    const n = Number(values[f]);
    return values[f] !== '' && values[f] != null && isFinite(n) && n >= 5 && n <= 25;
  });
}

// Same logic as the Size Finder: the size that fits most of the nails
export function suggest(values) {
  try {
    return recommend({ left: values, right: values }).size;
  } catch (e) {
    return null;
  }
}

export function toRow(values) {
  const r = {};
  FINGERS.forEach((f) => {
    r[colOf(f)] = Number(values[f]);
  });
  r.suggested_size = suggest(values);
  return r;
}

export function fromRow(row) {
  const v = {};
  FINGERS.forEach((f) => {
    v[f] = row[colOf(f)] == null ? '' : String(row[colOf(f)]);
  });
  return v;
}

export const PREF_KEY = 'an_pref_size';
export function getPref() {
  try {
    return localStorage.getItem(PREF_KEY) || '';
  } catch (e) {
    return '';
  }
}
export function setPref(size) {
  try {
    if (size) localStorage.setItem(PREF_KEY, size);
    else localStorage.removeItem(PREF_KEY);
  } catch (e) {
    /* storage blocked */
  }
}
