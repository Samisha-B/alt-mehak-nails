import { useEffect, useRef, useState } from 'react';
import { useAuth } from './lib/auth.jsx';
import { useCart } from './lib/cart.jsx';
import { supabase } from './lib/supabase.js';
import { api } from './lib/api.js';
import { loadRazorpay } from './lib/razorpay.js';
import { track } from './lib/track.js';

const STATES = ['Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal', 'Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry'];

const EMPTY = { fullName: '', phone: '', line1: '', line2: '', landmark: '', city: '', state: '', pincode: '' };
const money = (paise) => '₹' + (paise / 100).toLocaleString('en-IN');
const clean = (a) => ({ fullName: a.fullName.trim(), phone: a.phone.trim(), line1: a.line1.trim(), line2: a.line2.trim(), landmark: a.landmark.trim(), city: a.city.trim(), state: a.state, pincode: a.pincode.trim() });
const fromSaved = (a) => ({ fullName: a.full_name || '', phone: a.phone || '', line1: a.line1 || '', line2: a.line2 || '', landmark: a.landmark || '', city: a.city || '', state: a.state || '', pincode: a.pincode || '' });

function addrError(a) {
  if (a.fullName.trim().length < 2) return 'Enter the recipient name.';
  if (!/^[6-9][0-9]{9}$/.test(a.phone.trim())) return 'Enter a 10-digit mobile number.';
  if (a.line1.trim().length < 3) return 'Enter the address.';
  if (a.city.trim().length < 2) return 'Enter the city.';
  if (!a.state) return 'Choose the state.';
  if (!/^[1-9][0-9]{5}$/.test(a.pincode.trim())) return 'Enter a 6-digit pincode.';
  return '';
}

function AddressForm({ v, set }) {
  const bind = (k) => ({ value: v[k], onChange: (e) => set({ ...v, [k]: e.target.value }) });
  return (
    <div className='co-grid'>
      <label className='auth-f'>full name<input {...bind('fullName')} autoComplete='name' maxLength={80} /></label>
      <label className='auth-f'>mobile number<input {...bind('phone')} autoComplete='tel-national' inputMode='numeric' maxLength={10} /></label>
      <label className='auth-f co-wide'>address<input {...bind('line1')} autoComplete='address-line1' maxLength={120} /></label>
      <label className='auth-f co-wide'>apartment, area (optional)<input {...bind('line2')} autoComplete='address-line2' maxLength={120} /></label>
      <label className='auth-f'>landmark (optional)<input {...bind('landmark')} maxLength={80} /></label>
      <label className='auth-f'>city<input {...bind('city')} autoComplete='address-level2' maxLength={60} /></label>
      <label className='auth-f'>state
        <select {...bind('state')} autoComplete='address-level1'>
          <option value=''>choose state</option>
          {STATES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </label>
      <label className='auth-f'>pincode<input {...bind('pincode')} autoComplete='postal-code' inputMode='numeric' maxLength={6} /></label>
    </div>
  );
}

function Step({ n, title, active, done, onEdit, children }) {
  return (
    <section className={'co-step' + (active ? ' on' : '') + (done ? ' done' : '')}>
      <header className='co-head'>
        <span className='co-n'>{done && !active ? '✓' : n}</span>
        <h2>{title}</h2>
        {done && !active && <button type='button' className='linkbtn' onClick={onEdit}>edit</button>}
      </header>
      {active && <div className='co-body'>{children}</div>}
    </section>
  );
}

export default function Checkout() {
  const { user } = useAuth();
  const cart = useCart();
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [addr, setAddr] = useState(EMPTY);
  const [billSame, setBillSame] = useState(true);
  const [bill, setBill] = useState(EMPTY);
  const [saved, setSaved] = useState([]);
  const [saveAddr, setSaveAddr] = useState(true);
  const [ship, setShip] = useState(null);
  const [coupon, setCoupon] = useState('');
  const [applied, setApplied] = useState('');
  const [couponMsg, setCouponMsg] = useState('');
  const [quote, setQuote] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const pending = useRef(null);
  const finished = useRef(false);

  const items = cart.lines.filter((l) => l.variantId).map((l) => ({ variantId: l.variantId, qty: l.qty }));
  const blocked = cart.lines.length === 0 || cart.lines.some((l) => !l.variantId || !l.inStock);

  useEffect(() => {
    track('begin_checkout', { items: cart.count });
  }, []);

  useEffect(() => {
    if (user && user.email) setEmail(user.email);
  }, [user]);

  useEffect(() => {
    if (!supabase || !user) return undefined;
    let alive = true;
    supabase.from('addresses').select('*').order('is_default', { ascending: false }).then(({ data }) => {
      if (!alive || !data) return;
      setSaved(data);
      if (data[0]) setAddr((cur) => (cur.line1 ? cur : fromSaved(data[0])));
    });
    return () => {
      alive = false;
    };
  }, [user]);

  async function refreshQuote(code) {
    setCouponMsg('');
    try {
      const r = await api('cart/price', { method: 'POST', body: { items, couponCode: code || undefined } });
      setQuote(r);
      setApplied(r.coupon_code || '');
      if (r.coupon_code) setCouponMsg('Coupon ' + r.coupon_code + ' applied.');
      return r;
    } catch (e) {
      if (code && String(e.code).startsWith('COUPON')) {
        setCouponMsg(e.message);
        setApplied('');
        return refreshQuote('');
      }
      setErr(e.message);
      setQuote(null);
      return null;
    }
  }

  function next1() {
    setErr('');
    if (!user && !/^[^@ ]+@[^@ ]+[.][^@ ]+$/.test(email.trim())) {
      setErr('Enter a valid email address.');
      return;
    }
    setStep(2);
  }

  async function next2() {
    setErr('');
    const e = addrError(addr) || (billSame ? '' : addrError(bill));
    if (e) {
      setErr(e);
      return;
    }
    try {
      const r = await api('shipping/serviceability', { method: 'POST', body: { pincode: addr.pincode.trim() } });
      setShip(r);
      if (!r.serviceable) {
        setErr('Sorry, we do not deliver to this pincode yet.');
        return;
      }
      setStep(3);
    } catch (x) {
      setErr(x.message);
    }
  }

  async function next3() {
    setErr('');
    setStep(4);
    await refreshQuote(applied);
  }

  function finish(o) {
    if (finished.current) return;
    finished.current = true;
    if (supabase && user && saveAddr && !saved.some((s) => s.line1 === addr.line1.trim() && s.pincode === addr.pincode.trim())) {
      supabase.from('addresses').insert({ user_id: user.id, label: 'Home', full_name: addr.fullName.trim(), phone: addr.phone.trim(), line1: addr.line1.trim(), line2: addr.line2.trim() || null, landmark: addr.landmark.trim() || null, city: addr.city.trim(), state: addr.state, pincode: addr.pincode.trim(), is_default: saved.length === 0 }).then(() => {});
    }
    cart.clear();
    window.location.hash = '#/order/' + o.orderNumber + '?t=' + o.accessToken;
  }

  function openRazorpay(o) {
    const rz = new window.Razorpay({
      key: o.keyId,
      order_id: o.razorpayOrderId,
      amount: o.amount,
      currency: o.currency,
      name: 'ALT NAILS',
      description: 'Order ' + o.orderNumber,
      prefill: { name: addr.fullName.trim(), email: user ? user.email : email.trim(), contact: addr.phone.trim() },
      theme: { color: '#ff2e93' },
      modal: {
        ondismiss: () => {
          if (finished.current) return;
          setBusy(false);
          setErr('Payment window closed. Your items are held for 15 minutes. Press pay to try again.');
        },
      },
      handler: async (resp) => {
        setBusy(true);
        try {
          await api('payments/verify', {
            method: 'POST',
            body: { orderId: o.orderId, token: o.accessToken, razorpay_order_id: resp.razorpay_order_id, razorpay_payment_id: resp.razorpay_payment_id, razorpay_signature: resp.razorpay_signature },
          });
        } catch (e) {
          /* the order page keeps checking, and the webhook confirms it on the live site */
        }
        finish(o);
      },
    });
    rz.on('payment.failed', (r) => {
      setErr((r && r.error && r.error.description) || 'Payment failed. Try another method.');
      setBusy(false);
    });
    rz.open();
  }

  async function pay() {
    setErr('');
    setBusy(true);
    try {
      await loadRazorpay();
      const payload = {
        items,
        email: user ? undefined : email.trim().toLowerCase(),
        shippingAddress: clean(addr),
        billingAddress: billSame ? undefined : clean(bill),
        shippingMethod: 'standard',
        couponCode: applied || undefined,
        utmSource: new URLSearchParams(window.location.search).get('utm_source') || undefined,
        device: window.innerWidth < 768 ? 'mobile' : 'desktop',
      };
      const sig = JSON.stringify(payload);
      let o;
      if (pending.current && pending.current.sig === sig) {
        o = await api('checkout/resume', { method: 'POST', body: { orderId: pending.current.o.orderId, token: pending.current.o.accessToken } });
        if (o.paid) {
          finish(o);
          return;
        }
        pending.current.o = o;
      } else {
        o = await api('checkout/create-order', { method: 'POST', body: { ...payload, idempotencyKey: crypto.randomUUID() } });
        if (o.paid) {
          finish(o);
          return;
        }
        pending.current = { sig, o };
        track('payment_initiated', { orderNumber: o.orderNumber });
      }
      openRazorpay(o);
    } catch (e) {
      if (e.status === 410) pending.current = null;
      setErr(e.message);
      setBusy(false);
    }
  }

  const q = quote;
  return (
    <section className='co'>
      <div className='co-wrap'>
        <h1 className='auth-h'>checkout</h1>
        {blocked ? (
          <div className='acct-card'>
            <p>{cart.lines.length === 0 ? 'Your cart is empty.' : 'Some items in your cart cannot be checked out right now. Open your cart to review them.'}</p>
            <a className='btn pink' href='#/shop'>back to the shop</a>
          </div>
        ) : (
          <div className='co-cols'>
            <div className='co-steps'>
              <Step n={1} title='contact' active={step === 1} done={step > 1} onEdit={() => setStep(1)}>
                {user ? (
                  <p className='auth-sub'>Order updates go to <b>{user.email}</b>.</p>
                ) : (
                  <>
                    <label className='auth-f'>email
                      <input type='email' value={email} onChange={(e) => setEmail(e.target.value)} autoComplete='email' />
                    </label>
                    <p className='auth-sub'>Checking out as a guest. <a href='#/login'>Log in</a> to use saved addresses.</p>
                  </>
                )}
                <button type='button' className='btn pink' onClick={next1}>continue</button>
              </Step>

              <Step n={2} title='delivery address' active={step === 2} done={step > 2} onEdit={() => setStep(2)}>
                {saved.length > 0 && (
                  <label className='auth-f'>saved addresses
                    <select defaultValue='' onChange={(e) => { const a = saved.find((s) => s.id === e.target.value); if (a) setAddr(fromSaved(a)); }}>
                      <option value=''>use a saved address</option>
                      {saved.map((s) => <option key={s.id} value={s.id}>{(s.label || 'Address') + ' - ' + s.line1 + ', ' + s.city}</option>)}
                    </select>
                  </label>
                )}
                <AddressForm v={addr} set={setAddr} />
                {user && <label className='auth-check'><input type='checkbox' checked={saveAddr} onChange={(e) => setSaveAddr(e.target.checked)} /> save this address to my account</label>}
                <label className='auth-check'><input type='checkbox' checked={billSame} onChange={(e) => setBillSame(e.target.checked)} /> billing address is the same</label>
                {!billSame && <AddressForm v={bill} set={setBill} />}
                <button type='button' className='btn pink' onClick={next2}>continue</button>
              </Step>

              <Step n={3} title='shipping' active={step === 3} done={step > 3} onEdit={() => setStep(3)}>
                <label className='co-opt'>
                  <input type='radio' checked readOnly />
                  <span><b>Standard delivery</b><br /><small>arrives in about {ship ? ship.etaDays : '4-7'} days</small></span>
                  <b>{ship && ship.flatShippingPaise ? 'free over ' + money(ship.freeAbovePaise) : 'free'}</b>
                </label>
                <button type='button' className='btn pink' onClick={next3}>continue</button>
              </Step>

              <Step n={4} title='review and pay' active={step === 4} done={false} onEdit={() => {}}>
                <div className='co-coupon'>
                  <label className='auth-f'>coupon code
                    <input value={coupon} onChange={(e) => setCoupon(e.target.value)} maxLength={40} />
                  </label>
                  <button type='button' className='btn' onClick={() => refreshQuote(coupon.trim())} disabled={!coupon.trim() || busy}>apply</button>
                </div>
                {couponMsg && <p className='auth-ok' role='status'>{couponMsg}</p>}
                <p className='auth-sub'>Delivering to {addr.fullName}, {addr.line1}, {addr.city} {addr.pincode}</p>
                <button type='button' className='btn pink big-btn' onClick={pay} disabled={busy || !q}>
                  {busy ? 'one sec...' : q ? 'pay ' + money(q.total_paise) + ' securely' : 'pricing...'}
                </button>
                <p className='auth-sub'>Payments are processed by Razorpay. We never see your card details.</p>
              </Step>
              <p className='auth-err' role='alert' aria-live='polite'>{err}</p>
            </div>

            <aside className='co-sum' aria-label='Order summary'>
              <h2>your order</h2>
              <ul>
                {(q ? q.lines.map((l) => ({ key: l.variant_id, name: l.name, size: l.size, qty: l.qty, line: l.line })) : cart.lines.map((l) => ({ key: l.key, name: l.name, size: l.size, qty: l.qty, line: Math.round(l.unit * 100) * l.qty }))).map((l) => (
                  <li key={l.key}><span>{l.name} <small>({l.size}) x {l.qty}</small></span><b>{money(l.line)}</b></li>
                ))}
              </ul>
              {q ? (
                <dl className='co-totals'>
                  <div><dt>subtotal</dt><dd>{money(q.subtotal_paise)}</dd></div>
                  {q.discount_paise > 0 && <div><dt>discount</dt><dd>- {money(q.discount_paise)}</dd></div>}
                  <div><dt>shipping</dt><dd>{q.shipping_paise > 0 ? money(q.shipping_paise) : 'free'}</dd></div>
                  <div className='co-grand'><dt>total</dt><dd>{money(q.total_paise)}</dd></div>
                  <div className='co-small'><dt>GST included</dt><dd>{money(q.tax_paise)}</dd></div>
                </dl>
              ) : (
                <p className='auth-sub'>Final total is calculated by our server at the last step.</p>
              )}
            </aside>
          </div>
        )}
      </div>
    </section>
  );
}
