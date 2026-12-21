# Shery Automotores

- Web pública en `/` y sistema en `/admin` (PWA, login email/contraseña). Enrutado en `src/main.tsx`.
- Firebase propio del cliente; config en `.env` (ver `.env.example`). Nunca versionar `.env`.
- Permisos: `src/services/permissions.ts` (UI) y `firestore.rules` (servidor) deben coincidir.
- Costos del vehículo en `inventory_costos`, nunca en `inventory` (lo lee la web pública).
- Escrituras en `src/services/db.ts` lanzan error si Firestore falla: no ocultarlo.
- Antes de cerrar: `npm run lint && npm run build`.
- Publicación: cada push a `main` publica la web (`.github/workflows/deploy.yml`, secreto `FIREBASE_SERVICE_ACCOUNT`). Las reglas (`firestore.rules`) no: si cambian, avisar al usuario para que las pegue en Consola de Firebase > Firestore > Reglas.
