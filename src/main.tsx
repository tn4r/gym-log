import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { startSyncLoop } from './sync/engine';
import './index.css';

// Ask the browser not to evict our IndexedDB data (important on iOS).
void navigator.storage?.persist?.();
startSyncLoop();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
