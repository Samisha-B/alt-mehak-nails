import { useState } from 'react';
import { useCatalog } from '../lib/catalog.jsx';
import { useWishlist } from '../lib/wishlist.jsx';
import { useCart } from '../lib/cart.jsx';
import { getPref } from './sizeUtil.js';

export default function WishlistGrid() {
  const { products, loading } = useCatalog();
  const wish = useWishlist();
  const cart = useCart();
  const [picked, setPicked] = useState({});
  const [msg, setMsg] = useState('');
  const pref = getPref();

  const list = products.filter((p) => p.uuid && wish.has(p.uuid));
  const open = (p) => p.sizes.filter((s) => p.variants && p.variants[s] && p.variants[s].inStock);
  const choice = (p) => picked[p.uuid] || (open(p).includes(pref) ? pref : open(p)[0] || '');

  if (loading && wish.ids.size) return <p className='auth-sub'>loading your wishlist...</p>;
  if (!list.length) {
    return (
      <div className='acct-card'>
        <p>Nothing here yet, excuze moi. Tap the heart on any set in the shop.</p>
        <a className='btn pink' href='#/shop'>browse sets</a>
      </div>
    );
  }

  function move(p) {
    const size = choice(p);
    if (!size) return;
    cart.add(p, size);
    wish.toggle(p.uuid);
    setMsg(p.name + ' (' + size + ') moved to your cart.');
  }

  return (
    <div className='acct-stack'>
      <p className='auth-ok' role='status' aria-live='polite'>{msg}</p>
      <ul className='acct-wish'>
        {list.map((p) => {
          const sizes = open(p);
          return (
            <li key={p.uuid} className='acct-card'>
              <p><a href={'#/c/' + p.collection}><b>{p.name}</b></a></p>
              <p>₹{p.price}</p>
              {sizes.length === 0 ? (
                <p className='auth-sub'>{p.comingSoon ? 'coming soon' : 'sold out right now'}</p>
              ) : (
                <label className='auth-f'>size
                  <select value={choice(p)} onChange={(e) => setPicked({ ...picked, [p.uuid]: e.target.value })}>
                    {sizes.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </label>
              )}
              <div className='acct-actions'>
                <button type='button' className='btn pink small' disabled={sizes.length === 0} onClick={() => move(p)}>move to cart</button>
                <button type='button' className='btn small' onClick={() => wish.toggle(p.uuid)}>remove</button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
