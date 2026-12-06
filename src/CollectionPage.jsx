import { useMemo, useState } from 'react';
import { getCollection, productsIn } from './catalog.js';
import ProductCard from './ProductCard.jsx';

const SORTS = [
  ['featured', 'Featured'],
  ['low', 'Price: low to high'],
  ['high', 'Price: high to low'],
  ['name', 'Name: A to Z'],
];

export default function CollectionPage({ slug, onQuick }) {
  const c = getCollection(slug);
  const [sort, setSort] = useState('featured');
  const [shape, setShape] = useState('all');
  const all = c ? productsIn(slug) : [];
  const shapes = [...new Set(all.map((p) => p.shape))];

  const list = useMemo(() => {
    let l = shape === 'all' ? all : all.filter((p) => p.shape === shape);
    l = [...l];
    if (sort === 'low') l.sort((a, b) => a.price - b.price);
    if (sort === 'high') l.sort((a, b) => b.price - a.price);
    if (sort === 'name') l.sort((a, b) => a.name.localeCompare(b.name));
    return l;
  }, [all, sort, shape]);

  if (!c) {
    return (
      <section className="section">
        <h2 className="h2">collection not found</h2>
        <a className="btn" href="#collections">Back to collections</a>
      </section>
    );
  }

  return (
    <>
      <section className={`chero tone-${c.tone}`}>
        <a className="back" href="#collections">← all collections</a>
        <span className="glyph big-glyph" aria-hidden="true">{c.glyph}</span>
        <h1 className="ctitle">{c.name}</h1>
        <p className="lead">{c.blurb}</p>
        <div className="glass info">
          <span className="micro">collection info</span>
          <b>{all.length} {all.length === 1 ? 'set' : 'sets'}</b>
        </div>
      </section>

      <section className="section shop" id="products">
        {all.length > 0 && (
          <div className="toolbar">
            <div className="chips" role="group" aria-label="Filter by shape">
              <button className={`chip-btn ${shape === 'all' ? 'on' : ''}`} onClick={() => setShape('all')}>All shapes</button>
              {shapes.map((s) => (
                <button key={s} className={`chip-btn ${shape === s ? 'on' : ''}`} onClick={() => setShape(s)}>{s}</button>
              ))}
            </div>
            <label className="sort">
              <span className="micro">sort</span>
              <select value={sort} onChange={(e) => setSort(e.target.value)}>
                {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </label>
          </div>
        )}
        {list.length > 0 ? (
          <div className="grid">
            {list.map((p, i) => <ProductCard key={p.id} p={p} i={i} onQuick={onQuick} />)}
          </div>
        ) : (
          <div className="glass info empty">
            <p className="micro">status</p>
            <h3>{all.length ? 'No sets match this filter.' : 'This drop is on its way.'}</h3>
            <p>{all.length ? 'Try another shape.' : 'Join the newsletter below and be first to know.'}</p>
          </div>
        )}
      </section>
    </>
  );
}
