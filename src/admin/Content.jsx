import { useEffect, useState } from 'react';
import { adm, useAdm } from './api.js';
import { Msg, Load } from './ui.jsx';

// [key, label, kind: t text, b yes/no]
const FIELDS = [
  ['announcement', 'Announcement pill text (bottom of the screen)', 't'],
  ['announcement_on', 'Show the announcement pill', 'b'],
  ['hero_tagline', 'Home page tagline (leave empty to keep the original)', 't'],
  ['shipping_note', 'Extra note in the cart, under shipping', 't'],
  ['footer_note', 'Footer note', 't'],
];

export default function Content() {
  const r = useAdm('content.get', {});
  const [v, setV] = useState(null);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (r.data && !v) setV(Object.fromEntries(FIELDS.map(([k, , kind]) => [k, kind === 'b' ? r.data.values[k] === '1' : r.data.values[k] || ''])));
  }, [r.data]);

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    setMsg('');
    setErr('');
    try {
      await adm('content.save', { items: FIELDS.map(([k, , kind]) => ({ key: k, value: kind === 'b' ? (v[k] ? '1' : '0') : String(v[k]).trim() })) });
      setMsg('Saved. Visitors see it the next time they load the site.');
    } catch (x) { setErr(x.message); }
    setBusy(false);
  }

  return (
    <div className='acct-stack'>
      <Load r={r}>
        {v && (
          <form className='acct-card acct-wide' onSubmit={save} noValidate>
            <p className='micro'>shop text (up to 300 characters each)</p>
            <div className='acct-stack'>
              {FIELDS.map(([k, label, kind]) => (
                kind === 'b'
                  ? <label key={k} className='auth-check'><input type='checkbox' checked={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.checked })} /> {label}</label>
                  : <label key={k} className='auth-f'>{label}<input value={v[k]} maxLength={300} onChange={(e) => setV({ ...v, [k]: e.target.value })} /></label>
              ))}
            </div>
            {v.announcement_on && v.announcement && <p className='adm-annc' aria-label='Preview'>{v.announcement}</p>}
            <Msg ok={msg} err={err} />
            <button className='btn pink' disabled={busy}>save</button>
            <p className='auth-sub'>Anyone can read this text, so do not put anything private here. Plain text only.</p>
          </form>
        )}
      </Load>
    </div>
  );
}
