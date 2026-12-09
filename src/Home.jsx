import { useState } from 'react';
import { TUTORIALS } from './data.js';
import { CAMPAIGN } from './media.js';
import Hero from './Hero.jsx';
import Collections from './Collections.jsx';
import Universe from './Universe.jsx';
import HowToMeasure from './HowToMeasure.jsx';
import SizeFinder from './SizeFinder.jsx';
import './home-flow.css';

const MARQUEE = 'WASSUP WASSUP / EXCUZE MOI / LOCK-IN GIRL / HELLOOOOO / ';

export default function Home() {
  const [open, setOpen] = useState(0);
  return (
    <>
      <div className="home-opening">
        <Hero />
        {CAMPAIGN.src && <section id="film" className="section campaign-edit" aria-labelledby="campaign-title">
          <div><p className="eyebrow">/ ALT NAILS® on film</p><h2 className="h2" id="campaign-title">The press-on edit</h2><a className="btn pink" href="#collections">Shop the press-ons</a></div>
          <video src={CAMPAIGN.src} poster={CAMPAIGN.poster || undefined} aria-label="ALT NAILS campaign film" controls muted playsInline preload="none" />
        </section>}
      </div>
      <div className="marquee" aria-hidden="true"><div className="track"><span>{MARQUEE.repeat(4)}</span><span>{MARQUEE.repeat(4)}</span></div></div>
      <Collections />
      <Universe />
      <section id="lockin" className="section ice">
        <div className="split">
          <div className="split-intro"><p className="eyebrow">/ tutorials</p><h2 className="h2">lock-in <span className="hl">girl</span></h2><p className="lead">Prep, apply, care for, and remove your ALT NAILS press-ons.</p></div>
          <div className="desk">
            <div className="titlebar"><span>lock-in_girl.exe</span></div>
            <ul className="rows">
              {TUTORIALS.map((t, i) => <li key={t.title} className={open === i ? 'row on' : 'row'}>
                <button id={`tut-button-${i}`} type="button" className="row-btn" aria-expanded={open === i} aria-controls={`tut-${i}`} onClick={() => setOpen(open === i ? null : i)}>
                  <span className="ico" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span><span className="row-title">{t.title}</span><span className="tut-chip">{t.steps.length} steps</span><span className="chev" aria-hidden="true">{open === i ? '−' : '+'}</span>
                </button>
                <div id={`tut-${i}`} className="panel" role="region" aria-labelledby={`tut-button-${i}`} hidden={open !== i}><div className="panel-in"><ol className="steps">{t.steps.map((s) => <li key={s}>{s}</li>)}</ol></div></div>
              </li>)}
            </ul>
          </div>
        </div>
      </section>
      <HowToMeasure />
      <section className="section length-guide" aria-labelledby="length-title">
        <svg viewBox="0 0 280 180" role="img" aria-label="A vertical arrow runs from the base of the nail to its tip"><rect width="280" height="180" rx="16" fill="#d9fcf6"/><path d="M106 143 Q94 135 94 118 V77 Q94 36 140 36 Q186 36 186 77 V118 Q186 135 174 143 Q140 153 106 143Z" fill="#fffaf0" stroke="#191a23" strokeWidth="2"/><path d="M140 40v104m-7-95 7-9 7 9m-14 86 7 9 7-9" fill="none" stroke="#ad316f" strokeWidth="3"/></svg>
        <div><p className="eyebrow">/ length guide</p><h2 className="h2" id="length-title">How to measure nail length</h2><ol className="steps"><li>Line up the zero mark of a millimetre ruler with the base of your natural nail, where it meets the cuticle.</li><li>Measure down the centre to the tip of your nail and record the length in millimetres.</li></ol><p>Use length as a reference when choosing a style. The size finder below uses nail width only.</p></div>
      </section>
      <div className="sizing-flow"><SizeFinder /><div className="section sizing-next"><a className="btn pink" href="#collections">Shop the press-ons</a></div></div>
    </>
  );
}
