function Bubbles() {
  return (
    <>
      <circle cx="60" cy="55" r="20" fill="#fff" fillOpacity=".35" stroke="#fff" />
      <circle cx="345" cy="190" r="12" fill="#fff" fillOpacity="0.35" stroke="#fff" />
      <circle cx="338" cy="60" r="7" fill="#fff" fillOpacity="0.35" stroke="#fff" />
    </>
  );
}

function TapeArt() {
  return (
    <svg viewBox="0 0 400 250" role="img" aria-label="A flexible measuring tape wrapped across the widest part of a nail, following its curve">
      <rect width="400" height="250" fill="#A4E9EF" />
      <Bubbles />
      <path d="M150 215 V105 Q150 55 200 55 Q250 55 250 105 V215 Z" fill="#F7F5EC" stroke="#252C38" strokeWidth="2" />
      <path d="M150 190 Q200 172 250 190" fill="none" stroke="#C8DCE1" strokeWidth="3" />
      <path d="M136 120 Q200 155 264 120" fill="none" stroke="#F5B8D7" strokeWidth="12" strokeLinecap="round" />
      <path d="M136 120 Q200 155 264 120" fill="none" stroke="#252C38" strokeWidth="1.5" strokeDasharray="2 6" />
      <g stroke="#252C38" strokeWidth="2" fill="none" strokeLinecap="round">
        <path d="M150 232 H250" />
        <path d="M158 226 L150 232 L158 238" />
        <path d="M242 226 L250 232 L242 238" />
      </g>
    </svg>
  );
}

function StickyArt() {
  const ticks = Array.from({ length: 21 }, (_, i) => i);
  return (
    <svg viewBox="0 0 400 250" role="img" aria-label="Sticky tape across a nail with two pen marks at its edges, measured against a ruler">
      <rect width="400" height="250" fill="#A4E9EF" />
      <Bubbles />
      <path d="M150 150 V95 Q150 45 200 45 Q250 45 250 95 V150 Z" fill="#F7F5EC" stroke="#252C38" strokeWidth="2" />
      <rect x="132" y="82" width="136" height="34" rx="4" fill="#fff" fillOpacity="0.65" stroke="#73A8CE" strokeWidth="1.5" />
      <g stroke="#252C38" strokeWidth="3" strokeLinecap="round">
        <path d="M150 76 V122" />
        <path d="M250 76 V122" />
      </g>
      <g stroke="#252C38" strokeWidth="1.2" strokeDasharray="3 4">
        <path d="M150 124 V190" />
        <path d="M250 124 V190" />
      </g>
      <rect x="100" y="190" width="200" height="34" rx="4" fill="#C8DCE1" stroke="#252C38" strokeWidth="1.5" />
      <g stroke="#252C38" strokeWidth="1.2">
        {ticks.map((i) => (
          <path key={i} d={`M${100 + i * 10} 190 V${i % 5 === 0 ? 206 : 199}`} />
        ))}
      </g>
      <g stroke="#252C38" strokeWidth="2" fill="none" strokeLinecap="round">
        <path d="M150 165 H250" />
        <path d="M158 159 L150 165 L158 171" />
        <path d="M242 159 L250 165 L242 171" />
      </g>
    </svg>
  );
}

const METHODS = [
  {
    title: 'Method 1: Flexible measuring tape',
    art: <TapeArt />,
    steps: [
      'At the widest part of your nail bed, place the flexible measuring tape from one edge to the other, following the natural curve of your nail.',
      'Record your measurement and repeat for each nail.',
    ],
  },
  {
    title: 'Method 2: Sticky tape',
    art: <StickyArt />,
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
    <section id="measure" className="section pearl">
      <p className="eyebrow reveal">/ get the fit right</p>
      <h2 className="h2 reveal">how to measure your nails</h2>
      <p className="lead reveal">Measure the widest part of your natural nail bed and follow its curve. Pick whichever method is easier for you.</p>
      <ul className="cue" aria-label="Process">
        <li>measure</li><li aria-hidden="true">→</li><li>record</li><li aria-hidden="true">→</li><li>repeat</li>
      </ul>
      <div className="methods">
        {METHODS.map((m, i) => (
          <article key={m.title} className="mcard reveal" style={{ '--d': `${i * 100}ms` }}>
            <div className="mfig">{m.art}</div>
            <div className="mbody">
              <h3>{m.title}</h3>
              <ol className="mlist">
                {m.steps.map((s, n) => (
                  <li key={s}><span className="num">{n + 1}</span><span>{s}</span></li>
                ))}
              </ol>
            </div>
          </article>
        ))}
      </div>
      <a className="btn" href="#size">Find my size</a>
    </section>
  );
}
