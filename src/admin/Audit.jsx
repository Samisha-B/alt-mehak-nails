import { useState } from 'react';
import { useAdm } from './api.js';
import { Pager, Load, useDebounced } from './ui.jsx';
import { fmtDateTime } from '../account/format.js';

export default function Audit() {
  const [qs, setQs] = useState('');
  const [page, setPage] = useState(1);
  const q = useDebounced(qs);
  const r = useAdm('audit.list', { page, q: q || undefined });
  return (
    <div className='acct-stack'>
      <div className='adm-bar'><input className='adm-mini' value={qs} onChange={(e) => { setQs(e.target.value); setPage(1); }} placeholder='search action, type or id' aria-label='Search audit log' maxLength={60} /></div>
      <Load r={r}>
        {r.data && (
          <>
            {r.data.rows.length === 0 && <div className='acct-card'><p>Nothing here yet, excuze moi.</p></div>}
            {r.data.rows.length > 0 && (
              <div className='adm-scroll'>
                <table className='adm-table'>
                  <thead><tr><th>when</th><th>who</th><th>action</th><th>on</th><th>details</th></tr></thead>
                  <tbody>
                    {r.data.rows.map((a) => (
                      <tr key={a.id}>
                        <td>{fmtDateTime(a.created_at)}</td><td>{a.actor || 'system'}</td><td><b>{a.action}</b></td>
                        <td>{a.entity}<br /><small>{a.entity_id}</small></td>
                        <td>{a.diff ? <details><summary>before / after</summary><pre className='adm-pre'>{JSON.stringify(a.diff, null, 2)}</pre></details> : ''}</td>
                      </tr>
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
