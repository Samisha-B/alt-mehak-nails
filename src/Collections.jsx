import { COLLECTIONS, productsIn } from './catalog.js';
import { COLLECTION_COVERS } from './media.js';
import { Deco, Notif } from './Y2K.jsx';

const DECO = {
  'chrome-baby': { kind: 'digicam', pos: 'br', w: 'w-l', r: '-8deg' },
  'aqua-dreams': { kind: 'cd', pos: 'tr', w: 'w-m', r: '12deg' },
  'alt-after-dark': { kind: 'earphones', pos: 'tl', w: 'w-m', r: '-6deg' },
  'doll-theory': { kind: 'flip', pos: 'tr', w: 'w-m', r: '10deg' },
  'internet-girl': { kind: 'cursor', pos: 'br', w: 'w-s', r: '-4deg', notif: 'alt mehak is online' },
};

// Playful label shown inside each tile's text panel. Collection names and links are unchanged.
const KICK = {
  'chrome-baby': 'pretty problems, chrome edition',
  'aqua-dreams': 'main character in the deep end',
  'alt-after-dark': 'made to be noticed',
  'doll-theory': 'cute nails, zero commitment',
  'internet-girl': 'your nails but better',
  'off-duty': 'press on. show off.',
};

export default function Collections() {
  return (
    <section id='collections' className='section shop'>
      <p className='eyebrow reveal'>/ collection discovery</p>
      <h2 className='h2 reveal'>shop the <span className='hl'>collections</span></h2>
      <p className='lead reveal'>Six little worlds of press-ons. Pick your mood and dive in.</p>
      <div className='colls'>
        {COLLECTIONS.map((c, i) => {
          const n = productsIn(c.id).length;
          const cover = COLLECTION_COVERS[c.id];
          const d = DECO[c.id];
          return (
            <a key={c.id} href={'#/c/' + c.id} className={'coll yx-coll tone-' + c.tone + ' k' + (i + 1) + ' reveal'} style={{ '--d': (i % 3) * 90 + 'ms' }}>
              <div className='coll-art' aria-hidden='true'>
                {cover ? <img src={cover} alt='' loading='lazy' /> : <span className='glyph'>{c.glyph}</span>}
              </div>
              <div className='coll-info'>
                <span className='yx-kick'>{KICK[c.id] || c.blurb}</span>
                <span className='micro'>{String(i + 1).padStart(2, '0')} / {n ? n + (n === 1 ? ' set' : ' sets') : 'dropping soon'}</span>
                <h3>{c.name}</h3>
                <p>{c.blurb}</p>
                <span className='coll-cta'>Explore collection →</span>
              </div>
              {d && <Deco kind={d.kind} className={d.pos + ' ' + d.w} r={d.r} depth={14} />}
              {d && d.notif && <Notif className='coll-n'>{d.notif}</Notif>}
            </a>
          );
        })}
      </div>
      <a className='btn shop-cta' href='#/shop'>Shop all sets</a>
    </section>
  );
}
