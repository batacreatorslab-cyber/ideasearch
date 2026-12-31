import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

// Registra el Service Worker para instalación Android y caché offline
registerSW({ immediate: true });

createRoot(document.getElementById('root')!).render(<App />);
