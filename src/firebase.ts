import { initializeApp } from 'firebase/app';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore';

// Configuración del proyecto Firebase propio de Shery (ver .env.example).
export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
};

export const firebaseConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);
if (!firebaseConfigured) {
  console.error('Falta la configuración de Firebase: copia .env.example a .env y completa los valores.');
}

// Sin .env se inicializa con valores de relleno para que la app muestre el aviso
// de configuración en lugar de romperse al cargar.
// La web pública y el sistema (/admin) usan cachés separadas. Con la caché compartida entre
// pestañas, una sola hace las consultas de todas: si era la web pública (sin sesión), el
// servidor rechazaba las lecturas del sistema y aparecía "Sin acceso".
// Ninguna usa el nombre por defecto: las pestañas abiertas con versiones anteriores aún lo comparten.
// Cambiar 'sistema' obliga a todo el personal a iniciar sesión de nuevo.
const isAdmin = window.location.pathname.startsWith('/admin');

export const app = initializeApp(
  firebaseConfigured ? firebaseConfig : { ...firebaseConfig, apiKey: 'sin-configurar', projectId: 'sin-configurar', appId: 'sin-configurar' },
  isAdmin ? 'sistema' : 'web-publica'
);

// Caché local persistente: el sistema sigue mostrando datos sin conexión
// y sincroniza al volver la red.
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() })
});
