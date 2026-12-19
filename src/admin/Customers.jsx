import { useState } from 'react';
import { useAdm } from './api.js';
import { Chip } from '../account/Orders.jsx';
import { fmtDate } from '../account/format.js';
import { FINGER_LIST, colOf } from '../account/sizeUtil.js';
import { Pager, Load, rupee, human, useDebounced } from './ui.jsx';

export function CustomerList() {
  const [qs, setQs] = useState('');
  const [page, setPage] = useState(1);
  const q = useDebounced(qs);
  const r = useAdm('customers.list', { page, q: q || undefined });
  return (
    <div className='acct-stack'>
      <div className='adm-bar'><input className='adm-mini' value={qs} onChange={(e) => { setQs(e.target.value); setPage(1); }} placeholder='search name, email or phone' aria-label='Search customers' maxLength={60} /></div>
      <Load r={r}>
        {r.data && (
          <>
            <div className='adm-scroll'>
              <table className='adm-table'>
                <thead><tr><th>customer</th><th>joined</th><th>orders</th><th>lifetime value</th><th>role</th></tr></thead>
                <tbody>
                  {r.data.rows.map((c) => (
                    <tr key={c.id}>
                      <td><a href={'#/admin/customers/' + c.id}><b>{c.full_name || c.email}</b></a><br /><small>{c.email}</small></td>
                      <td>{fmtDate(c.created_at)}</td><td>{c.orders}</td><td>{rupee(c.ltvPaise)}</td><td>{c.role}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pager page={page} total={r.data.total} size={r.data.pageSize} onPage={setPage} />
          </>
        )}
      </Load>
    </div>
  );
}

export function CustomerDetail({ id }) {
  const r = useAdm('customers.get', { id });
  return (
    <div className='acct-stack'>
      <p><a href='#/admin/customers'>← all customers</a></p>
      <Load r={r}>
        {r.data && (
          <>
            <div className='acct-card acct-wide'>
              <p><b>{r.data.profile.full_name || r.data.profile.email}</b></p>
              <p className='auth-sub'>{r.data.profile.email} · {r.data.profile.phone || 'no phone'} · joined {fmtDate(r.data.profile.created_at)} · role {r.data.profile.role}</p>
              <p>{r.data.paidOrders} paid orders · lifetime value <b>{rupee(r.data.ltvPaise)}</b> · {r.data.addresses} saved addresses</p>
              <p className='auth-sub'>emails about drops: {r.data.profile.marketing_consent ? 'allowed' : 'not allowed'}{r.data.profile.deletion_requested_at ? ' · asked for account deletion on ' + fmtDate(r.data.profile.deletion_requested_at) : ''}</p>
            </div>
            <div className='acct-card acct-wide'>
              <p className='micro'>orders</p>
              {r.data.orders.length === 0 && <p className='auth-sub'>No orders yet.</p>}
              <ul className='adm-list'>{r.data.orders.map((o) => <li key={o.id}><a href={'#/admin/orders/' + o.id}>{o.order_number}</a><Chip status={o.status} /><span>{human(o.payment_status)}</span><b>{rupee(o.total_paise)}</b></li>)}</ul>
            </div>
            <div className='acct-card acct-wide'>
              <p className='micro'>saved nail sizes</p>
              {r.data.sizes.length === 0 && <p className='auth-sub'>None saved.</p>}
              {r.data.sizes.map((s) => <p key={s.id}><b>{s.label}</b> {s.suggested_size ? '(size ' + s.suggested_size + ')' : ''}<br /><small>{FINGER_LIST.map((f) => f + ' ' + s[colOf(f)] + ' mm').join(' · ')}</small></p>)}
            </div>
          </>
        )}
      </Load>
    </div>
  );
}
