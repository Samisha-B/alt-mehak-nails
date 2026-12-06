import { useState } from 'react';
import { PRODUCTS, TUTORIALS } from './data.js';
import { PRODUCT_IMAGES } from './media.js';
import SizeFinder from './SizeFinder.jsx';
import HowToMeasure from './HowToMeasure.jsx';
import Universe from './Universe.jsx';
import ProductArt from './ProductArt.jsx';
import Cursor from './Cursor.jsx';
import { useFx } from './fx.js';

const LINKS = [
  ['Shop', '#shop'],
  ['Lock-in girl', '#lockin'],
  ['Measure', '#measure'],
  ['Find your size', '#size'],
  ['Universe', '#universe'],
];

const MARQUEE = 'wassup wassup wassup ✦ excuze moi ✦ lock-in girl ✦ heLLooOOOoooooo ✦ ';

function ProductMedia({ p }) {
  const imgs = PRODUCT_IMAGES[p.id];
  if (imgs && imgs.length) {
    return (
      <div className="media">
        <img className="layer a" src={imgs[0]} alt={p.name} loading="lazy" />
        <img className="layer b" src={imgs[1] || imgs[0]} alt="" loading="lazy" />
      </div>
    );
  }
  return (
    <div className="media">
      <div className="layer a"><ProductArt color={p.color} variant={0} /></div>
      <div className="layer b"><ProductArt color={p.color} variant={1} /></div>
    </div>
  );
}

export default function App() {
  const [cart, setCart] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const [open, setOpen] = useState(0);
  const [added, setAdded] = useState(null);
  const total = cart.reduce((a, p) => a + p.price, 0);
  useFx();

  const add = (p) => {
    setCart([...cart, p]);
    setAdded(p.id);
    setTimeout(() => setAdded(null), 1100);
  };
  const remove = (i) => setCart(cart.filter((_, n) => n !== i));

  return (
    <>
      <Cursor />
      <header className="nav">
        <a href="#top" className="logo">ALT NAILS®</a>
        <nav aria-label="Main">
          <ul className={`links ${menu ? 'open' : ''}`}>
            {LINKS.map(([label, href]) => (
              <li key={href}><a href={href} onClick={() => setMenu(false)}>{label}</a></li>
            ))}
          </ul>
        </nav>
        <div className="nav-right">
          <button className="cart-btn" onClick={() => setCartOpen(!cartOpen)} aria-expanded={cartOpen}>
            cart <b>{cart.length}</b>
          </button>
          <button className="burger" onClick={() => setMenu(!menu)} aria-label="Toggle menu" aria-expanded={menu}>
            <span /><span /><span />
          </button>
        </div>
        {cartOpen && (
          <div className="cart-panel" role="dialog" aria-label="Cart">
            <p className="micro">your cart</p>
            {cart.length === 0 ? (
              <p>Nothing here yet, excuze moi.</p>
            ) : (
              <ul>
                {cart.map((p, i) => (
                  <li key={i}>
                    <span>{p.name}</span>
                    <span>₹{p.price}</span>
                    <button onClick={() => remove(i)} aria-label={`Remove ${p.name}`}>×</button>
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
        <section className="hero">
          <div className="bubbles" aria-hidden="true">
            <span className="bubble b1" /><span className="bubble b2" /><span className="bubble b3" />
          </div>
          <div className="hero-copy">
            <p className="micro">heLLooOOOoooooo</p>
            <h1>WASSUP<br />WASSUP<br /><span>WASSUP!!!</span></h1>
            <p className="tag">the internet's favourite nail addiction.</p>
            <div className="cta-row">
              <a className="btn pink big-btn" href="#shop">Shop the press-ons</a>
              <a className="btn ghost" href="#size">Find your size</a>
            </div>
          </div>
          <div className="hero-art" aria-hidden="true">
            <div className="orb" />
            <div className="status"><i /> ALT MEHAK IS ONLINE</div>
          </div>
        </section>

        <div className="marquee" aria-hidden="true">
          <div className="track">
            <span>{MARQUEE.repeat(4)}</span>
            <span>{MARQUEE.repeat(4)}</span>
          </div>
        </div>

        <section id="shop" className="section shop">
          <p className="eyebrow reveal">/ the collection</p>
          <h2 className="h2 reveal">shop the sets</h2>
          <div className="grid">
            {PRODUCTS.map((p, i) => (
              <article key={p.id} className="card reveal" style={{ '--d': `${(i % 3) * 80}ms` }}>
                <div className="media-wrap">
                  {p.tag && <span className="sticker">{p.tag}</span>}
                  <ProductMedia p={p} />
                </div>
                <div className="card-body">
                  <h3>{p.name}</h3>
                  <p className="desc">{p.finish}</p>
                  <div className="buy">
                    <span className="price">₹{p.price}</span>
                    <button className="btn small" onClick={() => add(p)}>
                      {added === p.id ? 'Added ✓' : 'Add to cart'}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        <Universe />

        <section id="lockin" className="section ice">
          <div className="split">
            <div className="split-intro">
              <p className="eyebrow reveal">/ tutorials</p>
              <h2 className="h2 reveal">lock-in girl</h2>
              <p className="lead reveal">Here you can find our instructions on how to apply, care and remove our ALT NAILS press-on nails.</p>
            </div>
            <div className="desk reveal">
              <div className="titlebar"><span>lock-in_girl.exe</span></div>
              <ul className="rows">
                {TUTORIALS.map((t, i) => (
                  <li key={t.title} className={open === i ? 'row on' : 'row'}>
                    <button
                      className="row-btn"
                      aria-expanded={open === i}
                      aria-controls={`tut-${i}`}
                      onClick={() => setOpen(open === i ? null : i)}
                    >
                      <span className="ico">{String(i + 1).padStart(2, '0')}</span>
                      <span className="row-title">How to — {t.title}</span>
                      <span className="chev" aria-hidden="true">{open === i ? '−' : '+'}</span>
                    </button>
                    {open === i && (
                      <ol id={`tut-${i}`} className="steps">
                        {t.steps.map((s) => <li key={s}>{s}</li>)}
                      </ol>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <HowToMeasure />

        <SizeFinder />
      </main>

      <footer className="footer">
        <h2 className="foot-h">EXCUZE MOI.<br />YOU'RE STILL HERE?</h2>
        <div className="foot-grid">
          <form onSubmit={(e) => e.preventDefault()} className="news">
            <label htmlFor="nl" className="micro">join the newsletter</label>
            <div>
              <input id="nl" type="email" placeholder="your@email.com" />
              <button className="btn pink">Join</button>
            </div>
          </form>
          <div>
            <p className="micro">explore</p>
            <ul>{LINKS.map(([l, h]) => <li key={h}><a href={h}>{l}</a></li>)}</ul>
          </div>
          <div>
            <p className="micro">follow</p>
            <ul>
              <li><a href="#">Instagram</a></li>
              <li><a href="#">TikTok</a></li>
              <li><a href="#">YouTube</a></li>
            </ul>
          </div>
          <div>
            <p className="micro">help</p>
            <ul>
              <li><a href="mailto:hello@altnails.example">hello@altnails.example</a></li>
              <li><a href="#">Shipping &amp; returns</a></li>
              <li><a href="#">Privacy policy</a></li>
              <li><a href="#">Terms</a></li>
            </ul>
          </div>
        </div>
        <p className="fine">© ALT NAILS®. Fan-made concept inspired by Alt Mehak's public-facing aesthetic. Not an official store and not endorsed by her.</p>
      </footer>
    </>
  );
}
