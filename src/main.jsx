import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import Loader from './Loader.jsx';
import './styles.css';
import './extra.css';
import './glass.css';
import './film.css';
import './loader.css';
import './shop.css';
import './y2k.css';
import './brand.css';
import './editorial.css';
import './scrapbook.css';
import ScrapbookStickers from './ScrapbookStickers.jsx';
import './direction.css';
import './browse-editorial.css';

createRoot(document.getElementById('root')).render(
  <>
    <Loader />
    <App />
    <ScrapbookStickers />
  </>
);
