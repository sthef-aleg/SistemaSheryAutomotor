import { StrictMode, lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
// El login y Firebase Auth solo se descargan en /admin.
const AuthGate = lazy(() => import('./components/auth/AuthGate').then(m => ({ default: m.AuthGate })));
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
  document.querySelector('meta[name="robots"]')?.remove();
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
      <Suspense fallback={null}>
        <AuthGate>{(profile, onLogout) => <App mode="admin" profile={profile} onLogout={onLogout} />}</AuthGate>
      </Suspense>
    ) : (
      <App mode="public" />
    )}
  </StrictMode>
);
