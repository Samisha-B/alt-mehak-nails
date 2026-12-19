import { useState } from 'react';
import { FINGERS, SIZE_CHART } from './data.js';
import { recommend } from './sizing.js';
import SaveSizes from './account/SaveSizes.jsx';

const empty = () => Object.fromEntries(FINGERS.map((f) => [f, '']));

export default function SizeFinder() {
  const [vals, setVals] = useState({ left: empty(), right: empty() });
  const [errors, setErrors] = useState({});
  const [result, setResult] = useState(null);

  const set = (hand, finger, v) =>
    setVals((p) => ({ ...p, [hand]: { ...p[hand], [finger]: v } }));

  const submit = (e) => {
    e.preventDefault();
    const errs = {};
    for (const hand of ['left', 'right']) {
      for (const f of FINGERS) {
        const n = Number(vals[hand][f]);
        if (vals[hand][f] === '' || !isFinite(n) || n < 5 || n > 25) errs[hand + f] = 'Enter 5-25 mm';
      }
    }
    setErrors(errs);
    setResult(Object.keys(errs).length ? null : recommend(vals));
  };

  return (
    <section id="size" className="section">
      <p className="eyebrow reveal">/ find your size</p>
      <h2 className="h2 reveal">find your size</h2>
      <p className="lead">Enter your measurements in <b>millimetres (mm)</b>.</p>
      <div className="size-layout">
        <div className="size-main">
          <form onSubmit={submit} className="window" noValidate>
            <div className="titlebar">size_finder.exe</div>
            <div className="size-grid">
              <span />
              <strong>LEFT HAND</strong>
              <strong>RIGHT HAND</strong>
              {FINGERS.map((f) => (
                <FingerRow key={f} f={f} vals={vals} errors={errors} set={set} />
              ))}
            </div>
            <button className="btn" type="submit">FIND MY SIZE</button>
          </form>
          {result && (
            <div className="window result" role="status">
              <div className="titlebar">result.txt</div>
              <p className="big">Your size: {result.size}</p>
              <p>
                Left: {result.perHand.left.join(' · ')}<br />
                Right: {result.perHand.right.join(' · ')}
              </p>
              <p>
                This is the size that fits most of your nails. If you are in-between sizes or have flatter nail beds, consider sizing up.
                {result.spread > 1 && ' Your nails span more than one size, so check the chart.'}
              </p>
              {result.custom && <p><b>Your nails span a wide range.</b> Custom sizing is available for an additional fee, so contact us for help.</p>}
              <SaveSizes vals={vals} />
            </div>
          )}
        </div>
        <div className="size-side">
          <aside className="glass assist">
            <p className="micro">sizing assist</p>
            <ul>
              <li>Pick the size that fits most of your nails.</li>
              <li>Between two sizes, or flatter nail beds? Size up.</li>
              <li>Do not measure over acrylic or gel nails.</li>
              <li>Custom sizing is available for an additional fee.</li>
            </ul>
          </aside>
          <table className="chart">
            <thead>
              <tr><th>Size</th>{FINGERS.map((f) => <th key={f}>{f}</th>)}</tr>
            </thead>
            <tbody>
              {Object.entries(SIZE_CHART).map(([s, row]) => (
                <tr key={s}><td>{s}</td>{FINGERS.map((f) => <td key={f}>{row[f]}</td>)}</tr>
              ))}
            </tbody>
          </table>
          <p className="note">Measurements in mm. XXS and XL are available for selected styles only.</p>
        </div>
      </div>
    </section>
  );
}

function FingerRow({ f, vals, errors, set }) {
  return (
    <>
      <label className="cap">{f}</label>
      {['left', 'right'].map((hand) => (
        <div key={hand}>
          <div className="mm">
            <input
              type="number"
              step="0.5"
              inputMode="decimal"
              aria-label={`${hand} ${f} in mm`}
              value={vals[hand][f]}
              onChange={(e) => set(hand, f, e.target.value)}
            />
            <span>mm</span>
          </div>
          {errors[hand + f] && <small className="err">{errors[hand + f]}</small>}
        </div>
      ))}
    </>
  );
}
