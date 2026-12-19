import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import Loader from './Loader.jsx';
import { AuthProvider } from './lib/auth.jsx';
import './styles.css';
import './extra.css';
import './glass.css';
import './film.css';
import './loader.css';
import './shop.css';
import './y2k.css';
import './brand.css';
import './y2k2.css';
import './nav.css';
import './auth.css';

createRoot(document.getElementById('root')).render(
  <>
    <Loader />
    <AuthProvider>
      <App />
    </AuthProvider>
  </>
);
