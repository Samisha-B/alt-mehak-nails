import { useEffect, useState } from 'react';
import { useAuth } from '../lib/auth.jsx';
import { apiBlob } from '../lib/api.js';
import { adm, useAdm } from './api.js';
import { Chip } from '../account/Orders.jsx';
import { STATUS, fmtDate, fmtDateTime } from '../account/format.js';
import { Pager, Msg, Load, rupee, human, useDebounced } from './ui.jsx';

const STATUSES = Object.keys(STATUS);
const PAYS = ['pending', 'paid', 'failed', 'refunded', 'partially_refunded'];
const BLANK = { q: '', status: '', payment: '', coupon: '', from: '', to: '', sort: 'new' };
const LABEL = { processing: 'start processing', packed: 'mark packed', shipped: 'mark shipped', out_for_delivery: 'out for delivery', delivered: 'mark delivered', cancelled: 'cancel order', return_approved: 'approve return', returned: 'mark returned', refunded: 'mark refunded' };
const QT = String.fromCharCode(34);
const AP = String.fromCharCode(39);
// spreadsheet formulas in exported cells are neutralised
const cell = (v) => {
  const s = String(v == null ? '' : v);
  const t = /^[=+@-]/.test(s) ? AP + s : s;
  return QT + t.split(QT).join(QT + QT) + QT;
};

export function OrderList() {
  const [f, setF] = useState(BLANK);
  const [page, setPage] = useState(1);
  const [sel, setSel] = useState([]);
  const [vname, setVname] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const q = useDebounced(f.q);
  const filters = Object.fromEntries(Object.entries({ ...f, q }).filter(([, v]) => v));
  const r = useAdm('orders.list', { ...filters, page });
  const views = useAdm('views.list', { scope: 'orders' });
  const set = (k, v) => { setF({ ...f, [k]: v }); setPage(1); setSel([]); };

  async function saveView() {
    if (!vname.trim()) return;
    try {
      await adm('views.save', { scope: 'orders', name: vname.trim(), filters: Object.fromEntries(Object.entries(f).filter(([, v]) => v)) });
      setVname('');
      setMsg('View saved.');
      views.reload();
    } catch (e) { setErr(e.message); }
  }

  async function delView(id) {
    try { await adm('views.delete', { id }); views.reload(); } catch (e) { setErr(e.message); }
  }

  async function bulkPack() {
    setBusy(true);
    setErr('');
    let ok = 0;
    for (const id of sel) {
      try { await adm('orders.transition', { id, to: 'packed' }); ok += 1; } catch (e) { setErr('Some orders could not be marked packed: ' + e.message); }
    }
    setMsg(ok + ' marked packed.');
    setSel([]);
    setBusy(false);
    r.reload();
  }

  function exportCsv() {
    const rows = r.data.rows;
    const head = ['order', 'date', 'customer', 'email', 'status', 'payment', 'total_inr', 'coupon'];
    const lines = [head.join(',')].concat(rows.map((o) => [o.order_number, o.created_at, o.customer, o.guest_email, o.status, o.payment_status, (o.total_paise / 100).toFixed(2), o.coupon_code].map(cell).join(',')));
    const url = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'orders.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  const rows = r.data ? r.data.rows : [];
  const packable = sel.filter((id) => (rows.find((o) => o.id === id) || {}).status === 'processing');

  return (
    <div className='acct-stack'>
      <div className='adm-filters'>
        <label className='auth-f'>search<input value={f.q} onChange={(e) => set('q', e.target.value)} placeholder='order, email or phone' maxLength={60} /></label>
        <label className='auth-f'>status<select value={f.status} onChange={(e) => set('status', e.target.value)}><option value=''>all</option>{STATUSES.map((s) => <option key={s} value={s}>{human(s)}</option>)}</select></label>
        <label className='auth-f'>payment<select value={f.payment} onChange={(e) => set('payment', e.target.value)}><option value=''>all</option>{PAYS.map((s) => <option key={s} value={s}>{human(s)}</option>)}</select></label>
        <label className='auth-f'>coupon<input value={f.coupon} onChange={(e) => set('coupon', e.target.value)} maxLength={40} /></label>
        <label className='auth-f'>from<input type='date' value={f.from} onChange={(e) => set('from', e.target.value)} /></label>
        <label className='auth-f'>to<input type='date' value={f.to} onChange={(e) => set('to', e.target.value)} /></label>
        <label className='auth-f'>sort<select value={f.sort} onChange={(e) => set('sort', e.target.value)}><option value='new'>newest</option><option value='old'>oldest</option><option value='high'>highest total</option><option value='low'>lowest total</option></select></label>
      </div>

      <div className='adm-bar'>
        <span className='auth-sub'>saved views</span>
        {views.data && views.data.rows.map((v) => (
          <span key={v.id} className='adm-view'>
            <button type='button' className='btn small' onClick={() => { setF({ ...BLANK, ...v.filters }); setPage(1); }}>{v.name}</button>
            <button type='button' className='linkbtn' aria-label={'Delete view ' + v.name} onClick={() => delView(v.id)}>x</button>
          </span>
        ))}
        <input className='adm-mini' value={vname} onChange={(e) => setVname(e.target.value)} placeholder='name this view' maxLength={60} aria-label='View name' />
        <button type='button' className='btn small' onClick={saveView} disabled={!vname.trim()}>save view</button>
      </div>

      <div className='adm-bar'>
        <button type='button' className='btn small pink' disabled={busy || packable.length === 0} onClick={bulkPack}>mark packed ({packable.length})</button>
        <button type='button' className='btn small' disabled={!rows.length} onClick={exportCsv}>export this page (csv)</button>
      </div>
      <Msg ok={msg} err={err} />

      <Load r={r}>
        {r.data && (
          <>
            {rows.length === 0 && <div className='acct-card'><p>Nothing here yet, excuze moi.</p></div>}
            {rows.length > 0 && (
              <div className='adm-scroll'>
                <table className='adm-table'>
                  <thead><tr><th><span className='adm-hide'>select</span></th><th>order</th><th>date</th><th>customer</th><th>status</th><th>payment</th><th>total</th></tr></thead>
                  <tbody>
                    {rows.map((o) => (
                      <tr key={o.id}>
                        <td><input type='checkbox' aria-label={'Select ' + o.order_number} checked={sel.includes(o.id)} onChange={(e) => setSel(e.target.checked ? [...sel, o.id] : sel.filter((x) => x !== o.id))} /></td>
                        <td><a href={'#/admin/orders/' + o.id}><b>{o.order_number}</b></a></td>
                        <td>{fmtDate(o.created_at)}</td>
                        <td>{o.customer}<br /><small>{o.guest_email}</small></td>
                        <td><Chip status={o.status} /></td>
                        <td>{human(o.payment_status)}</td>
                        <td>{rupee(o.total_paise)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <Pager page={page} total={r.data.total} size={r.data.pageSize} onPage={setPage} />
            <p className='auth-sub'>{r.data.total} orders</p>
          </>
        )}
      </Load>
    </div>
  );
}

export function OrderDetail({ id }) {
  const { profile } = useAuth();
  const isAdmin = Boolean(profile && profile.role === 'admin');
  const r = useAdm('orders.get', { id });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [to, setTo] = useState('');
  const [note, setNote] = useState('');
  const [courier, setCourier] = useState('');
  const [track, setTrack] = useState('');
  const [notes, setNotes] = useState('');
  const [refund, setRefund] = useState(null);
  const o = r.data && r.data.order;

  useEffect(() => {
    if (o) {
      setCourier(o.courier || '');
      setTrack(o.tracking_number || '');
      setNotes(o.notes || '');
    }
  }, [o && o.id, o && o.tracking_number]);

  async function run(fn, ok) {
    setBusy(true);
    setMsg('');
    setErr('');
    try {
      await fn();
      setMsg(ok);
      r.reload();
    } catch (e) { setErr(e.message); }
    setBusy(false);
  }

  const move = () => run(async () => {
    await adm('orders.transition', { id, to, trackingNumber: track || undefined, courier: courier || undefined, note: note || undefined });
    setTo('');
    setNote('');
  }, 'Status updated.');
  const saveInfo = () => run(() => adm('orders.update', { id, trackingNumber: track, courier, notes }), 'Saved.');
  const resend = () => run(() => adm('orders.resend', { id }), 'Confirmation email sent (if email is set up).');
  const doRefund = () => run(async () => {
    await adm('orders.refund', { id, amountInr: Number(refund.amount), reason: refund.reason, restock: refund.restock });
    setRefund(null);
  }, 'Refund started.');

  async function invoice() {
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
    } catch (e) { setErr(e.message); }
    setBusy(false);
  }

  return (
    <div className='acct-stack'>
      <p><a href='#/admin/orders'>← all orders</a></p>
      <Load r={r}>
        {o && (() => {
          const d = r.data;
          const a = o.shipping_address || {};
          const refunded = d.refunds.filter((x) => x.status !== 'failed').reduce((s, x) => s + x.amount_paise, 0);
          const left = o.total_paise - refunded;
          const canRefund = isAdmin && ['paid', 'partially_refunded'].includes(o.payment_status) && left > 0;
          return (
            <>
              <div className='acct-card acct-wide'>
                <div className='acct-row'>
                  <div><b>{o.order_number}</b><br /><small>placed {fmtDateTime(o.created_at)}</small></div>
                  <Chip status={o.status} />
                </div>
                <p>{d.customer ? <a href={'#/admin/customers/' + d.customer.id}>{d.customer.full_name || d.customer.email}</a> : 'Guest'} · {o.guest_email}</p>
                <p className='auth-sub'>payment: {human(o.payment_status)}{o.coupon_code ? ' · coupon ' + o.coupon_code : ''}</p>
              </div>
              <Msg ok={msg} err={err} />

              <div className='acct-card acct-wide'>
                <p className='micro'>change status</p>
                {d.nextStates.length === 0 && <p className='auth-sub'>No further status changes are possible.</p>}
                <div className='acct-actions'>
                  {d.nextStates.map((s) => <button key={s} type='button' className={'btn small' + (to === s ? ' pink' : '')} aria-pressed={to === s} disabled={busy} onClick={() => setTo(to === s ? '' : s)}>{LABEL[s] || human(s)}</button>)}
                </div>
                {to && (
                  <div className='adm-form'>
                    {to === 'shipped' && (
                      <>
                        <label className='auth-f'>courier<input value={courier} onChange={(e) => setCourier(e.target.value)} maxLength={40} /></label>
                        <label className='auth-f'>tracking number<input value={track} onChange={(e) => setTrack(e.target.value)} maxLength={60} /></label>
                      </>
                    )}
                    <label className='auth-f adm-wide'>message to customer (optional)<input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} /></label>
                    <div className='acct-actions adm-wide'>
                      <button type='button' className='btn pink' disabled={busy} onClick={move}>confirm: {LABEL[to] || human(to)}</button>
                      <button type='button' className='btn' onClick={() => setTo('')}>never mind</button>
                    </div>
                    {to === 'cancelled' && <p className='auth-warn adm-wide'>Cancelling puts the stock back. If it was paid, refund it below afterwards.</p>}
                  </div>
                )}
              </div>

              <div className='acct-card acct-wide'>
                <p className='micro'>items</p>
                <ul className='acct-lines'>{d.items.map((i) => <li key={i.id}><span>{i.name_snapshot} <small>({i.size}) x {i.qty} · {i.sku}</small></span><b>{rupee(i.line_total_paise)}</b></li>)}</ul>
                <dl className='acct-totals'>
                  <div><dt>subtotal</dt><dd>{rupee(o.subtotal_paise)}</dd></div>
                  {o.discount_paise > 0 && <div><dt>discount</dt><dd>- {rupee(o.discount_paise)}</dd></div>}
                  <div><dt>shipping</dt><dd>{rupee(o.shipping_paise)}</dd></div>
                  <div className='acct-grand'><dt>total</dt><dd>{rupee(o.total_paise)}</dd></div>
                  <div className='acct-small'><dt>GST included</dt><dd>{rupee(o.tax_paise)}</dd></div>
                </dl>
              </div>

              <div className='adm-cols'>
                <div className='acct-card acct-wide'>
                  <p className='micro'>ship to</p>
                  <p>{a.fullName}<br />{a.line1}{a.line2 ? ', ' + a.line2 : ''}<br />{a.city}, {a.state} {a.pincode}<br />{a.phone}</p>
                </div>
                <div className='acct-card acct-wide'>
                  <p className='micro'>payment and refunds</p>
                  {d.payments.map((p) => <p key={p.id}>{p.method || 'online'} · {p.status} · {rupee(p.amount_paise)}<br /><small>{p.razorpay_payment_id}</small></p>)}
                  {d.refunds.map((x) => <p key={x.id}>refund {rupee(x.amount_paise)} · {x.status}<br /><small>{x.reason}</small></p>)}
                  {canRefund && !refund && <button type='button' className='btn small' onClick={() => setRefund({ amount: String(left / 100), reason: '', restock: false })}>refund</button>}
                </div>
              </div>

              {refund && (
                <div className='acct-card acct-wide acct-confirm'>
                  <p><b>Refund</b> (up to {rupee(left)})</p>
                  <div className='adm-form'>
                    <label className='auth-f'>amount (₹)<input type='number' min='1' step='0.01' value={refund.amount} onChange={(e) => setRefund({ ...refund, amount: e.target.value })} /></label>
                    <label className='auth-f'>reason<input value={refund.reason} onChange={(e) => setRefund({ ...refund, reason: e.target.value })} maxLength={200} /></label>
                    <label className='auth-check adm-wide'><input type='checkbox' checked={refund.restock} onChange={(e) => setRefund({ ...refund, restock: e.target.checked })} /> put the items back in stock</label>
                  </div>
                  <div className='acct-actions'>
                    <button type='button' className='btn pink' disabled={busy || refund.reason.trim().length < 3 || !(Number(refund.amount) > 0)} onClick={doRefund}>send refund to Razorpay</button>
                    <button type='button' className='btn' onClick={() => setRefund(null)}>cancel</button>
                  </div>
                </div>
              )}

              <div className='acct-card acct-wide'>
                <p className='micro'>tracking and internal notes</p>
                <div className='adm-form'>
                  <label className='auth-f'>courier<input value={courier} onChange={(e) => setCourier(e.target.value)} maxLength={40} /></label>
                  <label className='auth-f'>tracking number<input value={track} onChange={(e) => setTrack(e.target.value)} maxLength={60} /></label>
                  <label className='auth-f adm-wide'>internal notes (customers never see these)<textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={2000} /></label>
                </div>
                <div className='acct-actions'>
                  <button type='button' className='btn small pink' disabled={busy} onClick={saveInfo}>save</button>
                  {o.payment_status === 'paid' && <button type='button' className='btn small' disabled={busy} onClick={invoice}>download invoice</button>}
                  {o.payment_status === 'paid' && <button type='button' className='btn small' disabled={busy} onClick={resend}>resend confirmation email</button>}
                </div>
              </div>

              {d.returns.length > 0 && (
                <div className='acct-card acct-wide'>
                  <p className='micro'>returns</p>
                  {d.returns.map((x) => <p key={x.id}>{human(x.reason_code)} · {x.status} · <a href='#/admin/returns'>open returns</a></p>)}
                </div>
              )}

              <div className='acct-card acct-wide'>
                <p className='micro'>timeline</p>
                <ol className='acct-tl'>{d.events.map((e) => <li key={e.id}><b>{e.message || human(e.type)}</b><small>{fmtDateTime(e.created_at)}{e.is_internal ? ' · internal' : ''}{e.actor_role ? ' · ' + e.actor_role : ''}</small></li>)}</ol>
              </div>
            </>
          );
        })()}
      </Load>
    </div>
  );
}
