import './account.css';
import './admin.css';
import { useAuth } from './lib/auth.jsx';
import { useHash, parseRoute } from './route.js';
import Palette from './admin/Palette.jsx';
import Overview from './admin/Overview.jsx';
import { OrderList, OrderDetail } from './admin/Orders.jsx';
import { ProductList, ProductForm } from './admin/Products.jsx';
import Inventory from './admin/Inventory.jsx';
import { CustomerList, CustomerDetail } from './admin/Customers.jsx';
import Coupons from './admin/Coupons.jsx';
import Returns from './admin/Returns.jsx';
import Settings from './admin/Settings.jsx';
import Audit from './admin/Audit.jsx';
import Notifications from './admin/Notifications.jsx';
import Analytics from './admin/Analytics.jsx';
import Reports from './admin/Reports.jsx';
import Content from './admin/Content.jsx';
import Packing from './admin/Packing.jsx';

// [slug, label, admin only]
const NAV = [['', 'overview'], ['notifications', 'notifications'], ['orders', 'orders'], ['packing', 'packing slips'], ['products', 'products'], ['inventory', 'inventory'], ['customers', 'customers'], ['analytics', 'analytics'], ['coupons', 'coupons', true], ['returns', 'returns'], ['content', 'content', true], ['reports', 'reports', true], ['settings', 'settings', true], ['audit', 'audit log', true]];

export default function AdminPage({ section }) {
  const { user, profile, signOut } = useAuth();
  const route = parseRoute(useHash());
  const id = route.id;
  const isAdmin = profile.role === 'admin';
  const item = NAV.find((n) => n[0] === section);
  const blocked = item && item[2] && !isAdmin;

  let body = <p className='auth-warn'>That admin page does not exist.</p>;
  if (blocked) body = <p className='auth-warn'>This page is for admins only.</p>;
  else if (section === '') body = <Overview />;
  else if (section === 'notifications') body = <Notifications />;
  else if (section === 'orders') body = id ? <OrderDetail id={id} /> : <OrderList />;
  else if (section === 'packing') body = <Packing />;
  else if (section === 'products') body = id ? <ProductForm key={id} id={id} /> : <ProductList />;
  else if (section === 'inventory') body = <Inventory />;
  else if (section === 'customers') body = id ? <CustomerDetail id={id} /> : <CustomerList />;
  else if (section === 'analytics') body = <Analytics />;
  else if (section === 'coupons') body = <Coupons />;
  else if (section === 'returns') body = <Returns />;
  else if (section === 'content') body = <Content />;
  else if (section === 'reports') body = <Reports />;
  else if (section === 'settings') body = <Settings />;
  else if (section === 'audit') body = <Audit />;

  return (
    <section className='admin'>
      <Palette />
      <div className='acct-win'>
        <div className='auth-title'><span>admin.exe</span><span aria-hidden='true'>- x</span></div>
        <div className='acct-grid'>
          <nav className='acct-nav' aria-label='Admin'>
            {NAV.filter((n) => !n[2] || isAdmin).map(([slug, label]) => (
              <a key={label} href={'#/admin' + (slug ? '/' + slug : '')} className={slug === section ? 'on' : ''} aria-current={slug === section ? 'page' : undefined}>{label}</a>
            ))}
            <button type='button' className='acct-out' onClick={() => window.dispatchEvent(new Event('an-palette'))}>search (ctrl k)</button>
            <a href='#/account'>my account</a>
            <button type='button' className='acct-out' onClick={() => signOut().then(() => { window.location.hash = '#/'; })}>log out</button>
          </nav>
          <div className='acct-main'>
            <h1 className='auth-h'>{id && section === 'orders' ? 'order' : id && section === 'products' ? (id === 'new' ? 'new set' : 'edit set') : id && section === 'customers' ? 'customer' : (item ? item[1] : 'admin')}</h1>
            <p className='auth-sub'>signed in as {user.email} ({profile.role})</p>
            {body}
          </div>
        </div>
      </div>
    </section>
  );
}
