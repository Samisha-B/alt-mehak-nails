import { COLLECTION_COVERS } from './media.js';
import { useCatalog } from './lib/catalog.jsx';
import './collgrid.css';

// Short label shown at the top of each card's text panel. Collection names, blurbs and links are unchanged.
const KICK = {
  'chrome-baby': 'pretty problems, chrome edition',
  'aqua-dreams': 'main character in the deep end',
  'alt-after-dark': 'made to be noticed',
  'doll-theory': 'cute nails, zero commitment',
  'internet-girl': 'your nails but better',
  'off-duty': 'press on. show off.',
};

export default function Collections() {
  const { collections: COLLECTIONS, productsIn } = useCatalog();
  return (
    <section id='collections' className='section shop'>
      <p className='eyebrow reveal'>/ collection discovery</p>
      <h2 className='h2 reveal'>shop the <span className='hl'>collections</span></h2>
      <p className='lead reveal'>Six little worlds of press-ons. Pick your mood and dive in.</p>
      <div className='cg-grid reveal'>
        {COLLECTIONS.map((c, i) => {
          const n = productsIn(c.id).length;
          const cover = COLLECTION_COVERS[c.id];
          return (
            <a key={c.id} href={'#/c/' + c.id} className='cg-card'>
              <div className='cg-art' aria-hidden='true'>
                {cover ? <img src={cover} alt='' loading='lazy' /> : <span className='cg-glyph'>{c.glyph}</span>}
              </div>
              <div className='cg-panel'>
                <span className='cg-tag'>{KICK[c.id] || c.blurb}</span>
                <span className='cg-count'>{String(i + 1).padStart(2, '0')} / {n ? n + (n === 1 ? ' set' : ' sets') : 'dropping soon'}</span>
                <h3 className='cg-name'>{c.name}</h3>
                <p className='cg-desc'>{c.blurb}</p>
                <span className='cg-btn'>Explore collection →</span>
              </div>
            </a>
          );
        })}
      </div>
      <a className='btn shop-cta' href='#/shop'>Shop all sets</a>
    </section>
  );
}
