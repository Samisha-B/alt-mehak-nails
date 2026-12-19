import { useAdm } from './api.js';
import { Load, Tone } from './ui.jsx';

const TONE = { bad: 'bad', warn: 'warn', info: '' };

export default function Notifications() {
  const r = useAdm('notifications', {});
  return (
    <div className='acct-stack'>
      <div className='adm-bar'>
        <button type='button' className='btn small' onClick={r.reload}>refresh</button>
        {r.data && <span className='auth-sub'>{r.data.total} things need you</span>}
      </div>
      <Load r={r}>
        {r.data && r.data.items.length === 0 && <div className='acct-card'><p>All clear. Nothing needs you right now.</p></div>}
        {r.data && r.data.items.map((i) => (
          <div key={i.key} className='acct-card acct-wide'>
            <div className='acct-row'>
              <div><b>{i.title}</b><br /><small>{i.hint}</small></div>
              <Tone tone={TONE[i.severity]}>{i.count}</Tone>
            </div>
            <ul className='adm-list'>
              {i.rows.map((x, n) => <li key={n}><a href={x.href}>{x.label}</a><small>{x.sub}</small></li>)}
            </ul>
            {i.count > i.rows.length && <p className='auth-sub'>and {i.count - i.rows.length} more. <a href={i.link}>open the list</a></p>}
          </div>
        ))}
      </Load>
    </div>
  );
}
