import ProductBrowser from './ProductBrowser.jsx';
import { useCatalog } from './lib/catalog.jsx';

export default function CollectionPage({ slug, onQuick }) {
  const { getCollection, productsIn } = useCatalog();
  const c = getCollection(slug);
  const all = c ? productsIn(slug) : [];

  if (!c) {
    return (
      <section className='section'>
        <h2 className='h2'>collection not found</h2>
        <a className='btn' href='#collections'>Back to collections</a>
      </section>
    );
  }

  return (
    <>
      <section className={`chero tone-${c.tone}`}>
        <a className='back' href='#collections'>← all collections</a>
        <span className='glyph big-glyph' aria-hidden='true'>{c.glyph}</span>
        <h1 className='ctitle'>{c.name}</h1>
        <p className='lead'>{c.blurb}</p>
        <div className='glass info'>
          <span className='micro'>collection info</span>
          <b>{all.length} {all.length === 1 ? 'set' : 'sets'}</b>
        </div>
      </section>

      <section className='section shop' id='products'>
        {all.length > 0 ? (
          <ProductBrowser products={all} onQuick={onQuick} />
        ) : (
          <div className='glass info empty'>
            <p className='micro'>status</p>
            <h3>This drop is on its way.</h3>
            <p>Join the newsletter below and be first to know.</p>
          </div>
        )}
      </section>
    </>
  );
}
