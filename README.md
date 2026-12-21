# Shery Automotores

Web pública (catálogo de autos importados) y sistema interno de gestión, en un solo proyecto.

| Ruta | Qué es | Acceso |
|---|---|---|
| `/` | Web pública: catálogo, ficha del auto, pedido de importación, contacto | Libre |
| `/admin` | Sistema: inventario, CRM, importaciones, reservas, ventas, comisiones, finanzas, usuarios | Email + contraseña, según rol. Se instala como app (celular y PC) |

**Stack:** React 19 + Vite + Tailwind 4, Firebase (Auth, Firestore, Hosting).

## Puesta en marcha (una sola vez)

1. **Crear el proyecto** en https://console.firebase.google.com → "Agregar proyecto" (ej. `shery-automotores`).
2. **Authentication** → Comenzar → habilitar **Correo electrónico/contraseña**.
3. **Firestore Database** → Crear base de datos → modo producción, ubicación `southamerica-east1` (São Paulo).
4. **Configuración del proyecto** → Tus apps → ícono web `</>` → registrar app → copiar los valores a `.env`:
   ```bash
   cp .env.example .env   # y completar
   ```
5. En `.firebaserc` reemplazar `REEMPLAZAR-CON-ID-DEL-PROYECTO` por el ID del proyecto.
6. Publicar reglas y sitio:
   ```bash
   npm install
   npx firebase-tools login
   npm run deploy
   ```
7. Abrir `https://sheryautomotores.com.py/admin` (o `https://<proyecto>.web.app/admin`) → **Configuración inicial** → crear el superadministrador.
   Después, el resto del personal se crea en **Usuarios & Accesos**.

## Roles

| Rol | Puede |
|---|---|
| Superadministrador | Todo, incluidos los usuarios |
| Dueño / Gerente | Todo menos usuarios: finanzas, costos, auditoría, ajustes |
| Administrador | Stock (con costos), CRM, importaciones, reservas y ventas |
| Vendedor | Clientes, reservas y ventas. No ve costos; en el stock solo cambia el estado |
| Marketing | Catálogo: fotos, textos y publicación |

Los permisos están en dos lugares que deben coincidir: `src/services/permissions.ts` (qué muestra la interfaz) y `firestore.rules` (qué permite la base de datos).
El precio de compra y los gastos de cada auto se guardan aparte, en `inventory_costos`, para que la web y los vendedores no puedan leerlos.

## Desarrollo

```bash
npm run dev     # http://localhost:3000  y  http://localhost:3000/admin
npm run lint    # chequeo de tipos
npm run build
```
