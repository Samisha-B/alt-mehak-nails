import { useEffect, useState } from 'react';
import { adm, useAdm } from './api.js';
import { Load, Tone, Msg, human } from './ui.jsx';
import { fmtDate } from '../account/format.js';
import '../packing.css';

export default function Packing() {
  const r = useAdm('packing', {});
  const [sel, setSel] = useState([]);
  const [slips, setSlips] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const rows = r.data ? r.data.orders : [];
  const all = rows.length > 0 && sel.length === rows.length;

  async function make() {
    setBusy(true);
    setErr('');
    try {
      const d = await adm('packing', { ids: sel });
      setSlips(d.orders);
    } catch (e) { setErr(e.message); }
    setBusy(false);
  }

  useEffect(() => {
    if (!slips) return undefined;
    window.scrollTo(0, 0);
    return undefined;
  }, [slips]);

  if (slips) {
    return (
      <div className='acct-stack'>
        <div className='adm-bar pk-noprint'>
          <button type='button' className='btn pink' onClick={() => window.print()}>print {slips.length} slip{slips.length === 1 ? '' : 's'}</button>
          <button type='button' className='btn' onClick={() => setSlips(null)}>back to the list</button>
        </div>
        <div className='pk-sheet'>
          {slips.map((o) => (
            <section key={o.id} className='pk-slip'>
              <header>
                <b className='pk-brand'>ALT NAILS</b>
                <span className='pk-no'>{o.number}</span>
              </header>
              <p className='pk-meta'>placed {fmtDate(o.placed)}{o.method ? ' · ' + o.method : ''}</p>
              <div className='pk-to'>
                <small>ship to</small>
                <p><b>{o.name}</b><br />{o.line1}{o.line2 ? ', ' + o.line2 : ''}<br />{o.city}, {o.state} {o.pincode}<br />{o.phone}</p>
              </div>
              <table className='pk-table'>
                <thead><tr><th>packed</th><th>qty</th><th>set</th><th>size</th><th>sku</th></tr></thead>
                <tbody>
                  {o.items.map((i, n) => <tr key={n}><td className='pk-box'>☐</td><td>{i.qty}</td><td>{i.name}</td><td>{i.size}</td><td>{i.sku}</td></tr>)}
                </tbody>
              </table>
              <p className='pk-foot'>{o.units} item{o.units === 1 ? '' : 's'} · thank you for shopping with us!</p>
            </section>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className='acct-stack'>
      <p className='auth-sub'>Paid orders that are not shipped yet. Tick the ones you want, then make slips to print.</p>
      <div className='adm-bar'>
        <button type='button' className='btn small' onClick={() => setSel(all ? [] : rows.map((o) => o.id))}>{all ? 'untick all' : 'tick all'}</button>
        <button type='button' className='btn small pink' disabled={busy || sel.length === 0} onClick={make}>make slips ({sel.length})</button>
        <button type='button' className='btn small' onClick={() => { setSel([]); r.reload(); }}>refresh</button>
      </div>
      <Msg ok='' err={err} />
      <Load r={r}>
        {r.data && rows.length === 0 && <div className='acct-card'><p>Nothing to pack right now.</p></div>}
        {rows.length > 0 && (
          <div className='adm-scroll'>
            <table className='adm-table'>
              <thead><tr><th><span className='adm-hide'>select</span></th><th>order</th><th>placed</th><th>ship to</th><th>items</th><th>status</th></tr></thead>
              <tbody>
                {rows.map((o) => (
                  <tr key={o.id}>
                    <td><input type='checkbox' aria-label={'Select ' + o.number} checked={sel.includes(o.id)} onChange={(e) => setSel(e.target.checked ? [...sel, o.id] : sel.filter((x) => x !== o.id))} /></td>
                    <td><a href={'#/admin/orders/' + o.id}><b>{o.number}</b></a></td>
                    <td>{fmtDate(o.placed)}</td>
                    <td>{o.name}<br /><small>{o.city}, {o.state}</small></td>
                    <td>{o.units}</td>
                    <td><Tone>{human(o.status)}</Tone></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Load>
    </div>
  );
}
