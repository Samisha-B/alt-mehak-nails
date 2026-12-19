import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { useCart } from '../lib/cart.jsx';
import { api, apiBlob } from '../lib/api.js';
import { money, fmtDate, fmtDateTime, STATUS, CANCELLABLE, REASONS, FLOW, rank } from './format.js';

const COLS = 'id,order_number,status,payment_status,subtotal_paise,discount_paise,shipping_paise,tax_paise,total_paise,coupon_code,shipping_address,shipping_method,tracking_number,courier,created_at,paid_at,shipped_at,delivered_at,cancelled_at';

export function Chip({ status }) {
  const hit = STATUS[status] || [String(status).split('_').join(' '), 'ok'];
  return <span className={'acct-chip ' + hit[1]}>{hit[0]}</span>;
}

export function OrderList() {
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    let alive = true;
    supabase.from('orders').select(COLS).order('created_at', { ascending: false }).limit(50).then(({ data, error }) => {
      if (!alive) return;
      if (error) setErr('Could not load your orders. Try again in a moment.');
      else setRows(data);
    });
    return () => {
      alive = false;
    };
  }, []);

  if (err) return <div className='acct-card'><p className='auth-err' role='alert'>{err}</p></div>;
  if (!rows) return <p className='auth-sub'>loading your orders...</p>;
  if (!rows.length) {
    return (
      <div className='acct-card'>
        <p>Nothing here yet, excuze moi.</p>
        <a className='btn pink' href='#/shop'>browse sets</a>
      </div>
    );
  }
  return (
    <ul className='acct-orders'>
      {rows.map((o) => (
        <li key={o.id}>
          <a href={'#/account/orders/' + o.order_number}>
            <span><b>{o.order_number}</b><small>{fmtDate(o.created_at)}</small></span>
            <Chip status={o.status} />
            <b>{money(o.total_paise)}</b>
          </a>
        </li>
      ))}
    </ul>
  );
}

function Stepper({ status }) {
  const at = rank(status);
  if (at < 0) return null;
  return (
    <ol className='acct-steps' aria-label='Order progress'>
      {FLOW.map((s, i) => (
        <li key={s} className={i < at ? 'done' : i === at ? 'now' : ''} aria-current={i === at ? 'step' : undefined}>
          <span>{i < at ? '✓' : i + 1}</span>{s}
        </li>
      ))}
    </ol>
  );
}

export function OrderDetail({ number }) {
  const cart = useCart();
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [panel, setPanel] = useState('');
  const [reason, setReason] = useState('');
  const [details, setDetails] = useState('');

  const load = useCallback(async () => {
    const { data: order, error } = await supabase.from('orders').select(COLS).eq('order_number', number).maybeSingle();
    if (error || !order) {
      setErr(error ? 'Could not load this order.' : 'We could not find that order.');
      return;
    }
    const [items, events, pays, st] = await Promise.all([
      supabase.from('order_items').select('id,variant_id,product_id,name_snapshot,size,qty,unit_price_paise,line_total_paise').eq('order_id', order.id).order('name_snapshot'),
      supabase.from('order_events').select('id,type,message,created_at').eq('order_id', order.id).order('created_at', { ascending: true }),
      supabase.from('payments').select('id,method,status,amount_paise,created_at').eq('order_id', order.id).order('created_at', { ascending: true }),
      supabase.from('site_settings').select('return_window_days').maybeSingle(),
    ]);
    setD({
      order,
      items: items.data || [],
      events: events.data || [],
      pays: pays.data || [],
      windowDays: (st.data && st.data.return_window_days) || 7,
    });
    setErr('');
  }, [number]);

  useEffect(() => {
    setD(null);
    setMsg('');
    setPanel('');
    load();
  }, [load]);

  async function act(body, okMsg) {
    setBusy(true);
    setMsg('');
    setErr('');
    try {
      const r = await api('account/action', { method: 'POST', body });
      setMsg(okMsg(r));
      setPanel('');
      await load();
    } catch (e) {
      setErr(e.message);
    }
    setBusy(false);
  }

  async function invoice(o) {
    setBusy(true);
    setErr('');
    try {
      const blob = await apiBlob('orders/invoice?number=' + encodeURIComponent(o.order_number));
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'invoice-' + o.order_number + '.pdf';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    } catch (e) {
      setErr(e.message);
    }
    setBusy(false);
  }

  function reorder() {
    const list = d.items.filter((i) => i.variant_id).map((i) => ({ variantId: i.variant_id, productId: i.product_id, name: i.name_snapshot, size: i.size, price: i.unit_price_paise / 100, qty: i.qty }));
    if (!list.length) {
      setErr('These sets are not available any more.');
      return;
    }
    cart.addVariants(list);
    setErr('');
    setMsg('Added ' + list.length + (list.length === 1 ? ' set' : ' sets') + ' to your cart. Open the cart at the top right to check out. Sold-out sizes are flagged there.');
  }

  if (!d) {
    return err
      ? <div className='acct-card'><p className='auth-err' role='alert'>{err}</p><a className='btn' href='#/account/orders'>back to orders</a></div>
      : <p className='auth-sub'>loading your order...</p>;
  }

  const o = d.order;
  const a = o.shipping_address || {};
  const base = new Date(o.delivered_at || o.shipped_at || o.paid_at || o.created_at).getTime();
  const canReturn = o.status === 'delivered' && Date.now() <= base + d.windowDays * 86400000;
  const canCancel = CANCELLABLE.includes(o.status);
  const paidAmt = o.payment_status === 'paid' ? money(o.total_paise) : '';

  return (
    <div className='acct-stack'>
      <p><a href='#/account/orders'>← all orders</a></p>
      <div className='acct-card acct-wide'>
        <div className='acct-row'>
          <div><b>{o.order_number}</b><br /><small>placed {fmtDateTime(o.created_at)}</small></div>
          <Chip status={o.status} />
        </div>
        <Stepper status={o.status} />
        {o.tracking_number && <p>Tracking: <b>{o.courier ? o.courier + ' ' : ''}{o.tracking_number}</b></p>}
      </div>

      <p className='auth-ok' role='status' aria-live='polite'>{msg}</p>
      <p className='auth-err' role='alert' aria-live='polite'>{err}</p>

      <div className='acct-card acct-wide'>
        <p className='micro'>items</p>
        <ul className='acct-lines'>
          {d.items.map((i) => (
            <li key={i.id}><span>{i.name_snapshot} <small>({i.size}) x {i.qty}</small></span><b>{money(i.line_total_paise)}</b></li>
          ))}
        </ul>
        <dl className='acct-totals'>
          <div><dt>subtotal</dt><dd>{money(o.subtotal_paise)}</dd></div>
          {o.discount_paise > 0 && <div><dt>discount{o.coupon_code ? ' (' + o.coupon_code + ')' : ''}</dt><dd>- {money(o.discount_paise)}</dd></div>}
          <div><dt>shipping</dt><dd>{o.shipping_paise > 0 ? money(o.shipping_paise) : 'free'}</dd></div>
          <div className='acct-grand'><dt>total</dt><dd>{money(o.total_paise)}</dd></div>
          <div className='acct-small'><dt>GST included</dt><dd>{money(o.tax_paise)}</dd></div>
        </dl>
      </div>

      <div className='acct-two'>
        <div className='acct-card'>
          <p className='micro'>delivering to</p>
          <p>{a.fullName}<br />{a.line1}{a.line2 ? ', ' + a.line2 : ''}<br />{a.city}, {a.state} {a.pincode}<br />{a.phone}</p>
        </div>
        <div className='acct-card'>
          <p className='micro'>payment</p>
          {d.pays.length === 0 && <p>{o.payment_status.split('_').join(' ')}</p>}
          {d.pays.map((p) => (
            <p key={p.id}>{p.method || 'online'} · {p.status} · {money(p.amount_paise)}</p>
          ))}
        </div>
      </div>

      <div className='acct-actions'>
        <button type='button' className='btn' onClick={reorder} disabled={busy}>reorder</button>
        {o.payment_status === 'paid' && <button type='button' className='btn' onClick={() => invoice(o)} disabled={busy}>download invoice</button>}
        {canCancel && <button type='button' className='btn' onClick={() => setPanel(panel === 'cancel' ? '' : 'cancel')} aria-expanded={panel === 'cancel'}>cancel order</button>}
        {canReturn && <button type='button' className='btn' onClick={() => setPanel(panel === 'return' ? '' : 'return')} aria-expanded={panel === 'return'}>request a return</button>}
      </div>

      {panel === 'cancel' && (
        <div className='acct-card acct-wide acct-confirm'>
          <p><b>Cancel this order?</b></p>
          <p className='auth-sub'>{paidAmt ? 'You paid ' + paidAmt + '. We will refund it to your original payment method in 5-7 working days.' : 'You have not been charged.'}</p>
          <div className='acct-actions'>
            <button type='button' className='btn pink' disabled={busy} onClick={() => act({ action: 'cancel', orderId: o.id }, (r) => (r.refund === 'started' ? 'Order cancelled. Your refund of ' + money(r.amountPaise) + ' is on its way.' : r.refund === 'manual' ? 'Order cancelled. We are arranging your refund and will email you.' : 'Order cancelled.'))}>yes, cancel it</button>
            <button type='button' className='btn' onClick={() => setPanel('')}>keep my order</button>
          </div>
        </div>
      )}

      {panel === 'return' && (
        <form className='acct-card acct-wide acct-confirm' onSubmit={(e) => { e.preventDefault(); act({ action: 'return', orderId: o.id, reasonCode: reason, details: details.trim() || undefined }, () => 'Return requested. We will review it and get back to you.'); }}>
          <p><b>Request a return</b></p>
          <label className='auth-f'>why are you returning it?
            <select value={reason} onChange={(e) => setReason(e.target.value)} required>
              <option value=''>choose a reason</option>
              {REASONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
          <label className='auth-f'>anything else we should know? (optional)
            <textarea value={details} onChange={(e) => setDetails(e.target.value)} maxLength={1000} rows={3} />
          </label>
          <div className='acct-actions'>
            <button className='btn pink' disabled={busy || !reason}>send return request</button>
            <button type='button' className='btn' onClick={() => setPanel('')}>never mind</button>
          </div>
        </form>
      )}

      <div className='acct-card acct-wide'>
        <p className='micro'>timeline</p>
        {d.events.length === 0 && <p className='auth-sub'>No updates yet.</p>}
        <ol className='acct-tl'>
          {d.events.map((e) => (
            <li key={e.id}><b>{e.message || e.type.split('_').join(' ')}</b><small>{fmtDateTime(e.created_at)}</small></li>
          ))}
        </ol>
      </div>
    </div>
  );
}
