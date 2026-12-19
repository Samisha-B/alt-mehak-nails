import { useEffect, useState } from 'react';
import { api } from './lib/api.js';

const money = (paise) => '₹' + (paise / 100).toLocaleString('en-IN');

export default function OrderPage({ number, token }) {
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const [gaveUp, setGaveUp] = useState(false);

  useEffect(() => {
    let alive = true;
    let tries = 0;
    let timer;
    async function load() {
      try {
        const r = await api('orders/status?number=' + encodeURIComponent(number) + (token ? '&t=' + encodeURIComponent(token) : ''));
        if (!alive) return;
        setData(r);
        setErr('');
        if (r.order.paymentStatus !== 'paid' && r.order.status === 'pending_payment') {
          tries += 1;
          if (tries < 20) timer = setTimeout(load, 3000);
          else setGaveUp(true);
        }
      } catch (e) {
        if (alive) setErr(e.message);
      }
    }
    load();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [number, token]);

  const o = data && data.order;
  const t = (data && data.accessToken) || token;
  const paid = o && o.paymentStatus === 'paid';

  return (
    <section className='co'>
      <div className='co-wrap'>
        {err && !o && (
          <div className='acct-card'>
            <p>{err}</p>
            <a className='btn' href='#/'>back home</a>
          </div>
        )}
        {!err && !o && <p className='auth-sub'>loading your order...</p>}
        {o && (
          <div className='authwin co-done'>
            <div className='auth-title'><span>{paid ? 'inbox.exe - order confirmed' : 'inbox.exe - confirming payment'}</span><span aria-hidden='true'>- x</span></div>
            <div className='authform'>
              {paid ? (
                <>
                  <h1 className='auth-h'>thank you, bestie!</h1>
                  <p className='auth-sub'>Order <b>{o.number}</b> is confirmed{o.email ? '. A confirmation email goes to ' + o.email + ' if emails are switched on.' : '.'}</p>
                </>
              ) : o.status === 'pending_payment' ? (
                <>
                  <h1 className='auth-h'>confirming your payment</h1>
                  <p className='auth-sub' role='status'>{gaveUp ? 'We have not received the confirmation yet. If money was deducted, the order will be confirmed automatically or the amount refunded. Reload this page in a few minutes.' : 'Hang tight, this usually takes a few seconds.'}</p>
                </>
              ) : (
                <>
                  <h1 className='auth-h'>order {o.status.split('_').join(' ')}</h1>
                  <p className='auth-sub'>This order was not paid. You can place it again from the shop.</p>
                </>
              )}

              <ul className='co-lines'>
                {o.items.map((i, n) => (
                  <li key={n}><span>{i.name} <small>({i.size}) x {i.qty}</small></span><b>{money(i.linePaise)}</b></li>
                ))}
              </ul>
              <dl className='co-totals'>
                <div><dt>subtotal</dt><dd>{money(o.subtotalPaise)}</dd></div>
                {o.discountPaise > 0 && <div><dt>discount</dt><dd>- {money(o.discountPaise)}</dd></div>}
                <div><dt>shipping</dt><dd>{o.shippingPaise > 0 ? money(o.shippingPaise) : 'free'}</dd></div>
                <div className='co-grand'><dt>total</dt><dd>{money(o.totalPaise)}</dd></div>
              </dl>
              {o.shippingAddress && (
                <p className='auth-sub'>Shipping to {o.shippingAddress.fullName}, {o.shippingAddress.line1}, {o.shippingAddress.city}, {o.shippingAddress.state} {o.shippingAddress.pincode}</p>
              )}
              {o.trackingNumber && <p className='auth-sub'>Tracking: {o.courier ? o.courier + ' ' : ''}{o.trackingNumber}</p>}
              <div className='co-actions'>
                {paid && <a className='btn' href={'/api/orders/invoice?number=' + encodeURIComponent(o.number) + '&t=' + encodeURIComponent(t || '')} target='_blank' rel='noopener noreferrer'>download invoice</a>}
                <a className='btn pink' href='#/shop'>continue shopping</a>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
