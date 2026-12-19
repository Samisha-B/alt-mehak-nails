import { useEffect, useState } from 'react';
import { adm, useAdm } from './api.js';
import { Msg, Load } from './ui.jsx';

// [key, label, kind: n number, t text, b yes/no, a long text, read from the database row]
const FIELDS = [
  ['freeShippingInr', 'free shipping above (₹)', 'n', (s) => s.free_shipping_threshold_paise / 100],
  ['flatShippingInr', 'shipping charge below that (₹)', 'n', (s) => s.flat_shipping_paise / 100],
  ['returnWindowDays', 'return window (days)', 'n', (s) => s.return_window_days],
  ['leadTimeDays', 'supplier lead time (days)', 'n', (s) => s.lead_time_days],
  ['lowStockDefault', 'default low-stock level', 'n', (s) => s.low_stock_default],
  ['abandonedAfterHours', 'abandoned cart after (hours)', 'n', (s) => s.abandoned_after_hours],
  ['vipLtvInr', 'VIP lifetime value (₹)', 'n', (s) => s.vip_ltv_paise / 100],
  ['vipOrderCount', 'VIP order count', 'n', (s) => s.vip_order_count],
  ['highReturnRatePercent', 'high return rate alert (%)', 'n', (s) => s.high_return_rate_percent],
  ['businessName', 'business name', 't', (s) => s.business_name],
  ['gstin', 'GSTIN (15 characters)', 't', (s) => s.gstin],
  ['businessState', 'business state (decides CGST/SGST or IGST)', 't', (s) => s.business_state],
  ['pickupPincode', 'pickup pincode', 't', (s) => s.pickup_pincode],
  ['supportEmail', 'support email', 't', (s) => s.support_email],
  ['businessAddress', 'business address (on invoices)', 'a', (s) => s.business_address],
  ['gstEnabled', 'GST enabled', 'b', (s) => s.gst_enabled],
];

export default function Settings() {
  const r = useAdm('settings.get', {});
  const team = useAdm('users.list', {});
  const [v, setV] = useState(null);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('staff');

  useEffect(() => {
    if (r.data && r.data.settings && !v) setV(Object.fromEntries(FIELDS.map(([k, , kind, get]) => [k, kind === 'b' ? Boolean(get(r.data.settings)) : String(get(r.data.settings) == null ? '' : get(r.data.settings))])));
  }, [r.data]);

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    setMsg('');
    setErr('');
    try {
      await adm('settings.save', Object.fromEntries(FIELDS.map(([k, , kind]) => [k, kind === 'n' ? Number(v[k]) : kind === 'b' ? v[k] : String(v[k]).trim()])));
      setMsg('Settings saved.');
    } catch (x) { setErr(x.message); }
    setBusy(false);
  }

  async function setUserRole(em, ro) {
    setMsg('');
    setErr('');
    try { await adm('users.setRole', { email: em, role: ro }); setMsg('Role updated.'); setEmail(''); team.reload(); } catch (x) { setErr(x.message); }
  }

  return (
    <div className='acct-stack'>
      <Msg ok={msg} err={err} />
      <Load r={r}>
        {v && (
          <form className='acct-card acct-wide' onSubmit={save} noValidate>
            <p className='micro'>shop settings</p>
            <div className='adm-form'>
              {FIELDS.map(([k, label, kind]) => (
                kind === 'b'
                  ? <label key={k} className='auth-check adm-wide'><input type='checkbox' checked={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.checked })} /> {label}</label>
                  : kind === 'a'
                    ? <label key={k} className='auth-f adm-wide'>{label}<textarea rows={3} value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} maxLength={300} /></label>
                    : <label key={k} className='auth-f'>{label}<input type={kind === 'n' ? 'number' : 'text'} min={kind === 'n' ? '0' : undefined} step={kind === 'n' ? 'any' : undefined} value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} /></label>
              ))}
            </div>
            <button className='btn pink' disabled={busy}>save settings</button>
          </form>
        )}
      </Load>

      <div className='acct-card acct-wide'>
        <p className='micro'>team and roles</p>
        <Load r={team}>
          {team.data && (
            <ul className='adm-list'>
              {team.data.rows.map((u) => (
                <li key={u.id}><span>{u.full_name || u.email}<br /><small>{u.email}</small></span><b>{u.role}</b>
                  <span className='acct-actions'>
                    {u.role !== 'admin' && <button type='button' className='btn small' onClick={() => setUserRole(u.email, 'admin')}>make admin</button>}
                    {u.role !== 'staff' && <button type='button' className='btn small' onClick={() => setUserRole(u.email, 'staff')}>make staff</button>}
                    <button type='button' className='btn small' onClick={() => setUserRole(u.email, 'customer')}>remove access</button>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Load>
        <div className='adm-form'>
          <label className='auth-f'>add by email (they must have signed up)<input type='email' value={email} onChange={(e) => setEmail(e.target.value)} maxLength={254} /></label>
          <label className='auth-f'>role<select value={role} onChange={(e) => setRole(e.target.value)}><option value='staff'>staff</option><option value='admin'>admin</option></select></label>
        </div>
        <button type='button' className='btn small pink' disabled={!email.trim()} onClick={() => setUserRole(email.trim(), role)}>give access</button>
      </div>
    </div>
  );
}
