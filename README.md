# IdeaSearch

**Busca ideas, guarda tu inspiración.**  
PWA instalable en Android con diseño negro (`#0A0A0A`) y dorado (`#D4AF37`), pensada primero para móvil y enfocada en Bata y Guinea Ecuatorial. Coste **0 €** sin Firebase Storage.

## Tecnologías
- **React 19 + Vite + TypeScript**
- **Tailwind CSS v4**
- **React Router** (carga diferida con `React.lazy` para `/admin`, `/crear`, `/perfil`, `/guardados`, `/login`, `/notificaciones`)
- **Firebase Authentication** (Correo/contraseña y Google)
- **Cloud Firestore** (base de datos en tiempo real con caché offline persistente)
- **Almacenamiento de fotos 0 €**: compresión **WebP** en cliente con Canvas (`thumb` en `ideas/{id}` <25 KB, `full` en `ideaMedia/{ideaId}` <85 KB, `avatar` en `users/{uid}` <20 KB). Opcionalmente admite subida sin firmar a **Cloudinary** si defines sus variables.
- **PWA** (`vite-plugin-pwa`, `manifest.webmanifest`, Service Worker con caché offline e instalación en Android)
- **Vercel** (`vercel.json` listo para SPA y PWA)

## Categorías
Para ti · Moda · Comida · Belleza · Decoración · Viajes · Negocios de Bata · Guinea Ecuatorial

---

## 1. Configuración paso a paso en Firebase Console

> **Importante:** No habilites ni uses **Firebase Storage** (requiere plan Blaze y no es necesario en esta versión 0 €).

1. Ve a [https://console.firebase.google.com](https://console.firebase.google.com) y abre tu proyecto.
2. **Authentication**:
   - Entra en **Compilación → Authentication → Comenzar**.
   - En **Sign-in method**, habilita:
     - **Correo electrónico/contraseña**
     - **Google** (elige tu correo de soporte y guarda)
   - En **Configuración → Dominios autorizados**, añade tu dominio público de Vercel (`tu-app.vercel.app`).
3. **Cloud Firestore**:
   - Entra en **Compilación → Firestore Database**.
   - Sube o pega las reglas de `firestore.rules` en la pestaña **Reglas** y pulsa **Publicar**.
4. **Variables de entorno locales / Vercel** (basadas en `.env.example`):
   ```env
   VITE_FIREBASE_API_KEY="TU_API_KEY"
   VITE_FIREBASE_AUTH_DOMAIN="tu-proyecto.firebaseapp.com"
   VITE_FIREBASE_PROJECT_ID="tu-proyecto"
   VITE_FIREBASE_MESSAGING_SENDER_ID="TU_SENDER_ID"
   VITE_FIREBASE_APP_ID="TU_APP_ID"
   VITE_FIREBASE_DATABASE_ID=""

   # Opcional: si quieres subir fotos en alta resolución a Cloudinary gratis (unsigned upload)
   VITE_CLOUDINARY_CLOUD_NAME=""
   VITE_CLOUDINARY_UPLOAD_PRESET=""
   ```
   > Nunca subas el archivo `.env` a GitHub (ya está en `.gitignore`).

---

## 2. Cuenta Admin principal (`nexustech.bata@gmail.com`)

La cuenta principal `nexustech.bata@gmail.com` queda configurada como admin **verificado**:

1. Entra en IdeaSearch usando **`nexustech.bata@gmail.com`** (con **Google**, el correo ya viene verificado; si usas correo y contraseña, verifica el correo en Firebase Authentication).
2. Al iniciar sesión, la app y `firestore.rules` validan `request.auth.token.email == 'nexustech.bata@gmail.com'` y `email_verified == true`, asignando automáticamente `role: "admin"` y `verified: true` en `users/{tu_uid}`.
3. Entra al **Panel Admin** (`/admin`) y pulsa **"Cargar ideas semilla"** para publicar las 28 ideas iniciales en Firestore sin duplicados.
4. Para añadir otros administradores más adelante, cambia su campo `users/{uid}.role` a `"admin"` en **Firestore Database → Datos**.

> **Seguridad:** No hay ninguna contraseña en el código. La validación exige correo verificado (`email_verified == true`) en las reglas de Firestore. Antes de abrir la app a gran tráfico, revisa y endurece `firestore.rules`.

---

## 3. Subir a GitHub y desplegar en Vercel

1. Crea un repositorio en GitHub llamado `ideasearch` y sube la rama `main`:
   ```bash
   git remote add origin https://github.com/TU_USUARIO/ideasearch.git
   git branch -M main
   git push -u origin main
   ```
2. Entra en [https://vercel.com](https://vercel.com) → **Add New → Project** e importa `ideasearch`.
3. En **Environment Variables**, añade tus variables `VITE_FIREBASE_*` (y opcionalmente `VITE_CLOUDINARY_*`).
4. Pulsa **Deploy** y copia tu dominio público en **Firebase Authentication → Dominios autorizados**.

---

## 4. Instalar la PWA en Android

1. Abre la URL pública en **Google Chrome (Android)**.
2. El aviso **Instalar IdeaSearch** aparece tras 20 segundos navegando o después de tu primer guardado (o desde el menú `⋮ → Instalar aplicación`).
3. Sin conexión, la app mantiene en caché el feed y las imágenes vistas y muestra el aviso *"Sin conexión, viendo ideas guardadas"*.

---

## Desarrollo local

```bash
npm install
npm run dev      # Servidor local
npm run build    # Build de producción + Service Worker PWA
npm run preview  # Probar build de producción
```
