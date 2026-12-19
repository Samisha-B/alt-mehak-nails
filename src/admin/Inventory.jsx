import { useState } from 'react';
import { adm, useAdm } from './api.js';
import { Pager, Msg, Load, human, fmtTime, useDebounced } from './ui.jsx';

export default function Inventory() {
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [qs, setQs] = useState('');
  const [draft, setDraft] = useState({});
  const [reason, setReason] = useState('manual');
  const [note, setNote] = useState('');
  const [open, setOpen] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const q = useDebounced(qs);
  const r = useAdm('inventory.list', { filter, page, q: q || undefined });
  const hist = useAdm('inventory.history', { variantId: open }, !open);

  async function save(v) {
    const target = Number(draft[v.id]);
    if (!Number.isInteger(target) || target < 0) return setErr('Enter a whole number, zero or more.');
    setErr('');
    setMsg('');
    try {
      await adm('inventory.adjust', { variantId: v.id, delta: target - v.stock, reason, note });
      setMsg(v.product + ' (' + v.size + ') is now ' + target + '.');
      setDraft((d) => { const c = { ...d }; delete c[v.id]; return c; });
      r.reload();
      if (open === v.id) hist.reload();
    } catch (e) { setErr(e.message); }
  }

  return (
    <div className='acct-stack'>
      <div className='adm-bar'>
        {['all', 'low', 'out'].map((t) => <button key={t} type='button' className={'btn small' + (filter === t ? ' pink' : '')} aria-pressed={filter === t} onClick={() => { setFilter(t); setPage(1); }}>{t === 'out' ? 'out of stock' : t === 'low' ? 'low stock' : 'all'}</button>)}
        <input className='adm-mini' value={qs} onChange={(e) => { setQs(e.target.value); setPage(1); }} placeholder='search set or SKU' aria-label='Search inventory' maxLength={60} />
      </div>
      <div className='adm-bar'>
        <label className='auth-f adm-inline'>reason<select value={reason} onChange={(e) => setReason(e.target.value)}><option value='manual'>manual correction</option><option value='restock'>restock</option></select></label>
        <label className='auth-f adm-inline'>note<input className='adm-mini' value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder='optional' /></label>
      </div>
      <Msg ok={msg} err={err} />
      <Load r={r}>
        {r.data && (
          <>
            {r.data.rows.length === 0 && <div className='acct-card'><p>Nothing here yet, excuze moi.</p></div>}
            {r.data.rows.length > 0 && (
              <div className='adm-scroll'>
                <table className='adm-table'>
                  <thead><tr><th>set</th><th>size</th><th>SKU</th><th>in stock</th><th>held</th><th>available</th><th>set stock to</th><th>history</th></tr></thead>
                  <tbody>
                    {r.data.rows.map((v) => (
                      <>
                        <tr key={v.id}>
                          <td>{v.product}</td><td>{v.size}</td><td>{v.sku}</td><td>{v.stock}</td><td>{v.reserved}</td>
                          <td className={v.available <= 0 ? 'adm-red' : v.available <= v.threshold ? 'adm-amber' : ''}><b>{v.available}</b></td>
                          <td>
                            <input className='adm-mini adm-num' type='number' min='0' value={draft[v.id] == null ? v.stock : draft[v.id]} onChange={(e) => setDraft({ ...draft, [v.id]: e.target.value })} aria-label={'New stock for ' + v.product + ' ' + v.size} />
                            {draft[v.id] != null && Number(draft[v.id]) !== v.stock && <button type='button' className='btn small pink' onClick={() => save(v)}>save</button>}
                          </td>
                          <td><button type='button' className='btn small' aria-expanded={open === v.id} onClick={() => setOpen(open === v.id ? '' : v.id)}>{open === v.id ? 'hide' : 'show'}</button></td>
                        </tr>
                        {open === v.id && (
                          <tr key={v.id + 'h'}>
                            <td colSpan={8}>
                              {!hist.data && <span className='auth-sub'>loading...</span>}
                              {hist.data && hist.data.rows.length === 0 && <span className='auth-sub'>No movements yet.</span>}
                              {hist.data && hist.data.rows.map((m) => <p key={m.id} className='adm-hist'><b>{m.delta > 0 ? '+' : ''}{m.delta}</b> {human(m.reason)} <small>{fmtTime(m.created_at)}{m.note ? ' · ' + m.note : ''}</small></p>)}
                            </td>
                          </tr>
                        )}
                      </>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <Pager page={page} total={r.data.total} size={r.data.pageSize} onPage={setPage} />
          </>
        )}
      </Load>
    </div>
  );
}
