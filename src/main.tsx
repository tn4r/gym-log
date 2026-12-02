import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { startSyncLoop } from './sync/engine';
import { captureAuthRedirect } from './auth/useSession';
import './index.css';

// Ask the browser not to evict our IndexedDB data (important on iOS).
void navigator.storage?.persist?.();
// Grab tokens from an emailed sign-in link before the router sees the URL.
captureAuthRedirect();
startSyncLoop();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
