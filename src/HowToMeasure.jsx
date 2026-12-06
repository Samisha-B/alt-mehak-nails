const METHODS = [
  {
    title: 'Method 1: Flexible measuring tape',
    steps: [
      'At the widest part of your nail bed, place the tape from one edge to the other, following the natural curve of your nail.',
      'Record your measurement and repeat for each nail.',
    ],
  },
  {
    title: 'Method 2: Sticky tape',
    steps: [
      'Paste sticky tape over the widest part of your nail bed, following its natural curve.',
      'Use a pen to mark both edges of the tape at the widest point of your nail bed.',
      'Remove the tape and use a ruler to measure the marked distance.',
      'Record your measurement and repeat for each nail, or use the size finder below.',
    ],
  },
];

export default function HowToMeasure() {
  return (
    <section id="measure" className="section">
      <h2 className="h2">HOW TO MEASURE YOUR NAILS</h2>
      <p className="lead">Measure the widest part of the natural nail bed and follow its curve. measure → record → repeat.</p>
      <div className="methods">
        {METHODS.map((m) => (
          <div key={m.title} className="window">
            <div className="titlebar">{m.title}</div>
            <div className="illus">illustration goes here</div>
            <ol className="mlist">
              {m.steps.map((s, i) => (
                <li key={s}><span className="num">{i + 1}</span>{s}</li>
              ))}
            </ol>
          </div>
        ))}
      </div>
      <a className="btn" href="#size">FIND MY SIZE →</a>
    </section>
  );
}
