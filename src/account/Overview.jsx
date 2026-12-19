import { useEffect, useState } from 'react';
import { useAuth } from '../lib/auth.jsx';
import { useWishlist } from '../lib/wishlist.jsx';
import { supabase } from '../lib/supabase.js';
import { Chip } from './Orders.jsx';
import { money, fmtDate } from './format.js';

export default function Overview() {
  const { user, profile } = useAuth();
  const wish = useWishlist();
  const [latest, setLatest] = useState(undefined);
  const [count, setCount] = useState(0);
  const [sizes, setSizes] = useState(0);
  const [err, setErr] = useState('');

  useEffect(() => {
    let alive = true;
    Promise.all([
      supabase.from('orders').select('id,order_number,status,total_paise,created_at', { count: 'exact' }).order('created_at', { ascending: false }).limit(1),
      supabase.from('nail_sizes').select('id', { count: 'exact', head: true }),
    ]).then(([o, s]) => {
      if (!alive) return;
      if (o.error) {
        setErr('Could not load your latest order.');
        setLatest(null);
        return;
      }
      setLatest(o.data && o.data[0] ? o.data[0] : null);
      setCount(o.count || 0);
      setSizes(s.count || 0);
    });
    return () => {
      alive = false;
    };
  }, []);

  const first = profile && profile.full_name ? profile.full_name.split(' ')[0] : 'bestie';

  return (
    <div className='acct-stack'>
      <div className='acct-card acct-wide'>
        <p><b>hi {first} ♥</b></p>
        <p className='auth-sub'>signed in as {user.email}</p>
      </div>

      <ul className='acct-stats' aria-label='Your account at a glance'>
        <li><b>{count}</b><span>orders</span></li>
        <li><b>{sizes}</b><span>saved sizes</span></li>
        <li><b>{wish.ids.size}</b><span>wishlist</span></li>
      </ul>

      <div className='acct-card acct-wide'>
        <p className='micro'>latest order</p>
        {latest === undefined && <p className='auth-sub'>loading...</p>}
        {latest === null && <p>Nothing here yet, excuze moi. Your first order will show up here.</p>}
        {latest && (
          <a className='acct-latest' href={'#/account/orders/' + latest.order_number}>
            <span><b>{latest.order_number}</b> <small>{fmtDate(latest.created_at)}</small></span>
            <Chip status={latest.status} />
            <b>{money(latest.total_paise)}</b>
          </a>
        )}
        {err && <p className='auth-err' role='alert'>{err}</p>}
      </div>

      <div className='acct-actions'>
        {latest && <a className='btn' href={'#/account/orders/' + latest.order_number}>track or reorder</a>}
        <a className='btn' href='#/account/sizes'>update my size</a>
        <a className='btn pink' href='#/shop'>shop sets</a>
      </div>
    </div>
  );
}
