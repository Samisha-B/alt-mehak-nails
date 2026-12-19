import { useState } from 'react';
import { adm } from './api.js';
import { Msg } from './ui.jsx';

const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
const daysAgo = (n) => new Date(Date.now() - n * 86400000).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

// [type, title, what it contains, needs dates]
const LIST = [
  ['orders', 'Orders', 'Every order placed in the dates: customer, address, amounts, coupon, tracking.', true],
  ['gst_register', 'GST register', 'One row per paid order: taxable value and CGST/SGST or IGST, decided by the business state in Settings.', true],
  ['gst_summary', 'GST summary by state and rate', 'Taxable value and tax grouped by state and GST rate. Worked out per item before order discounts, so use the register for your filing totals.', true],
  ['inventory', 'Inventory', 'Stock, held, available and stock value for every size today.', false],
  ['customers', 'Customers', 'Every account with paid orders and lifetime value.', false],
];

export default function Reports() {
  const [from, setFrom] = useState(daysAgo(29));
  const [to, setTo] = useState(today());
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  async function get(type, dated) {
    setBusy(type);
    setMsg('');
    setErr('');
    try {
      const r = await adm('report', { type, from: dated ? from : undefined, to: dated ? to : undefined });
      const url = URL.createObjectURL(new Blob(['\ufeff', r.csv], { type: 'text/csv' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = r.filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      setMsg(r.count + ' rows downloaded.');
    } catch (e) { setErr(e.message); }
    setBusy('');
  }

  return (
    <div className='acct-stack'>
      <div className='acct-card acct-wide'>
        <p className='micro'>dates (India time, up to one year)</p>
        <div className='adm-form'>
          <label className='auth-f'>from<input type='date' value={from} max={to} onChange={(e) => setFrom(e.target.value)} /></label>
          <label className='auth-f'>to<input type='date' value={to} min={from} onChange={(e) => setTo(e.target.value)} /></label>
        </div>
      </div>
      <Msg ok={msg} err={err} />
      {LIST.map(([type, title, text, dated]) => (
        <div key={type} className='acct-card acct-wide'>
          <div className='acct-row'>
            <div><b>{title}</b><br /><small>{text}</small></div>
            <button type='button' className='btn small pink' disabled={Boolean(busy) || (dated && (!from || !to))} onClick={() => get(type, dated)}>{busy === type ? 'preparing...' : 'download csv'}</button>
          </div>
          {!dated && <p className='auth-sub'>Not limited by dates.</p>}
        </div>
      ))}
      <p className='auth-sub'>These files hold customer details. Keep them private. Each download is written to the audit log.</p>
    </div>
  );
}
