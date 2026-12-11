import Sticker from './Stickers.jsx';
import HeroReels from './HeroReels.jsx';
import './herochar.css';

// Hero: headline + buttons on the left, a vertical Instagram-style reels carousel on the right. (The cursor-controlled video is gone.)
export default function CursorHero() {
  return (
    <section className='hx-hero' id='hero'>
      <div className='hx-body'>
        <div className='hx-copy'>
          <p className='hx-hello'>heLLooOOOoooooo</p>
          <h1 className='hx-title' aria-label='WASSUP WASSUP WASSUP!!!'>
            <span className='hx-l hx-l1' data-t='WASSUP' aria-hidden='true'>WASSUP</span>
            <span className='hx-l hx-l2' data-t='WASSUP' aria-hidden='true'>WASSUP</span>
            <span className='hx-l hx-l3' data-t='WASSUP!!!' aria-hidden='true'>WASSUP!!!</span>
          </h1>
          <p className='hx-tag'>the internet's favourite nail addiction.</p>
          <div className='hx-cta'>
            <a className='btn pink big-btn' href='#collections'>Shop the press-ons</a>
            <a className='btn big-btn' href='#size'>Find your size</a>
          </div>
          <div className='hero-labels' aria-hidden='true'>
            <span className='chip'><i className='dot' /> ALT MEHAK IS ONLINE</span>
            <span className='chip'>vol. 01</span>
          </div>
        </div>

        <div className='hx-media'>
          <HeroReels />
          <Sticker kind='star' className='hx1' r={-12} w={48} />
          <Sticker kind='cd' className='hx2' r={14} w={64} delay={.5} />
          <Sticker kind='sparkle' className='hx3' r={8} w={40} delay={.9} />
          <Sticker kind='digicam' className='hx4' r={-8} w={92} delay={1.1} />
          <Sticker kind='heart' className='hx5' r={10} w={42} delay={.3} />
        </div>
      </div>
    </section>
  );
}
