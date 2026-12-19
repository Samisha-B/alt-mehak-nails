import { useState } from 'react';
import { useAuth } from '../lib/auth.jsx';
import { adm, useAdm } from './api.js';
import { Msg, Load, Tone, rupee, human } from './ui.jsx';
import { fmtDateTime } from '../account/format.js';

const TABS = ['requested', 'approved', 'received', 'refunded', 'rejected', 'all'];

export default function Returns() {
  const { profile } = useAuth();
  const isAdmin = Boolean(profile && profile.role === 'admin');
  const [tab, setTab] = useState('requested');
  const [restock, setRestock] = useState(true);
  const [rf, setRf] = useState(null);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const r = useAdm('returns.list', { status: tab });

  async function run(fn, ok) {
    setBusy(true);
    setMsg('');
    setErr('');
    try { await fn(); setMsg(ok); setRf(null); r.reload(); } catch (e) { setErr(e.message); }
    setBusy(false);
  }
  const action = (id, a) => run(() => adm('returns.action', { id, action: a, restock: a === 'receive' ? restock : false }), 'Done.');

  return (
    <div className='acct-stack'>
      <div className='adm-bar'>{TABS.map((t) => <button key={t} type='button' className={'btn small' + (tab === t ? ' pink' : '')} aria-pressed={tab === t} onClick={() => setTab(t)}>{t}</button>)}</div>
      <Msg ok={msg} err={err} />
      <Load r={r}>
        {r.data && r.data.rows.length === 0 && <div className='acct-card'><p>Nothing here yet, excuze moi.</p></div>}
        {r.data && r.data.rows.map((x) => (
          <div key={x.id} className='acct-card acct-wide'>
            <div className='acct-row'>
              <div><a href={'#/admin/orders/' + x.order_id}><b>{x.orders ? x.orders.order_number : 'order'}</b></a> <small>{fmtDateTime(x.created_at)}</small></div>
              <Tone tone={x.status === 'requested' ? 'warn' : x.status === 'rejected' ? 'bad' : ''}>{x.status}</Tone>
            </div>
            <p>{x.customer ? (x.customer.full_name || x.customer.email) : 'customer'} · reason: <b>{human(x.reason_code)}</b></p>
            {x.details && <p className='auth-sub'>{x.details}</p>}
            <div className='acct-actions'>
              {x.status === 'requested' && <><button type='button' className='btn small pink' disabled={busy} onClick={() => action(x.id, 'approve')}>approve</button><button type='button' className='btn small' disabled={busy} onClick={() => action(x.id, 'reject')}>reject</button></>}
              {x.status === 'approved' && <><label className='auth-check'><input type='checkbox' checked={restock} onChange={(e) => setRestock(e.target.checked)} /> put items back in stock</label><button type='button' className='btn small pink' disabled={busy} onClick={() => action(x.id, 'receive')}>mark received</button></>}
              {x.status === 'received' && isAdmin && !rf && <button type='button' className='btn small pink' onClick={() => setRf({ id: x.id, orderId: x.order_id, amount: String((x.orders ? x.orders.total_paise : 0) / 100), reason: 'Return refund' })}>refund</button>}
              {x.status === 'received' && !isAdmin && <span className='auth-sub'>An admin issues the refund.</span>}
            </div>
            {rf && rf.id === x.id && (
              <div className='adm-form acct-confirm'>
                <label className='auth-f'>amount (₹) of {rupee(x.orders ? x.orders.total_paise : 0)}<input type='number' min='1' step='0.01' value={rf.amount} onChange={(e) => setRf({ ...rf, amount: e.target.value })} /></label>
                <label className='auth-f'>reason<input value={rf.reason} onChange={(e) => setRf({ ...rf, reason: e.target.value })} maxLength={200} /></label>
                <div className='acct-actions adm-wide'>
                  <button type='button' className='btn pink' disabled={busy || rf.reason.trim().length < 3} onClick={() => run(() => adm('orders.refund', { id: rf.orderId, amountInr: Number(rf.amount), reason: rf.reason, restock: false, returnId: rf.id }), 'Refund started.')}>send refund to Razorpay</button>
                  <button type='button' className='btn' onClick={() => setRf(null)}>cancel</button>
                </div>
              </div>
            )}
          </div>
        ))}
      </Load>
    </div>
  );
}
