import { useEffect, useState } from 'react';
import { useAuth } from './lib/auth.jsx';
import { useCatalog } from './lib/catalog.jsx';
import { useWishlist } from './lib/wishlist.jsx';
import { supabase } from './lib/supabase.js';

const TABS = [
  ['', 'overview'],
  ['orders', 'orders'],
  ['addresses', 'addresses'],
  ['sizes', 'my nail sizes'],
  ['wishlist', 'wishlist'],
  ['profile', 'profile'],
];

const SOON = {
  orders: 'Your orders will show up here once checkout goes live.',
  addresses: 'Saved addresses are coming with the customer dashboard.',
  sizes: 'Save your nail measurements here soon.',
};

function WishlistList() {
  const { products } = useCatalog();
  const wish = useWishlist();
  const list = products.filter((p) => p.uuid && wish.has(p.uuid));
  if (!list.length) {
    return (
      <div className='acct-card'>
        <p>Nothing hearted yet. Tap the heart on any set in the shop.</p>
        <a className='btn' href='#/shop'>browse sets</a>
      </div>
    );
  }
  return (
    <ul className='wish-list'>
      {list.map((p) => (
        <li key={p.uuid}>
          <a href={'#/c/' + p.collection}>{p.name}</a>
          <span>₹{p.price}</span>
          <button type='button' className='btn small' onClick={() => wish.toggle(p.uuid)}>remove</button>
        </li>
      ))}
    </ul>
  );
}

function ProfileForm() {
  const { user, profile, refreshProfile, updatePassword } = useAuth();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [consent, setConsent] = useState(false);
  const [pw, setPw] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (profile) {
      setName(profile.full_name || '');
      setPhone(profile.phone || '');
      setConsent(Boolean(profile.marketing_consent));
    }
  }, [profile]);

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    setNote('');
    const { error } = await supabase.from('profiles').update({ full_name: name.trim() || null, phone: phone.trim() || null, marketing_consent: consent }).eq('id', user.id);
    setNote(error ? 'Could not save. Try again.' : 'Saved.');
    if (!error) await refreshProfile();
    setBusy(false);
  }

  async function changePw(e) {
    e.preventDefault();
    if (pw.length < 8) {
      setNote('Password needs at least 8 characters.');
      return;
    }
    const { error } = await updatePassword(pw);
    setNote(error ? error.message : 'Password updated.');
    if (!error) setPw('');
  }

  return (
    <div className='acct-card'>
      <form onSubmit={save} className='authform'>
        <label className='auth-f'>name<input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} /></label>
        <label className='auth-f'>phone<input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode='tel' maxLength={15} /></label>
        <label className='auth-check'><input type='checkbox' checked={consent} onChange={(e) => setConsent(e.target.checked)} /> email me about drops and offers</label>
        <button className='btn pink' disabled={busy}>save profile</button>
      </form>
      <form onSubmit={changePw} className='authform acct-pw'>
        <label className='auth-f'>new password<input type='password' value={pw} onChange={(e) => setPw(e.target.value)} autoComplete='new-password' minLength={8} /></label>
        <button className='btn'>change password</button>
      </form>
      <p className='auth-ok' aria-live='polite'>{note}</p>
    </div>
  );
}

export default function AccountPage({ section }) {
  const { user, profile, signOut, isStaff } = useAuth();
  const label = (TABS.find((t) => t[0] === section) || TABS[0])[1];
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
            {section === '' && (
              <div className='acct-card'>
                <p>hi {(profile && profile.full_name) || 'bestie'} ♥</p>
                <p className='auth-sub'>signed in as {user.email}</p>
                <p className='auth-sub'>account type: {profile ? profile.role : '...'}</p>
              </div>
            )}
            {section === 'profile' && <ProfileForm />}
            {section === 'wishlist' && <WishlistList />}
            {SOON[section] && <div className='acct-card'><p>{SOON[section]}</p></div>}
          </div>
        </div>
      </div>
    </section>
  );
}
