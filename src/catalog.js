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

// Details for the original six sets in data.js (keyed by id). PLACEHOLDER values: replace with real data.
const PRODUCT_META = {
  1: { collection: 'aqua-dreams', shape: 'Almond', length: 'Medium', sizes: ALL },
  2: { collection: 'chrome-baby', shape: 'Coffin', length: 'Long' },
  3: { collection: 'doll-theory', shape: 'Square', length: 'Short' },
  4: { collection: 'internet-girl', shape: 'Almond', length: 'Medium' },
  5: { collection: 'aqua-dreams', shape: 'Coffin', length: 'Medium' },
  6: { collection: 'alt-after-dark', shape: 'Stiletto', length: 'Long' },
};

const P = (id, name, collection, shape, length, finish, price, color, tag = '', sizes = STD) => ({
  id, name, collection, shape, length, finish, price, color, tag, sizes,
});

// PLACEHOLDER sets so the shop feels complete. Replace names, prices and details with real products.
const EXTRA = [
  P(7, 'Mirror Mirror', 'chrome-baby', 'Almond', 'Medium', 'Mirror chrome', 949, '#C8DCE1', 'NEW'),
  P(8, 'Disco Dial Tone', 'chrome-baby', 'Square', 'Short', 'Holo chrome', 849, '#73A8CE'),
  P(9, 'Liquid Metal', 'chrome-baby', 'Stiletto', 'Long', 'Liquid chrome', 999, '#9fb7c0', 'ALT PICK'),
  P(10, 'Tidepool', 'aqua-dreams', 'Oval', 'Short', 'Jelly aqua', 749, '#62E6DF'),
  P(11, 'Deep Sea Screensaver', 'aqua-dreams', 'Ballerina', 'Long', 'Glitter ocean', 949, '#168EAB', 'NEW'),
  P(12, 'Black Cherry Static', 'alt-after-dark', 'Coffin', 'Long', 'Matte black', 899, '#111111'),
  P(13, 'Gothic Glitch', 'alt-after-dark', 'Square', 'Medium', 'Glitter black', 949, '#252C38', 'ALT PICK'),
  P(14, 'Raven Wings', 'alt-after-dark', 'Almond', 'Short', 'Matte navy', 799, '#3a4560'),
  P(15, 'Bow Tie Baby', 'doll-theory', 'Almond', 'Medium', 'Glossy pink', 899, '#F5B8D7', 'NEW'),
  P(16, 'Heart Eyes', 'doll-theory', 'Oval', 'Short', 'Jelly pink', 799, '#f7a1c8'),
  P(17, 'Cherry Lip Gloss', 'doll-theory', 'Ballerina', 'Medium', 'Glossy cherry', 849, '#e9729f', 'ALT PICK'),
  P(18, 'Pixel Princess', 'internet-girl', 'Square', 'Medium', 'Multicolour', 899, '#b19cff'),
  P(19, 'Sticker Bomb', 'internet-girl', 'Coffin', 'Medium', 'Colourful', 949, '#ffd166', 'NEW'),
  P(20, 'Cursor Click', 'internet-girl', 'Stiletto', 'Medium', 'Holo', 999, '#7ae0a4'),
  P(21, 'Milk Bath', 'off-duty', 'Oval', 'Short', 'Sheer pearl', 699, '#F7F5EC'),
  P(22, 'Clean Girl', 'off-duty', 'Square', 'Short', 'Sheer nude', 649, '#f1d9c9', 'ALT PICK'),
  P(23, 'Soft Launch', 'off-duty', 'Almond', 'Short', 'Sheer pink', 699, '#f4cfd6'),
  P(24, 'Everyday Gloss', 'off-duty', 'Round', 'Short', 'Glossy clear', 649, '#e8efe9'),
];

const BASE = PRODUCTS.map((p) => ({ sizes: STD, shape: 'Almond', length: 'Medium', ...PRODUCT_META[p.id], ...p }));

export const PRODUCTS_FULL = [...BASE, ...EXTRA].map((p) => ({
  available: p.id !== 12,
  ...p,
  description: p.description || `${p.finish} ${p.shape.toLowerCase()} press-on set, ${p.length.toLowerCase()} length.`,
}));

export const getCollection = (id) => COLLECTIONS.find((c) => c.id === id);
export const productsIn = (id) => PRODUCTS_FULL.filter((p) => p.collection === id);
