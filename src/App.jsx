import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import Home from './Home.jsx';
import CollectionPage from './CollectionPage.jsx';
import ShopAll from './ShopAll.jsx';
import QuickView from './QuickView.jsx';
import Cursor from './Cursor.jsx';
import Ribbon from './Ribbon.jsx';
import Sticker from './Stickers.jsx';
import Announce from './Announce.jsx';
import AuthPage from './AuthPages.jsx';
import { RequireAuth, RequireRole } from './guards.jsx';
import { useAuth } from './lib/auth.jsx';
import { useCart } from './lib/cart.jsx';
import { useSiteContent } from './lib/content.js';
import { subscribeNewsletter } from './lib/newsletter.js';
import { track } from './lib/track.js';
import { useFx } from './fx.js';
import { useHash, parseRoute } from './route.js';
import { SOCIALS, CONTACT_EMAIL, POLICIES } from './site.js';

const AccountPage = lazy(() => import('./AccountPage.jsx'));
const AdminPage = lazy(() => import('./AdminPage.jsx'));
const Checkout = lazy(() => import('./Checkout.jsx'));
const OrderPage = lazy(() => import('./OrderPage.jsx'));

const logoFiles = import.meta.glob('./assets/brand/logo.{png,svg,webp,jpg}', { eager: true, query: '?url', import: 'default' });
const LOGO = Object.values(logoFiles)[0] || null;

const LINKS = [
  ['Shop', '#collections'],
  ['Lock-in girl', '#lockin'],
  ['Measure', '#measure'],
  ['Find your size', '#size'],
  ['Universe', '#universe'],
];

const AUTH_ROUTES = ['login', 'signup', 'forgot', 'reset'];

export default function App() {
  const hash = useHash();
  const route = parseRoute(hash);
  const { user, isStaff } = useAuth();
  const cart = useCart();
  const content = useSiteContent();
  const [cartOpen, setCartOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const [quick, setQuick] = useState(null);
  const [subbed, setSubbed] = useState(false);
  const [nlErr, setNlErr] = useState('');
  const checkoutBlocked = cart.lines.length === 0 || cart.lines.some((l) => !l.variantId || !l.inStock);
  useFx(route.page + route.slug);

  useEffect(() => {
    if (route.page !== 'home' || hash === '#/' || hash === '') {
      window.scrollTo(0, 0);
    } else if (!hash.startsWith('#/')) {
      const el = document.getElementById(hash.slice(1));
      if (el) el.scrollIntoView();
    }
  }, [hash]);

  // click sparkles
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const glyphs = ['✦', '♥', '★', '✿'];
    const onClick = (e) => {
      const s = document.createElement('span');
      s.className = 'yx-spark';
      s.textContent = glyphs[Math.floor(Math.random() * glyphs.length)];
      s.style.left = e.clientX + 'px';
      s.style.top = e.clientY + 'px';
      document.body.appendChild(s);
      setTimeout(() => s.remove(), 800);
    };
    window.addEventListener('click', onClick);
    return () => window.removeEventListener('click', onClick);
  }, []);

  const closeQuick = useCallback(() => setQuick(null), []);
  const add = (product, size) => {
    cart.add(product, size);
    setQuick(null);
    setCartOpen(true);
  };
  const toggleCart = () => {
    if (!cartOpen) track('view_cart', { items: cart.count });
    setCartOpen(!cartOpen);
  };

  const onSubscribe = async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    setNlErr('');
    const r = await subscribeNewsletter(form.elements.nl.value);
    if (r.ok) setSubbed(true);
    else setNlErr(r.error);
  };

  return (
    <>
      <Cursor />
      <Announce text={content.announcement} on={content.announcement_on} />
      <header className='nav'>
        <a href='#/' className={'logo ' + (LOGO ? 'has-img' : '')} aria-label='ALT NAILS home'>
          {LOGO ? <img src={LOGO} alt='ALT NAILS' /> : 'ALT NAILS®'}
        </a>
        <nav aria-label='Main'>
          <ul className={'links ' + (menu ? 'open' : '')}>
            {LINKS.map(([label, href]) => (
              <li key={href}><a href={href} onClick={() => setMenu(false)}>{label}</a></li>
            ))}
          </ul>
        </nav>
        <div className='nav-right'>
          <a className='acct-link' href={user ? (isStaff ? '#/admin' : '#/account') : '#/login'}>{user ? 'account' : 'log in'}</a>
          <button className='cart-btn' onClick={toggleCart} aria-expanded={cartOpen}>
            cart <b key={cart.count} className='pop'>{cart.count}</b>
          </button>
          <button className='burger' onClick={() => setMenu(!menu)} aria-label='Toggle menu' aria-expanded={menu}>
            <span /><span /><span />
          </button>
        </div>
        {cartOpen && (
          <div className='cart-panel' role='dialog' aria-label='Cart'>
            <p className='micro'>your cart</p>
            {cart.notice && <p className='cart-note' role='status'>{cart.notice}</p>}
            {cart.lines.length === 0 ? (
              <p className='cart-empty'>Nothing here yet, excuze moi.</p>
            ) : (
              <ul>
                {cart.lines.map((l) => (
                  <li key={l.key}>
                    <span>
                      {l.name} <small>({l.size})</small>
                      {!l.inStock && <small className='cart-oos'> sold out</small>}
                      <span className='cart-qty'>
                        <button type='button' onClick={() => cart.setQty(l.key, l.qty - 1)} aria-label={'Decrease ' + l.name}>-</button>
                        <b>{l.qty}</b>
                        <button type='button' onClick={() => cart.setQty(l.key, l.qty + 1)} aria-label={'Increase ' + l.name}>+</button>
                      </span>
                    </span>
                    <span>₹{l.unit * l.qty}</span>
                    <button onClick={() => cart.remove(l.key)} aria-label={'Remove ' + l.name}>×</button>
                  </li>
                ))}
              </ul>
            )}
            {cart.lines.length > 0 && cart.shipping !== null && (
              <p className='cart-ship'>
                {cart.shipping === 0 ? 'Free shipping' : 'Shipping ₹' + cart.shipping + (cart.threshold ? ' · free over ₹' + cart.threshold : '')}
              </p>
            )}
            {cart.lines.length > 0 && content.shipping_note && <p className='cart-ship'>{content.shipping_note}</p>}
            <p className='cart-total'><span>Total</span><b>₹{cart.total}</b></p>
            {checkoutBlocked ? (
              <button className='btn' disabled>Checkout</button>
            ) : (
              <a className='btn' href='#/checkout' onClick={() => setCartOpen(false)}>Checkout</a>
            )}
          </div>
        )}
      </header>

      <main id='top'>
        {route.page === 'collection' ? (
          <CollectionPage slug={route.slug} onQuick={setQuick} />
        ) : route.page === 'shop' ? (
          <ShopAll onQuick={setQuick} />
        ) : AUTH_ROUTES.includes(route.page) ? (
          <AuthPage mode={route.page} />
        ) : route.page === 'checkout' ? (
          <Suspense fallback={null}><Checkout /></Suspense>
        ) : route.page === 'order' ? (
          <Suspense fallback={null}><OrderPage number={route.slug} token={route.token} /></Suspense>
        ) : route.page === 'account' ? (
          <RequireAuth>
            <Suspense fallback={null}><AccountPage section={route.slug} /></Suspense>
          </RequireAuth>
        ) : route.page === 'admin' ? (
          <RequireRole roles={['staff', 'admin']}>
            <Suspense fallback={null}><AdminPage section={route.slug} /></Suspense>
          </RequireRole>
        ) : (
          <Home />
        )}
      </main>

      {quick && <QuickView p={quick} onClose={closeQuick} onAdd={add} />}

      <footer className='footer yx-foot'>
        <Ribbon tone='pink' rot={-2} speed={30} size='md' items={['EXCUZE MOI', 'YOU ARE STILL HERE', 'GO SHOP SOMETHING']} />
        <div className='yx-foot-in'>
          <Sticker kind='digicam' className='fs1' r={8} w={96} />
          <Sticker kind='cd' className='fs2' r={-12} w={80} delay={.5} />
          <Sticker kind='heart' className='fs3' r={-8} w={60} delay={.9} />
          <Sticker kind='butterfly' className='fs4' r={12} w={90} delay={.2} />
          <p className='micro'>/ you've reached the bottom of the internet</p>
          <h2 className='foot-h yx-foot-h'>
            <span className='a'>EXCUZE MOI.</span>
            <span className='b pinkline'>YOU'RE STILL HERE?</span>
          </h2>
          <div className='yx-foot-win window'>
            <div className='titlebar'>goodbye.exe</div>
            <div className='foot-grid'>
              <form onSubmit={onSubscribe} className='news'>
                <label htmlFor='nl' className='micro'>join the newsletter</label>
                {subbed ? (
                  <p className='thanks'>Thanks! You're on the list.</p>
                ) : (
                  <div>
                    <input id='nl' type='email' required placeholder='your@email.com' />
                    <button className='btn pink'>Join</button>
                  </div>
                )}
                {nlErr && <p className='thanks' role='alert'>{nlErr}</p>}
              </form>
              <div>
                <p className='micro'>explore</p>
                <ul>
                  <li><a href='#/shop'>All sets</a></li>
                  {LINKS.map(([l, h]) => <li key={h}><a href={h}>{l}</a></li>)}
                </ul>
              </div>
              {SOCIALS.length > 0 && (
                <div>
                  <p className='micro'>follow</p>
                  <ul>{SOCIALS.map((s) => <li key={s.label}><a href={s.href} target='_blank' rel='noopener noreferrer'>{s.label}</a></li>)}</ul>
                </div>
              )}
              {(CONTACT_EMAIL || POLICIES.length > 0) && (
                <div>
                  <p className='micro'>help</p>
                  <ul>
                    {CONTACT_EMAIL && <li><a href={'mailto:' + CONTACT_EMAIL}>{CONTACT_EMAIL}</a></li>}
                    {POLICIES.map((p) => <li key={p.label}><a href={p.href}>{p.label}</a></li>)}
                  </ul>
                </div>
              )}
            </div>
          </div>
          <a className='btn yx-totop' href='#top'>↑ take me back up</a>
          {content.footer_note && <p className='fine'>{content.footer_note}</p>}
          <p className='fine'>© ALT NAILS®. Fan-made concept inspired by Alt Mehak's public-facing aesthetic. Not an official store and not endorsed by her.</p>
        </div>
      </footer>
    </>
  );
}
