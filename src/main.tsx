import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';

// Compare habit palettes: ?palette=classic shows Direction A's original colours, ?palette=chakra (default) the chakra accents.
const palette = new URLSearchParams(location.search).get('palette');
if (palette) localStorage.setItem('hh-palette', palette);
document.documentElement.dataset.palette = localStorage.getItem('hh-palette') ?? 'chakra';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
