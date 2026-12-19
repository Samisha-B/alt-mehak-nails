import ProductBrowser from './ProductBrowser.jsx';
import { useCatalog } from './lib/catalog.jsx';

export default function ShopAll({ onQuick }) {
  const { products } = useCatalog();
  return (
    <>
      <section className='chero tone-aqua'>
        <a className='back' href='#collections'>← collections</a>
        <span className='glyph big-glyph' aria-hidden='true'>✦</span>
        <h1 className='ctitle'>All sets</h1>
        <p className='lead'>Every press-on set in one place. Search, or filter by shape, length and collection.</p>
      </section>
      <section className='section shop'>
        <ProductBrowser products={products} onQuick={onQuick} showCollection />
      </section>
    </>
  );
}
