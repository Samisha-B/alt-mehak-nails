import { PRODUCTS } from './data.js';

// Edit collections here. Add or remove entries freely; the layout adapts.
export const COLLECTIONS = [
  { id: 'chrome-baby', name: 'Chrome Baby', tone: 'chrome', glyph: '✦', blurb: 'Metallic, chrome, reflective and futuristic nail designs.' },
  { id: 'aqua-dreams', name: 'Aqua Dreams', tone: 'aqua', glyph: '◌', blurb: 'Aqua, ocean, liquid and glossy nail designs.' },
  { id: 'alt-after-dark', name: 'Alt After Dark', tone: 'dark', glyph: '☾', blurb: 'Dark, alternative, edgy and statement nail designs.' },
  { id: 'doll-theory', name: 'Doll Theory', tone: 'pink', glyph: '♥', blurb: 'Pink, bows, hearts, feminine and playful nail designs.' },
  { id: 'internet-girl', name: 'Internet Girl', tone: 'denim', glyph: '★', blurb: 'Funky, expressive, colourful and experimental nail designs.' },
  { id: 'off-duty', name: 'Off Duty', tone: 'pearl', glyph: '○', blurb: 'Minimal, chic, wearable and everyday nail designs.' },
];

const ALL = ['XXS', 'XS', 'S', 'M', 'L', 'XL'];
const STD = ['XS', 'S', 'M', 'L'];

// Per-product details keyed by the id in data.js. PLACEHOLDER values: replace with real product data.
export const PRODUCT_META = {
  1: { collection: 'aqua-dreams', shape: 'Almond', length: 'Medium', sizes: ALL, available: true },
  2: { collection: 'chrome-baby', shape: 'Coffin', length: 'Long', sizes: STD, available: true },
  3: { collection: 'doll-theory', shape: 'Square', length: 'Short', sizes: STD, available: true },
  4: { collection: 'internet-girl', shape: 'Almond', length: 'Medium', sizes: STD, available: true },
  5: { collection: 'aqua-dreams', shape: 'Coffin', length: 'Medium', sizes: STD, available: true },
  6: { collection: 'alt-after-dark', shape: 'Stiletto', length: 'Long', sizes: STD, available: true },
};

export const PRODUCTS_FULL = PRODUCTS.map((p) => ({
  description: `${p.finish} press-on set.`,
  sizes: STD,
  available: true,
  shape: 'Almond',
  length: 'Medium',
  ...PRODUCT_META[p.id],
  ...p,
}));

export const getCollection = (id) => COLLECTIONS.find((c) => c.id === id);
export const productsIn = (id) => PRODUCTS_FULL.filter((p) => p.collection === id);
