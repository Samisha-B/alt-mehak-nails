import { useMemo, useState } from 'react';
import ProductCard from './ProductCard.jsx';
import { useCatalog } from './lib/catalog.jsx';

const SORTS = [
  ['featured', 'Featured'],
  ['low', 'Price: low to high'],
  ['high', 'Price: high to low'],
  ['name', 'Name: A to Z'],
];
const LENGTHS = ['Short', 'Medium', 'Long', 'XL'];

export default function ProductBrowser({ products, onQuick, showCollection = false }) {
  const { collections } = useCatalog();
  const [q, setQ] = useState('');
  const [sort, setSort] = useState('featured');
  const [shape, setShape] = useState('all');
  const [length, setLength] = useState('all');
  const [coll, setColl] = useState('all');
  const [avail, setAvail] = useState(false);

  const shapes = [...new Set(products.map((p) => p.shape))];
  const lengths = LENGTHS.filter((l) => products.some((p) => p.length === l));

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    let l = products.filter(
      (p) =>
        (shape === 'all' || p.shape === shape) &&
        (length === 'all' || p.length === length) &&
        (coll === 'all' || p.collection === coll) &&
        (!avail || p.available) &&
        (!s || `${p.name} ${p.finish} ${p.shape}`.toLowerCase().includes(s))
    );
    l = [...l];
    if (sort === 'low') l.sort((a, b) => a.price - b.price);
    if (sort === 'high') l.sort((a, b) => b.price - a.price);
    if (sort === 'name') l.sort((a, b) => a.name.localeCompare(b.name));
    return l;
  }, [products, q, sort, shape, length, coll, avail]);

  const dirty = q || shape !== 'all' || length !== 'all' || coll !== 'all' || avail;
  const clear = () => {
    setQ(''); setShape('all'); setLength('all'); setColl('all'); setAvail(false);
  };

  return (
    <div>
      <div className='browser-bar'>
        <div className='row-tools'>
          <input className='search' type='search' placeholder='Search sets, finishes, shapes' aria-label='Search sets' value={q} onChange={(e) => setQ(e.target.value)} />
          {showCollection && (
            <select className='sel' aria-label='Collection' value={coll} onChange={(e) => setColl(e.target.value)}>
              <option value='all'>All collections</option>
              {collections.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          )}
          <select className='sel' aria-label='Sort' value={sort} onChange={(e) => setSort(e.target.value)}>
            {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
          <label className='avail'>
            <input type='checkbox' checked={avail} onChange={(e) => setAvail(e.target.checked)} /> Available only
          </label>
        </div>
        <div className='chips' role='group' aria-label='Filter by shape'>
          <span className='micro'>shape</span>
          <button className={`chip-btn ${shape === 'all' ? 'on' : ''}`} onClick={() => setShape('all')}>All</button>
          {shapes.map((s) => (
            <button key={s} className={`chip-btn ${shape === s ? 'on' : ''}`} onClick={() => setShape(s)}>{s}</button>
          ))}
        </div>
        <div className='chips' role='group' aria-label='Filter by length'>
          <span className='micro'>length</span>
          <button className={`chip-btn ${length === 'all' ? 'on' : ''}`} onClick={() => setLength('all')}>All</button>
          {lengths.map((l) => (
            <button key={l} className={`chip-btn ${length === l ? 'on' : ''}`} onClick={() => setLength(l)}>{l}</button>
          ))}
        </div>
        <p className='result-line' aria-live='polite'>
          <span>{list.length} of {products.length} sets</span>
          {dirty && <button className='linkbtn' onClick={clear}>Clear filters</button>}
        </p>
      </div>
      {list.length > 0 ? (
        <div className='grid'>
          {list.map((p, i) => <ProductCard key={p.uuid || p.id} p={p} i={i} onQuick={onQuick} showCollection={showCollection} />)}
        </div>
      ) : (
        <div className='glass info empty'>
          <p className='micro'>no matches</p>
          <h3>Nothing fits those filters.</h3>
          <button className='btn small' onClick={clear}>Clear filters</button>
        </div>
      )}
    </div>
  );
}
