import { useState } from 'react';
import { adm, useAdm } from './api.js';
import { Msg, Load, Tone, rupee, toIso, fromIso } from './ui.jsx';
import { fmtDate } from '../account/format.js';

const BLANK = { code: '', type: 'percent', value: '', minSubtotalInr: '0', maxDiscountInr: '', startsAt: '', endsAt: '', usageLimit: '', perUserLimit: '', isActive: true };

export default function Coupons() {
  const r = useAdm('coupons.list', {});
  const [form, setForm] = useState(null);
  const [del, setDel] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const edit = (c) => setForm({
    id: c.id, code: c.code, type: c.type, value: String(c.type === 'percent' ? c.value : c.value / 100), minSubtotalInr: String(c.min_subtotal_paise / 100),
    maxDiscountInr: c.max_discount_paise ? String(c.max_discount_paise / 100) : '', startsAt: fromIso(c.starts_at), endsAt: fromIso(c.ends_at),
    usageLimit: c.usage_limit ? String(c.usage_limit) : '', perUserLimit: c.per_user_limit ? String(c.per_user_limit) : '', isActive: c.is_active,
  });

  async function save(e) {
    e.preventDefault();
    setErr('');
    setMsg('');
    setBusy(true);
    try {
      await adm('coupons.save', {
        id: form.id, code: form.code.trim(), type: form.type, value: Number(form.value), minSubtotalInr: Number(form.minSubtotalInr || 0),
        maxDiscountInr: form.maxDiscountInr ? Number(form.maxDiscountInr) : null, startsAt: toIso(form.startsAt), endsAt: toIso(form.endsAt),
        usageLimit: form.usageLimit ? Number(form.usageLimit) : null, perUserLimit: form.perUserLimit ? Number(form.perUserLimit) : null, isActive: form.isActive,
      });
      setMsg('Coupon saved.');
      setForm(null);
      r.reload();
    } catch (x) { setErr(x.message); }
    setBusy(false);
  }

  async function remove(id) {
    setErr('');
    try { await adm('coupons.delete', { id }); setMsg('Coupon deleted.'); setDel(''); r.reload(); } catch (x) { setErr(x.message); setDel(''); }
  }

  const set = (k, v) => setForm((c) => ({ ...c, [k]: v }));
  return (
    <div className='acct-stack'>
      <Msg ok={msg} err={err} />
      {!form && <div className='acct-actions'><button type='button' className='btn pink' onClick={() => { setMsg(''); setErr(''); setForm({ ...BLANK }); }}>new coupon</button></div>}
      {form && (
        <form className='acct-card acct-wide' onSubmit={save} noValidate>
          <p><b>{form.id ? 'edit coupon' : 'new coupon'}</b></p>
          <div className='adm-form'>
            <label className='auth-f'>code<input value={form.code} onChange={(e) => set('code', e.target.value.toUpperCase())} maxLength={30} /></label>
            <label className='auth-f'>type<select value={form.type} onChange={(e) => set('type', e.target.value)}><option value='percent'>percent off</option><option value='flat'>flat amount off</option></select></label>
            <label className='auth-f'>{form.type === 'percent' ? 'percent (1 to 100)' : 'amount off (₹)'}<input type='number' min='1' value={form.value} onChange={(e) => set('value', e.target.value)} /></label>
            <label className='auth-f'>minimum cart (₹)<input type='number' min='0' value={form.minSubtotalInr} onChange={(e) => set('minSubtotalInr', e.target.value)} /></label>
            {form.type === 'percent' && <label className='auth-f'>maximum discount (₹, optional)<input type='number' min='0' value={form.maxDiscountInr} onChange={(e) => set('maxDiscountInr', e.target.value)} /></label>}
            <label className='auth-f'>starts (India time)<input type='datetime-local' value={form.startsAt} onChange={(e) => set('startsAt', e.target.value)} /></label>
            <label className='auth-f'>ends (India time)<input type='datetime-local' value={form.endsAt} onChange={(e) => set('endsAt', e.target.value)} /></label>
            <label className='auth-f'>total uses allowed (optional)<input type='number' min='1' value={form.usageLimit} onChange={(e) => set('usageLimit', e.target.value)} /></label>
            <label className='auth-f'>uses per customer (optional)<input type='number' min='1' value={form.perUserLimit} onChange={(e) => set('perUserLimit', e.target.value)} /></label>
          </div>
          <label className='auth-check'><input type='checkbox' checked={form.isActive} onChange={(e) => set('isActive', e.target.checked)} /> active</label>
          <div className='acct-actions'><button className='btn pink' disabled={busy}>save coupon</button><button type='button' className='btn' onClick={() => { setForm(null); setErr(''); }}>cancel</button></div>
        </form>
      )}
      <Load r={r}>
        {r.data && (
          <>
            {r.data.rows.length === 0 && <div className='acct-card'><p>Nothing here yet, excuze moi.</p></div>}
            {r.data.rows.length > 0 && (
              <div className='adm-scroll'>
                <table className='adm-table'>
                  <thead><tr><th>code</th><th>offer</th><th>rules</th><th>used</th><th>status</th><th>actions</th></tr></thead>
                  <tbody>
                    {r.data.rows.map((c) => (
                      <tr key={c.id}>
                        <td><b>{c.code}</b></td>
                        <td>{c.type === 'percent' ? c.value + '% off' : rupee(c.value) + ' off'}{c.max_discount_paise ? ' (max ' + rupee(c.max_discount_paise) + ')' : ''}</td>
                        <td><small>min cart {rupee(c.min_subtotal_paise)}{c.per_user_limit ? ' · ' + c.per_user_limit + ' per customer' : ''}{c.starts_at ? ' · from ' + fmtDate(c.starts_at) : ''}{c.ends_at ? ' · until ' + fmtDate(c.ends_at) : ''}</small></td>
                        <td>{c.used_count}{c.usage_limit ? ' / ' + c.usage_limit : ''}</td>
                        <td><Tone tone={c.is_active ? '' : 'bad'}>{c.is_active ? 'active' : 'off'}</Tone></td>
                        <td>
                          {del === c.id ? <span className='acct-actions'>Delete?<button type='button' className='btn small pink' onClick={() => remove(c.id)}>yes</button><button type='button' className='btn small' onClick={() => setDel('')}>no</button></span> : <span className='acct-actions'><button type='button' className='btn small' onClick={() => edit(c)}>edit</button><button type='button' className='btn small' onClick={() => setDel(c.id)}>delete</button></span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </Load>
    </div>
  );
}
