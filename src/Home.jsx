import { useState } from 'react';
import { TUTORIALS } from './data.js';
import Hero from './Hero.jsx';
import ScrollFilm from './ScrollFilm.jsx';
import Collections from './Collections.jsx';
import Universe from './Universe.jsx';
import HowToMeasure from './HowToMeasure.jsx';
import SizeFinder from './SizeFinder.jsx';
import { Deco, Notif, Tape } from './Y2K.jsx';

const MARQUEE = 'wassup wassup wassup ✦ excuze moi ✦ lock-in girl ✦ heLLooOOOoooooo ✦ ';
const ICONS = ['✎', '✦', '▣', '✂', '⌖', '♡'];

export default function Home() {
  const [open, setOpen] = useState(0);
  return (
    <>
      <Hero />
      <div className="marquee" aria-hidden="true">
        <div className="track">
          <span>{MARQUEE.repeat(4)}</span>
          <span>{MARQUEE.repeat(4)}</span>
        </div>
      </div>
      <ScrollFilm />
      <Collections />
      <Tape>pick your mood ✦ chrome baby ✦ aqua dreams ✦ doll theory</Tape>
      <Universe />
      <Tape tone="pink" flip>excuze moi ✦ lock-in girl ✦ press, hold, repeat</Tape>

      <section id="lockin" className="section ice">
        <div className="split">
          <div className="split-intro">
            <p className="eyebrow reveal">/ tutorials</p>
            <h2 className="h2 reveal">lock-in <span className="hl">girl</span></h2>
            <p className="lead reveal">Here you can find our instructions on how to apply, care and remove our ALT NAILS press-on nails.</p>
            <Notif className="lk-n">new tutorial unlocked</Notif>
          </div>
          <div className="desk reveal">
            <div className="titlebar"><span>lock-in_girl.exe</span></div>
            <ul className="rows">
              {TUTORIALS.map((t, i) => (
                <li key={t.title} className={open === i ? 'row on' : 'row'}>
                  <button
                    className="row-btn"
                    aria-expanded={open === i}
                    aria-controls={`tut-${i}`}
                    onClick={() => setOpen(open === i ? null : i)}
                  >
                    <span className="ico" aria-hidden="true">{ICONS[i]}</span>
                    <span className="row-title">How to — {t.title}</span>
                    <span className="tut-chip">{t.steps.length} steps</span>
                    <span className="chev" aria-hidden="true">{open === i ? '−' : '+'}</span>
                  </button>
                  <div id={`tut-${i}`} className="panel" role="region">
                    <div className="panel-in">
                      <ol className="steps">
                        {t.steps.map((s) => <li key={s}>{s}</li>)}
                      </ol>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
          <Deco kind="landline" className="lk-ph w-l" r="6deg" depth={14} />
          <Deco kind="star" className="lk-st w-s" r="-8deg" depth={10} />
        </div>
      </section>

      <HowToMeasure />
      <Tape flip>measure → record → repeat ✦ mm only, girl</Tape>
      <SizeFinder />
    </>
  );
}
