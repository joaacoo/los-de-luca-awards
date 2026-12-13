# Los De Luca Awards

Aplicación web privada para votación de ternas familiares, inspirada en la estética de las galas cinematográficas. Lista para desplegar en Cloudflare Pages y conectada a Supabase.

## 1. Configuración en Supabase

1. Creá un proyecto nuevo en [Supabase](https://supabase.com).
2. En **SQL Editor**, pegá y ejecutá el contenido completo de [`supabase_schema.sql`](./supabase_schema.sql). Esto creará:
   - Las tablas `familiares`, `ternas`, `nominados` y `votos`.
   - Políticas **RLS** estrictas (sin lectura pública de familiares ni votos).
   - Las funciones RPC `obtener_votante_por_token` y `registrar_votos`.
   - El bucket público `nominados` en **Storage** con políticas de escritura solo para usuarios autenticados.
   - Publicación **Realtime** para `votos` y `familiares`.
3. En **Authentication > Users**, creá manualmente el usuario administrador (email y contraseña) que vas a usar para ingresar a `/admin`.
4. En **Project Settings > API**, copiá la **Project URL** y la **anon public key**.

## 2. Desarrollo local

1. Copiá `.env.example` a `.env` y completá tus credenciales:
   ```env
   VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
   VITE_SUPABASE_ANON_KEY=tu-anon-key-publica
   ```
2. Instalá dependencias y corré el servidor local:
   ```bash
   npm install
   npm run dev
   ```

## 3. Despliegue en Cloudflare Pages

1. Conectá este repositorio en **Cloudflare Pages**.
2. Configurá el build:
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
3. Agregá las variables de entorno `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` en la configuración del proyecto en Cloudflare Pages.
4. El archivo `public/_redirects` (`/* /index.html 200`) ya está incluido para que rutas como `/admin` funcionen sin errores 404.
