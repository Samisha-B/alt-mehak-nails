import { useState } from 'react';
import { TUTORIALS } from './data.js';
import CursorHero from './CursorHero.jsx';
import Collections from './Collections.jsx';
import ReelsCarousel from './ReelsCarousel.jsx';
import Scrapbook from './Scrapbook.jsx';
import HowToMeasure from './HowToMeasure.jsx';
import SizeFinder from './SizeFinder.jsx';
import Ribbon from './Ribbon.jsx';
import Sticker from './Stickers.jsx';
import { Deco, Notif } from './Y2K.jsx';

const ICONS = ['✎', '✦', '▣', '✂', '⌖', '♡'];

export default function Home() {
  const [open, setOpen] = useState(0);
  return (
    <>
      <CursorHero />

      <div className='yx-cross'>
        <Ribbon tone='pink' rot={-3} speed={32} size='lg' items={['WELCOME TO THE MEHAK UNIVERSE', 'WASSUP WASSUP']} />
        <Ribbon tone='ink' rot={2.5} dir={-1} speed={38} size='sm' items={['PRETTY NAILS, PRETTY PROBLEMS', 'YOUR NAILS BUT BETTER', 'MADE TO BE NOTICED']} />
      </div>

      <ReelsCarousel />

      <Ribbon tone='aqua' rot={-2} dir={-1} speed={26} size='md' items={['NAILS THAT MATCH YOUR ENERGY', 'PRESS ON. SHOW OFF.']} />

      <Collections />

      <Ribbon tone='chrome' rot={2.2} speed={34} size='md' items={['CUTE NAILS, ZERO COMMITMENT', 'EXCUZE MOI', 'PICK YOUR MOOD']} />

      <Scrapbook />

      <Ribbon tone='pink' rot={-2.5} dir={-1} speed={28} size='sm' items={['EXCUZE MOI', 'LOCK-IN GIRL', 'PRESS, HOLD, REPEAT']} />

      <section id='lockin' className='section ice'>
        <Sticker kind='butterfly' className='ls1' r={12} w={86} />
        <div className='split'>
          <div className='split-intro'>
            <p className='eyebrow reveal'>/ tutorials</p>
            <h2 className='h2 reveal'>lock-in <span className='hl'>girl</span></h2>
            <p className='lead reveal'>Here you can find our instructions on how to apply, care and remove our ALT NAILS press-on nails.</p>
            <Notif className='lk-n'>new tutorial unlocked</Notif>
          </div>
          <div className='desk reveal'>
            <div className='titlebar'><span>lock-in_girl.exe</span></div>
            <ul className='rows'>
              {TUTORIALS.map((t, i) => (
                <li key={t.title} className={open === i ? 'row on' : 'row'}>
                  <button className='row-btn' aria-expanded={open === i} aria-controls={'tut-' + i} onClick={() => setOpen(open === i ? null : i)}>
                    <span className='ico' aria-hidden='true'>{ICONS[i]}</span>
                    <span className='row-title'>How to — {t.title}</span>
                    <span className='tut-chip'>{t.steps.length} steps</span>
                    <span className='chev' aria-hidden='true'>{open === i ? '−' : '+'}</span>
                  </button>
                  <div id={'tut-' + i} className='panel' role='region'>
                    <div className='panel-in'>
                      <ol className='steps'>{t.steps.map((s) => <li key={s}>{s}</li>)}</ol>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
          <Deco kind='landline' className='lk-ph w-l' r='6deg' depth={14} />
          <Deco kind='star' className='lk-st w-s' r='-8deg' depth={10} />
        </div>
      </section>

      <HowToMeasure />

      <Ribbon tone='ink' rot={-2} speed={30} size='sm' items={['MEASURE', 'RECORD', 'REPEAT', 'MM ONLY, GIRL']} />

      <SizeFinder />
    </>
  );
}
