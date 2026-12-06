import { useState } from 'react';
import { PRODUCTS, TUTORIALS } from './data.js';
import SizeFinder from './SizeFinder.jsx';
import HowToMeasure from './HowToMeasure.jsx';

export default function App() {
  const [cart, setCart] = useState([]);
  const [open, setOpen] = useState(null);
  const total = cart.reduce((a, p) => a + p.price, 0);

  return (
    <>
      <header className="nav">
        <a href="#top" className="logo">ALT NAILS®</a>
        <nav>
          <a href="#shop">Shop</a>
          <a href="#lockin">Lock-in girl</a>
          <a href="#measure">Measure</a>
          <a href="#size">Find your size</a>
          <a href="#universe">Universe</a>
        </nav>
        <span className="cart">cart ({cart.length}) · ₹{total}</span>
      </header>

      <main id="top">
        <section className="hero">
          <div className="bubble b1" /><div className="bubble b2" /><div className="bubble b3" />
          <p className="mono">heLLooOOOoooooo</p>
          <h1>WASSUP<br />WASSUP<br />WASSUP!!!</h1>
          <p className="lead">the internet's favourite nail addiction.</p>
          <a className="btn" href="#shop">SHOP THE PRESS-ONS</a>
        </section>

        <div className="marquee" aria-hidden="true">
          <span>wassup wassup wassup ✦ excuze moi ✦ lock-in girl ✦ heLLooOOOoooooo ✦ wassup wassup wassup ✦ excuze moi ✦ lock-in girl ✦ </span>
        </div>

        <section id="shop" className="section">
          <h2 className="h2">SHOP THE SETS</h2>
          <div className="grid">
            {PRODUCTS.map((p, i) => (
              <article key={p.id} className="card" style={{ '--d': `${i * 80}ms` }}>
                {p.tag && <span className="sticker">{p.tag}</span>}
                <div className="swatch" style={{ background: p.color }} />
                <h3>{p.name}</h3>
                <p className="muted">{p.finish}</p>
                <p className="price">₹{p.price}</p>
                <button className="btn small" onClick={() => setCart([...cart, p])}>ADD TO CART</button>
              </article>
            ))}
          </div>
        </section>

        <section id="lockin" className="section alt">
          <h2 className="h2">LOCK-IN GIRL</h2>
          <p className="lead">HERE YOU CAN FIND OUR INSTRUCTIONS ON HOW TO APPLY, CARE AND REMOVE OUR ALT NAILS PRESS-ON NAILS.</p>
          <div className="tuts">
            {TUTORIALS.map((t, i) => (
              <div key={t.title} className="window">
                <button className="titlebar tbtn" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)}>
                  HOW TO — {t.title.toUpperCase()} {open === i ? '–' : '+'}
                </button>
                {open === i && (
                  <ol className="steps">{t.steps.map((s) => <li key={s}>{s}</li>)}</ol>
                )}
              </div>
            ))}
          </div>
        </section>

        <HowToMeasure />

        <SizeFinder />

        <section id="universe" className="section alt">
          <h2 className="h2">THE ALT MEHAK UNIVERSE</h2>
          <p className="lead">A 2004 internet girl got Wi-Fi, a digital camera and started a nail empire in 2026.</p>
        </section>
      </main>

      <footer className="footer">
        <h2 className="h2">EXCUZE MOI. YOU'RE STILL HERE?</h2>
        <form onSubmit={(e) => e.preventDefault()} className="news">
          <input type="email" placeholder="your email" aria-label="Email for newsletter" />
          <button className="btn small">JOIN</button>
        </form>
        <p className="note">Fan-made concept inspired by Alt Mehak's public aesthetic. Not an official store and not endorsed by her.</p>
      </footer>
    </>
  );
}
