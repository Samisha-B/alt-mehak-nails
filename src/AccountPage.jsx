import './account.css';
import { useAuth } from './lib/auth.jsx';
import { useHash, parseRoute } from './route.js';
import Overview from './account/Overview.jsx';
import { OrderList, OrderDetail } from './account/Orders.jsx';
import Addresses from './account/Addresses.jsx';
import Sizes from './account/Sizes.jsx';
import WishlistGrid from './account/Wishlist.jsx';
import Profile from './account/Profile.jsx';

const TABS = [
  ['', 'overview'],
  ['orders', 'orders'],
  ['addresses', 'addresses'],
  ['sizes', 'my nail sizes'],
  ['wishlist', 'wishlist'],
  ['profile', 'profile'],
];

export default function AccountPage({ section }) {
  const { signOut, isStaff } = useAuth();
  const route = parseRoute(useHash());
  const orderNo = section === 'orders' ? route.id : '';
  const label = orderNo ? 'order ' + orderNo : (TABS.find((t) => t[0] === section) || TABS[0])[1];

  return (
    <section className='acct'>
      <div className='acct-win'>
        <div className='auth-title'><span>my_account.exe</span><span aria-hidden='true'>- x</span></div>
        <div className='acct-grid'>
          <nav className='acct-nav' aria-label='Account'>
            {TABS.map(([slug, name]) => (
              <a key={name} href={'#/account' + (slug ? '/' + slug : '')} aria-current={slug === section ? 'page' : undefined} className={slug === section ? 'on' : ''}>{name}</a>
            ))}
            {isStaff && <a href='#/admin'>admin</a>}
            <button type='button' className='acct-out' onClick={() => signOut().then(() => { window.location.hash = '#/'; })}>log out</button>
          </nav>
          <div className='acct-main'>
            <h1 className='auth-h'>{label}</h1>
            {section === '' && <Overview />}
            {section === 'orders' && (orderNo ? <OrderDetail number={orderNo} /> : <OrderList />)}
            {section === 'addresses' && <Addresses />}
            {section === 'sizes' && <Sizes />}
            {section === 'wishlist' && <WishlistGrid />}
            {section === 'profile' && <Profile />}
          </div>
        </div>
      </div>
    </section>
  );
}
