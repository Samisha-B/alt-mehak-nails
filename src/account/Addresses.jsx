import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../lib/auth.jsx';
import { supabase } from '../lib/supabase.js';
import { STATES } from './states.js';

const EMPTY = { label: 'Home', full_name: '', phone: '', line1: '', line2: '', landmark: '', city: '', state: '', pincode: '', is_default: false };

function check(a) {
  if (a.full_name.trim().length < 2) return 'Enter the recipient name.';
  if (!/^[6-9][0-9]{9}$/.test(a.phone.trim())) return 'Enter a 10-digit mobile number.';
  if (a.line1.trim().length < 3) return 'Enter the address.';
  if (a.city.trim().length < 2) return 'Enter the city.';
  if (!a.state) return 'Choose the state.';
  if (!/^[1-9][0-9]{5}$/.test(a.pincode.trim())) return 'Enter a 6-digit pincode.';
  return '';
}

export default function Addresses() {
  const { user } = useAuth();
  const [rows, setRows] = useState(null);
  const [form, setForm] = useState(null);
  const [del, setDel] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await supabase.from('addresses').select('*').order('is_default', { ascending: false }).order('created_at', { ascending: false });
    if (error) setErr('Could not load your addresses.');
    else setRows(data);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function save(e) {
    e.preventDefault();
    const bad = check(form);
    if (bad) {
      setErr(bad);
      return;
    }
    setBusy(true);
    setErr('');
    const makeDefault = form.is_default || !rows || rows.length === 0;
    const row = {
      label: form.label.trim() || 'Address',
      full_name: form.full_name.trim(),
      phone: form.phone.trim(),
      line1: form.line1.trim(),
      line2: form.line2.trim() || null,
      landmark: form.landmark.trim() || null,
      city: form.city.trim(),
      state: form.state,
      pincode: form.pincode.trim(),
      is_default: makeDefault,
      updated_at: new Date().toISOString(),
    };
    if (makeDefault) await supabase.from('addresses').update({ is_default: false }).eq('user_id', user.id);
    const { error } = form.id
      ? await supabase.from('addresses').update(row).eq('id', form.id)
      : await supabase.from('addresses').insert({ ...row, user_id: user.id });
    if (error) setErr('Could not save this address. Try again.');
    else {
      setMsg('Address saved.');
      setForm(null);
      await load();
    }
    setBusy(false);
  }

  async function makeDefault(id) {
    setBusy(true);
    setErr('');
    await supabase.from('addresses').update({ is_default: false }).eq('user_id', user.id);
    const { error } = await supabase.from('addresses').update({ is_default: true }).eq('id', id);
    setMsg(error ? '' : 'Default address updated.');
    if (error) setErr('Could not update the default address.');
    await load();
    setBusy(false);
  }

  async function remove(id) {
    setBusy(true);
    setErr('');
    const { error } = await supabase.from('addresses').delete().eq('id', id);
    if (error) setErr('Could not delete this address.');
    else setMsg('Address deleted.');
    setDel('');
    await load();
    setBusy(false);
  }

  const bind = (k) => ({ value: form[k], onChange: (e) => setForm({ ...form, [k]: e.target.value }) });

  return (
    <div className='acct-stack'>
      <p className='auth-ok' role='status' aria-live='polite'>{msg}</p>
      <p className='auth-err' role='alert' aria-live='polite'>{err}</p>

      {!form && (
        <>
          {!rows && !err && <p className='auth-sub'>loading your addresses...</p>}
          {rows && rows.length === 0 && (
            <div className='acct-card'><p>Nothing here yet, excuze moi. Add an address to check out faster.</p></div>
          )}
          <ul className='acct-addr'>
            {(rows || []).map((a) => (
              <li key={a.id} className='acct-card acct-wide'>
                <p><b>{a.label || 'Address'}</b> {a.is_default && <span className='acct-chip done'>default</span>}</p>
                <p>{a.full_name}<br />{a.line1}{a.line2 ? ', ' + a.line2 : ''}{a.landmark ? ' (' + a.landmark + ')' : ''}<br />{a.city}, {a.state} {a.pincode}<br />{a.phone}</p>
                {del === a.id ? (
                  <div className='acct-actions'>
                    <span>Delete this address?</span>
                    <button type='button' className='btn pink small' disabled={busy} onClick={() => remove(a.id)}>yes, delete</button>
                    <button type='button' className='btn small' onClick={() => setDel('')}>keep it</button>
                  </div>
                ) : (
                  <div className='acct-actions'>
                    <button type='button' className='btn small' onClick={() => { setMsg(''); setErr(''); setForm({ ...EMPTY, ...a, line2: a.line2 || '', landmark: a.landmark || '' }); }}>edit</button>
                    {!a.is_default && <button type='button' className='btn small' disabled={busy} onClick={() => makeDefault(a.id)}>make default</button>}
                    <button type='button' className='btn small' onClick={() => setDel(a.id)}>delete</button>
                  </div>
                )}
              </li>
            ))}
          </ul>
          <div className='acct-actions'>
            <button type='button' className='btn pink' onClick={() => { setMsg(''); setErr(''); setForm({ ...EMPTY }); }}>add an address</button>
          </div>
        </>
      )}

      {form && (
        <form className='acct-card acct-wide' onSubmit={save} noValidate>
          <p><b>{form.id ? 'edit address' : 'new address'}</b></p>
          <div className='acct-form'>
            <label className='auth-f'>label (home, work...)<input {...bind('label')} maxLength={30} /></label>
            <label className='auth-f'>full name<input {...bind('full_name')} autoComplete='name' maxLength={80} /></label>
            <label className='auth-f'>mobile number<input {...bind('phone')} autoComplete='tel-national' inputMode='numeric' maxLength={10} /></label>
            <label className='auth-f acct-span'>address<input {...bind('line1')} autoComplete='address-line1' maxLength={120} /></label>
            <label className='auth-f acct-span'>apartment, area (optional)<input {...bind('line2')} autoComplete='address-line2' maxLength={120} /></label>
            <label className='auth-f'>landmark (optional)<input {...bind('landmark')} maxLength={80} /></label>
            <label className='auth-f'>city<input {...bind('city')} autoComplete='address-level2' maxLength={60} /></label>
            <label className='auth-f'>state
              <select {...bind('state')}>
                <option value=''>choose state</option>
                {STATES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </label>
            <label className='auth-f'>pincode<input {...bind('pincode')} autoComplete='postal-code' inputMode='numeric' maxLength={6} /></label>
          </div>
          <label className='auth-check'><input type='checkbox' checked={form.is_default} onChange={(e) => setForm({ ...form, is_default: e.target.checked })} /> make this my default address</label>
          <div className='acct-actions'>
            <button className='btn pink' disabled={busy}>save address</button>
            <button type='button' className='btn' onClick={() => { setForm(null); setErr(''); }}>cancel</button>
          </div>
        </form>
      )}
    </div>
  );
}
