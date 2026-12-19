import { useState } from 'react';
import { useAdm } from './api.js';
import { Load, rupee, human } from './ui.jsx';

const delta = (a, b) => {
  if (!b) return a ? 'new' : 'no change';
  const p = Math.round(((a - b) / b) * 100);
  return (p >= 0 ? '+' : '') + p + '% vs previous';
};

function Line({ rows }) {
  const w = 600;
  const h = 150;
  const pad = 8;
  const max = Math.max(1, ...rows.map((r) => r.revenue));
  const pts = rows.map((r, i) => (pad + (i * (w - 2 * pad)) / Math.max(1, rows.length - 1)).toFixed(1) + ',' + (h - pad - (r.revenue / max) * (h - 2 * pad)).toFixed(1)).join(' ');
  return (
    <svg viewBox={'0 0 ' + w + ' ' + h} className='adm-chart' role='img' aria-label={'Revenue per day. Best day ' + rupee(max)}>
      <polyline points={pts} fill='none' stroke='#ff2e93' strokeWidth='3' strokeLinejoin='round' strokeLinecap='round' />
    </svg>
  );
}

function View({ s }) {
  const statuses = Object.entries(s.byStatus);
  const top = Math.max(1, ...statuses.map(([, n]) => n));
  return (
    <>
      <div className='adm-kpis'>
        <div className='admin-stat'><b>{rupee(s.revenue)}</b><span>revenue</span><small>{delta(s.revenue, s.prevRevenue)}</small></div>
        <div className='admin-stat'><b>{s.orders}</b><span>paid orders</span><small>{delta(s.orders, s.prevOrders)}</small></div>
        <div className='admin-stat'><b>{rupee(s.aov)}</b><span>average order</span><small>{delta(s.aov, s.prevAov)}</small></div>
        <div className='admin-stat'><b>{s.newCustomers}</b><span>new customers</span><small>{delta(s.newCustomers, s.prevCustomers)}</small></div>
      </div>

      <div className='acct-card acct-wide'>
        <p className='micro'>revenue by day (paid orders, India time)</p>
        <Line rows={s.byDay} />
        <p className='auth-sub'>{s.byDay[0].d} to {s.byDay[s.byDay.length - 1].d}</p>
      </div>

      <div className='adm-cols'>
        <div className='acct-card acct-wide'>
          <p className='micro'>needs action</p>
          <p><a href='#/admin/orders'><b>{s.queue.toPack}</b> paid orders waiting to be packed</a></p>
          <p><a href='#/admin/returns'><b>{s.queue.returns}</b> return requests to review</a></p>
        </div>
        <div className='acct-card acct-wide'>
          <p className='micro'>orders by status</p>
          {statuses.length === 0 && <p className='auth-sub'>No orders in this period.</p>}
          <ul className='adm-bars'>
            {statuses.map(([k, n]) => (
              <li key={k}><span>{human(k)}</span><i style={{ width: Math.round((n / top) * 100) + '%' }} /><b>{n}</b></li>
            ))}
          </ul>
        </div>
      </div>

      <div className='adm-cols'>
        <div className='acct-card acct-wide'>
          <p className='micro'>top sets</p>
          {s.top.length === 0 && <p className='auth-sub'>No sales in this period.</p>}
          <ol className='adm-list'>
            {s.top.map((t) => <li key={t.name}><span>{t.name}</span><span>{t.units} sold</span><b>{rupee(t.revenue)}</b></li>)}
          </ol>
        </div>
        <div className='acct-card acct-wide'>
          <p className='micro'>low stock</p>
          {s.low.length === 0 && <p className='auth-sub'>Everything is well stocked.</p>}
          <ul className='adm-list'>
            {s.low.map((v) => <li key={v.id}><a href='#/admin/inventory'>{v.product} ({v.size})</a><span>{v.sku}</span><b className={v.available <= 0 ? 'adm-red' : ''}>{v.available} left</b></li>)}
          </ul>
        </div>
      </div>
    </>
  );
}

export default function Overview() {
  const [days, setDays] = useState(30);
  const r = useAdm('stats', { days });
  return (
    <div className='acct-stack'>
      <div className='adm-bar'>
        <span className='auth-sub'>period</span>
        {[7, 30, 90].map((n) => (
          <button key={n} type='button' className={'btn small' + (days === n ? ' pink' : '')} aria-pressed={days === n} onClick={() => setDays(n)}>{n} days</button>
        ))}
      </div>
      <Load r={r}>{r.data && <View s={r.data} />}</Load>
    </div>
  );
}
