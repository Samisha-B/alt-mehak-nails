import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../lib/auth.jsx';
import { supabase } from '../lib/supabase.js';
import { FINGER_LIST, colOf, emptyVals, valid, suggest, toRow, fromRow, getPref, setPref } from './sizeUtil.js';

export default function Sizes() {
  const { user } = useAuth();
  const [rows, setRows] = useState(null);
  const [form, setForm] = useState(null);
  const [del, setDel] = useState('');
  const [pref, setPrefState] = useState(getPref());
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await supabase.from('nail_sizes').select('*').order('created_at', { ascending: false });
    if (error) setErr('Could not load your saved sizes.');
    else setRows(data);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function save(e) {
    e.preventDefault();
    if (!valid(form.vals)) {
      setErr('Enter all five measurements in mm (between 5 and 25).');
      return;
    }
    setBusy(true);
    setErr('');
    const row = { ...toRow(form.vals), label: form.label.trim() || 'My sizes' };
    const { error } = form.id
      ? await supabase.from('nail_sizes').update(row).eq('id', form.id)
      : await supabase.from('nail_sizes').insert({ ...row, user_id: user.id });
    if (error) setErr('Could not save. Try again.');
    else {
      setMsg('Sizes saved.');
      setForm(null);
      await load();
    }
    setBusy(false);
  }

  async function remove(id) {
    setBusy(true);
    const { error } = await supabase.from('nail_sizes').delete().eq('id', id);
    if (error) setErr('Could not delete this set.');
    else setMsg('Deleted.');
    setDel('');
    await load();
    setBusy(false);
  }

  function usePref(size) {
    setPref(size);
    setPrefState(size);
    setMsg(size ? 'Done. Product pages will preselect ' + size + ' for you.' : 'Size preselect turned off.');
  }

  const preview = form && valid(form.vals) ? suggest(form.vals) : null;

  return (
    <div className='acct-stack'>
      <p className='auth-ok' role='status' aria-live='polite'>{msg}</p>
      <p className='auth-err' role='alert' aria-live='polite'>{err}</p>
      {pref && (
        <p className='auth-sub'>Your default size on product pages: <b>{pref}</b> <button type='button' className='linkbtn' onClick={() => usePref('')}>turn off</button></p>
      )}

      {!form && (
        <>
          {!rows && !err && <p className='auth-sub'>loading your sizes...</p>}
          {rows && rows.length === 0 && (
            <div className='acct-card'>
              <p>Nothing here yet, excuze moi. Measure your nails and save them here.</p>
              <a className='btn' href='#size'>use the size finder</a>
            </div>
          )}
          <ul className='acct-addr'>
            {(rows || []).map((r) => (
              <li key={r.id} className='acct-card acct-wide'>
                <p><b>{r.label}</b> {r.suggested_size && <span className='acct-chip done'>size {r.suggested_size}</span>}</p>
                <p className='acct-mm'>{FINGER_LIST.map((f) => <span key={f}>{f} {r[colOf(f)]} mm</span>)}</p>
                {del === r.id ? (
                  <div className='acct-actions'>
                    <span>Delete this set?</span>
                    <button type='button' className='btn pink small' disabled={busy} onClick={() => remove(r.id)}>yes, delete</button>
                    <button type='button' className='btn small' onClick={() => setDel('')}>keep it</button>
                  </div>
                ) : (
                  <div className='acct-actions'>
                    {r.suggested_size && <button type='button' className='btn small pink' onClick={() => usePref(r.suggested_size)}>use size {r.suggested_size}</button>}
                    <button type='button' className='btn small' onClick={() => { setMsg(''); setErr(''); setForm({ id: r.id, label: r.label, vals: fromRow(r) }); }}>edit</button>
                    <button type='button' className='btn small' onClick={() => setDel(r.id)}>delete</button>
                  </div>
                )}
              </li>
            ))}
          </ul>
          <div className='acct-actions'>
            <button type='button' className='btn pink' onClick={() => { setMsg(''); setErr(''); setForm({ label: 'My sizes', vals: emptyVals() }); }}>add measurements</button>
          </div>
        </>
      )}

      {form && (
        <form className='acct-card acct-wide' onSubmit={save} noValidate>
          <p><b>{form.id ? 'edit measurements' : 'new measurements'}</b></p>
          <label className='auth-f'>name this set<input value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} maxLength={40} /></label>
          <div className='acct-form'>
            {FINGER_LIST.map((f) => (
              <label key={f} className='auth-f'>{f} (mm)
                <input type='number' step='0.5' inputMode='decimal' value={form.vals[f]} onChange={(e) => setForm({ ...form, vals: { ...form.vals, [f]: e.target.value } })} />
              </label>
            ))}
          </div>
          <p className='auth-sub' role='status'>{preview ? 'Suggested size: ' + preview : 'Enter all five to see your suggested size.'}</p>
          <div className='acct-actions'>
            <button className='btn pink' disabled={busy}>save</button>
            <button type='button' className='btn' onClick={() => { setForm(null); setErr(''); }}>cancel</button>
          </div>
        </form>
      )}
    </div>
  );
}
