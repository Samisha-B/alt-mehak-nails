import { useCallback, useEffect, useState } from 'react';
import Home from './Home.jsx';
import CollectionPage from './CollectionPage.jsx';
import ShopAll from './ShopAll.jsx';
import QuickView from './QuickView.jsx';
import Cursor from './Cursor.jsx';
import { Deco } from './Y2K.jsx';
import { useFx } from './fx.js';
import { useHash, parseRoute } from './route.js';
import { SOCIALS, CONTACT_EMAIL, POLICIES } from './site.js';

const logoFiles = import.meta.glob('./assets/brand/logo.{png,svg,webp,jpg}', { eager: true, query: '?url', import: 'default' });
const LOGO = Object.values(logoFiles)[0] || null;

const LINKS = [
  ['Shop', '#collections'],
  ['Lock-in girl', '#lockin'],
  ['Measure', '#measure'],
  ['Find your size', '#size'],
  ['Universe', '#universe'],
];

export default function App() {
  const hash = useHash();
  const route = parseRoute(hash);
  const [cart, setCart] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const [quick, setQuick] = useState(null);
  const [subbed, setSubbed] = useState(false);
  const total = cart.reduce((a, i) => a + i.product.price, 0);
  useFx(route.page + route.slug);

  useEffect(() => {
    if (route.page !== 'home' || hash === '#/' || hash === '') {
      window.scrollTo(0, 0);
    } else if (!hash.startsWith('#/')) {
      const el = document.getElementById(hash.slice(1));
      if (el) el.scrollIntoView();
    }
  }, [hash]);

  const closeQuick = useCallback(() => setQuick(null), []);
  const add = (product, size) => {
    setCart((c) => [...c, { product, size }]);
    setQuick(null);
    setCartOpen(true);
  };
  const remove = (i) => setCart(cart.filter((_, n) => n !== i));

  return (
    <>
      <Cursor />
      <header className="nav">
        <a href="#/" className={`logo ${LOGO ? 'has-img' : ''}`} aria-label="ALT NAILS home">
          {LOGO ? <img src={LOGO} alt="ALT NAILS" /> : 'ALT NAILS®'}
        </a>
        <nav aria-label="Main">
          <ul className={`links ${menu ? 'open' : ''}`}>
            {LINKS.map(([label, href]) => (
              <li key={href}><a href={href} onClick={() => setMenu(false)}>{label}</a></li>
            ))}
          </ul>
        </nav>
        <div className="nav-right">
          <button className="cart-btn" onClick={() => setCartOpen(!cartOpen)} aria-expanded={cartOpen}>
            cart <b key={cart.length} className="pop">{cart.length}</b>
          </button>
          <button className="burger" onClick={() => setMenu(!menu)} aria-label="Toggle menu" aria-expanded={menu}>
            <span /><span /><span />
          </button>
        </div>
        {cartOpen && (
          <div className="cart-panel" role="dialog" aria-label="Cart">
            <p className="micro">your cart</p>
            {cart.length === 0 ? (
              <p className="cart-empty">Nothing here yet, excuze moi.</p>
            ) : (
              <ul>
                {cart.map((it, i) => (
                  <li key={i}>
                    <span>{it.product.name} <small>({it.size})</small></span>
                    <span>₹{it.product.price}</span>
                    <button onClick={() => remove(i)} aria-label={`Remove ${it.product.name}`}>×</button>
                  </li>
                ))}
              </ul>
            )}
            <p className="cart-total"><span>Total</span><b>₹{total}</b></p>
            <button className="btn" disabled>Checkout coming soon</button>
          </div>
        )}
      </header>

      <main id="top">
        {route.page === 'collection' ? (
          <CollectionPage slug={route.slug} onQuick={setQuick} />
        ) : route.page === 'shop' ? (
          <ShopAll onQuick={setQuick} />
        ) : (
          <Home />
        )}
      </main>

      {quick && <QuickView p={quick} onClose={closeQuick} onAdd={add} />}

      <footer className="footer">
        <Deco kind="digicam" className="f1 w-l" r="8deg" depth={18} />
        <Deco kind="cd" className="f2 w-m" r="-12deg" depth={12} />
        <Deco kind="heart" className="f3 w-s" r="-8deg" depth={10} />
        <Deco kind="cursor" className="f4 w-s" r="-6deg" depth={16} />
        <p className="micro">/ you've reached the bottom of the internet</p>
        <h2 className="foot-h">EXCUZE MOI.<br /><span className="pinkline">YOU'RE STILL HERE?</span></h2>
        <div className="foot-grid">
          <form onSubmit={(e) => { e.preventDefault(); setSubbed(true); }} className="news">
            <label htmlFor="nl" className="micro">join the newsletter</label>
            {subbed ? (
              <p className="glass-dark thanks">Thanks! You're on the list.</p>
            ) : (
              <div>
                <input id="nl" type="email" required placeholder="your@email.com" />
                <button className="btn pink">Join</button>
              </div>
            )}
          </form>
          <div>
            <p className="micro">explore</p>
            <ul>
              <li><a href="#/shop">All sets</a></li>
              {LINKS.map(([l, h]) => <li key={h}><a href={h}>{l}</a></li>)}
            </ul>
          </div>
          {SOCIALS.length > 0 && (
            <div>
              <p className="micro">follow</p>
              <ul>{SOCIALS.map((s) => <li key={s.label}><a href={s.href} target="_blank" rel="noopener noreferrer">{s.label}</a></li>)}</ul>
            </div>
          )}
          {(CONTACT_EMAIL || POLICIES.length > 0) && (
            <div>
              <p className="micro">help</p>
              <ul>
                {CONTACT_EMAIL && <li><a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a></li>}
                {POLICIES.map((p) => <li key={p.label}><a href={p.href}>{p.label}</a></li>)}
              </ul>
            </div>
          )}
        </div>
        <p className="fine">© ALT NAILS®. Fan-made concept inspired by Alt Mehak's public-facing aesthetic. Not an official store and not endorsed by her.</p>
      </footer>
    </>
  );
}
