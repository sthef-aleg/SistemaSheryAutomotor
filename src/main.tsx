import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { AuthGate } from './components/auth/AuthGate';
import './index.css';

// /admin → sistema interno (app instalable, requiere login). Todo lo demás → web pública.
const isAdmin = window.location.pathname.startsWith('/admin');

if (isAdmin) {
  // El sistema se instala como app (celular y PC); la web pública es un sitio normal.
  document.title = 'Shery Automotores · Sistema';
  const head = document.head;
  const add = (tag: string, attrs: Record<string, string>) => {
    const el = document.createElement(tag);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
    head.appendChild(el);
  };
  add('link', { rel: 'manifest', href: '/manifest-admin.webmanifest' });
  add('meta', { name: 'apple-mobile-web-app-capable', content: 'yes' });
  add('meta', { name: 'apple-mobile-web-app-status-bar-style', content: 'black-translucent' });
  add('meta', { name: 'apple-mobile-web-app-title', content: 'Shery Sistema' });
  add('meta', { name: 'robots', content: 'noindex' });

  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js', { scope: '/admin' }).catch(err =>
        console.warn('No se pudo registrar el service worker:', err)
      );
    });
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {isAdmin ? (
      <AuthGate>{(profile, onLogout) => <App mode="admin" profile={profile} onLogout={onLogout} />}</AuthGate>
    ) : (
      <App mode="public" />
    )}
  </StrictMode>
);
