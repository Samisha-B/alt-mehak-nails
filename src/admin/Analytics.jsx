import { useState } from 'react';
import { useAdm } from './api.js';
import { Load, Tone, rupee } from './ui.jsx';

function Line({ rows }) {
  const w = 600;
  const h = 150;
  const pad = 8;
  const max = Math.max(1, ...rows.map((r) => r.revenue));
  const pts = rows.map((r, i) => (pad + (i * (w - 2 * pad)) / Math.max(1, rows.length - 1)).toFixed(1) + ',' + (h - pad - (r.revenue / max) * (h - 2 * pad)).toFixed(1)).join(' ');
  return (
    <svg viewBox={'0 0 ' + w + ' ' + h} className='adm-chart' role='img' aria-label={'Revenue per day. Best day ' + rupee(max)}>
      <polyline points={pts} fill='none' stroke='#ff2e93' strokeWidth='2.5' strokeLinejoin='round' strokeLinecap='round' />
    </svg>
  );
}

function View({ a }) {
  const f = a.funnel;
  const top = Math.max(1, f.placed);
  const steps = [['placed', f.placed], ['paid', f.paid], ['shipped', f.shipped], ['delivered', f.delivered]];
  return (
    <>
      <div className='adm-kpis'>
        <div className='admin-stat'><b>{rupee(a.revenue)}</b><span>revenue</span></div>
        <div className='admin-stat'><b>{a.orders}</b><span>paid orders</span></div>
        <div className='admin-stat'><b>{rupee(a.aov)}</b><span>average order</span></div>
        <div className='admin-stat'><b>{a.customers.repeatRate}%</b><span>repeat customers</span><small>{a.customers.repeat} of {a.customers.total} bought 2 or more times</small></div>
      </div>

      <div className='acct-card acct-wide'>
        <p className='micro'>revenue by day</p>
        <Line rows={a.byDay} />
      </div>

      <div className='adm-cols'>
        <div className='acct-card acct-wide'>
          <p className='micro'>order funnel</p>
          <ul className='adm-bars'>
            {steps.map(([k, n]) => <li key={k}><span>{k}</span><i style={{ width: Math.round((n / top) * 100) + '%' }} /><b>{n}</b></li>)}
          </ul>
        </div>
        <div className='acct-card acct-wide'>
          <p className='micro'>by collection</p>
          {a.byCollection.length === 0 && <p className='auth-sub'>No sales in this period.</p>}
          <ul className='adm-list'>
            {a.byCollection.map((c) => <li key={c.name}><span>{c.name}</span><span>{c.units} sold</span><b>{rupee(c.revenue)}</b></li>)}
          </ul>
        </div>
      </div>

      <div className='acct-card acct-wide'>
        <p className='micro'>top sets and return rate</p>
        {a.topSets.length === 0 && <p className='auth-sub'>No sales in this period.</p>}
        {a.topSets.length > 0 && (
          <div className='adm-scroll'>
            <table className='adm-table'>
              <thead><tr><th>set</th><th>sold</th><th>revenue</th><th>orders</th><th>orders with a return</th></tr></thead>
              <tbody>
                {a.topSets.map((s) => (
                  <tr key={s.name}>
                    <td>{s.name}</td><td>{s.units}</td><td>{rupee(s.revenue)}</td><td>{s.orders}</td>
                    <td><Tone tone={s.returnRate >= a.highReturnRate ? 'bad' : ''}>{s.returnRate}%</Tone></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className='auth-sub'>Red means at or above your high-return alert ({a.highReturnRate}%) in Settings.</p>
      </div>

      <div className='acct-card acct-wide'>
        <p className='micro'>coupons</p>
        {a.coupons.length === 0 && <p className='auth-sub'>No coupons used in this period.</p>}
        {a.coupons.length > 0 && (
          <div className='adm-scroll'>
            <table className='adm-table'>
              <thead><tr><th>code</th><th>orders</th><th>discount given</th><th>revenue after discount</th></tr></thead>
              <tbody>{a.coupons.map((c) => <tr key={c.code}><td><b>{c.code}</b></td><td>{c.orders}</td><td>{rupee(c.discount)}</td><td>{rupee(c.revenue)}</td></tr>)}</tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}

export default function Analytics() {
  const [days, setDays] = useState(90);
  const r = useAdm('analytics', { days });
  return (
    <div className='acct-stack'>
      <div className='adm-bar'>
        <span className='auth-sub'>period</span>
        {[30, 90, 365].map((n) => <button key={n} type='button' className={'btn small' + (days === n ? ' pink' : '')} aria-pressed={days === n} onClick={() => setDays(n)}>{n === 365 ? '1 year' : n + ' days'}</button>)}
      </div>
      <Load r={r}>{r.data && <View a={r.data} />}</Load>
    </div>
  );
}
