# VORTEX SCRIPTS

Tienda de recursos FiveM construida con Next.js 15, React 19, Tailwind 4, Prisma y PostgreSQL. Incluye catálogo, compra con inicio de sesión de Discord, chat automático por pedido con métodos de pago y comprobantes, confirmación desde el panel de administración con entrega de keys y biblioteca «Mis productos» para reclamar y descargar los recursos.

## Requisitos

- Node.js 20.9 o posterior.
- PostgreSQL 14 o posterior (Neon, Supabase, Vercel Postgres o una instancia propia).
- npm.
- Una aplicación de Discord (OAuth2) para el login de clientes.

## Puesta en marcha en local

1. Copia `.env.example` a `.env` y define `DATABASE_URL`, `AUTH_SECRET`, `APP_URL`, `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET` y las credenciales de Discord.
2. Instala dependencias con `npm install`.
3. Aplica las migraciones con `npm run db:migrate` (la migración inicial de PostgreSQL está en `prisma/migrations/20261225000000_init`).
4. Inicia el sitio con `npm run dev`.
5. Entra a `/admin/login`, crea los métodos de pago en **Métodos de pago** y revisa el stock en **Keys**.

`AUTH_SECRET`, `ADMIN_PASSWORD` y `ADMIN_SESSION_SECRET` son valores de plantilla. Sustitúyelos antes de desplegar y no guardes claves reales en Git.

Si ya tenías una base creada con `prisma db push` (sin migraciones), sincroniza el esquema con `npx prisma db push` o marca la migración inicial como aplicada antes de usar `npm run db:deploy`.

## Despliegue en Vercel con GitHub

El repositorio **no** debe incluir `.env`: ya está en `.gitignore` y solo se sube `.env.example` con valores de ejemplo. Las variables reales se configuran en Vercel.

1. Sube el proyecto a GitHub y en Vercel elige **Add New → Project** e importa el repositorio.
2. Crea la base de datos PostgreSQL:
   - **Neon** (recomendado): desde Vercel → **Storage** o desde <https://neon.tech>. Copia la URL de conexión con `-pooler` para `DATABASE_URL` en Vercel. Si al usar la URL pooled aparecen errores de *prepared statements*, agrega `&pgbouncer=true` al final de `DATABASE_URL`.
   - **Supabase**: usa la URL de conexión en modo *Session pooler* (puerto 5432) o la conexión directa.
3. En **Vercel → tu proyecto → Settings → Environment Variables** agrega (para Production y Preview):
   - `DATABASE_URL`
   - `AUTH_SECRET` (mínimo 32 caracteres)
   - `APP_URL` (tu dominio final, p. ej. `https://tu-tienda.vercel.app`)
   - `DISCORD_CLIENT_ID` y `DISCORD_CLIENT_SECRET`
   - `ADMIN_PASSWORD` y `ADMIN_SESSION_SECRET`
   - `BLOB_READ_WRITE_TOKEN` (se crea solo al añadir un **Blob** en Vercel → **Storage**)
   - Opcional: `DISCORD_REDIRECT_URI` si el callback no es `${APP_URL}/api/auth/discord/callback`
4. Aplica la migración a la base en la nube una sola vez desde tu PC, usando la URL **directa** (sin `-pooler` en Neon):
   ```powershell
   $env:DATABASE_URL="postgresql://usuario:clave@host-directo:5432/basedatos?sslmode=require"
   npm run db:deploy
   ```
5. En Discord Developer Portal agrega el redirect `https://tu-dominio.vercel.app/api/auth/discord/callback`.
6. Si cambias variables de entorno en Vercel, haz **Redeploy** para que se apliquen.

En Vercel el disco es temporal: `PRIVATE_STORAGE_PATH` solo se usa en local. En producción los comprobantes y ZIP se guardan en **Vercel Blob** gracias a `BLOB_READ_WRITE_TOKEN`.

## Inicio de sesión con Discord

1. Crea una aplicación en <https://discord.com/developers/applications> y abre **OAuth2**.
2. Copia el **Client ID** y el **Client Secret** a `DISCORD_CLIENT_ID` y `DISCORD_CLIENT_SECRET`.
3. Agrega como Redirect URI: `${APP_URL}/api/auth/discord/callback` (por ejemplo `http://localhost:3000/api/auth/discord/callback`).
4. Define `APP_URL` con la URL pública o local del sitio.

El login usa los scopes `identify` y `email`, guarda el usuario en PostgreSQL (`discordId`, `discordUsername`, `avatarUrl`, `email`) y crea una sesión en una cookie HttpOnly firmada con `AUTH_SECRET` durante 30 días.

## Flujo de compra

1. Para comprar, el cliente debe iniciar sesión con Discord.
2. Al pulsar **Comprar ahora** se crea un pedido y se abre automáticamente un chat en `/mis-pedidos/[id]`.
3. En el chat, el cliente elige uno de los métodos de pago activos (configurados en `/admin/pagos`) y ve los datos de la cuenta.
4. El cliente envía el comprobante (imagen PNG/JPG/WEBP/GIF o PDF, máximo 8 MB). El pedido pasa a **Comprobante en revisión**.
5. En `/admin/pedidos`, el administrador revisa el chat y el comprobante:
   - **Confirmar pago y entregar key**: asigna una key disponible del producto (o genera una `VRTX-XXXXX-XXXXX-XXXXX-XXXXX` si no hay stock), marca el pedido como pagado y envía la key al cliente en el chat.
   - **Rechazar comprobante**: devuelve el pedido a «Esperando pago» con una nota opcional para que el cliente envíe otro comprobante.
   - **Cancelar pedido**: cierra el pedido.
6. El cliente copia la key del chat y la ingresa en `/mis-productos` para reclamar su producto. La key solo puede reclamarla el dueño del pedido pagado y queda registrada como reclamada.
7. Los productos reclamados aparecen en la biblioteca de **Mis productos**. Si el producto tiene una versión/ZIP registrado en `ProductVersion`, se habilita la descarga privada; si no, se indica que el archivo está en preparación.

### Almacenamiento de comprobantes y descargas

- Los comprobantes se guardan en el almacén privado de Vercel Blob si `BLOB_READ_WRITE_TOKEN` está definido; en local se guardan en `PRIVATE_STORAGE_PATH` (por defecto `./storage/private`, fuera de `public/`).
- Solo el dueño del pedido o un administrador autenticado pueden abrir un comprobante (`/api/attachments/[messageId]`).
- Las descargas de la biblioteca (`/api/library/[keyId]/download`) validan sesión, propiedad, key reclamada y pedido pagado.

## Administración

- Abre `/admin/login` e inicia sesión con `ADMIN_PASSWORD`.
- El panel firma una sesión de ocho horas y la guarda en una cookie HttpOnly.
- Secciones del panel:
  - `/admin`: productos y carga de borradores con ZIP a Vercel Blob.
  - `/admin/pedidos`: pedidos, comprobantes y chat con el cliente.
  - `/admin/pagos`: métodos de pago (nombre, datos de la cuenta, instrucciones, activo/oculto, orden).
  - `/admin/llaves`: stock de keys por producto, keys manuales, generación de stock, revocación y estado de reclamación.
- Los métodos de pago, pedidos, mensajes y keys se guardan en PostgreSQL.

## Variables de entorno

| Variable | Uso |
| --- | --- |
| `DATABASE_URL` | Conexión PostgreSQL para Prisma. En Neon/Vercel usa la URL pooled; para migraciones, la directa. |
| `AUTH_SECRET` | Firma de la sesión de clientes (mínimo 32 caracteres). |
| `APP_URL` | URL pública del sitio; se usa en OAuth de Discord y redirecciones. |
| `DISCORD_CLIENT_ID` / `DISCORD_CLIENT_SECRET` | Credenciales OAuth2 de Discord. |
| `DISCORD_REDIRECT_URI` | Opcional; por defecto `${APP_URL}/api/auth/discord/callback`. |
| `ADMIN_PASSWORD` / `ADMIN_SESSION_SECRET` | Acceso al panel de administración. |
| `BLOB_READ_WRITE_TOKEN` | Almacén privado de Vercel Blob para comprobantes y ZIP. |
| `PRIVATE_STORAGE_PATH` | Carpeta local para archivos privados cuando no hay Blob (solo desarrollo local). |

## Estructura

- `src/app`: rutas, páginas y API Routes App Router.
  - `login`, `mis-pedidos`, `mis-pedidos/[id]`, `mis-productos`: área de cliente.
  - `admin/(panel)`: panel de administración (productos, pedidos, pagos, keys).
  - `api/auth/discord`, `api/auth/logout`: OAuth2 de Discord y cierre de sesión.
  - `api/orders`, `api/keys/claim`, `api/library`, `api/attachments`: pedidos, chat, keys y descargas.
  - `api/admin/*`: acciones administrativas.
- `src/components`: componentes de interfaz (chat del pedido, formularios, cabecera, etc.).
- `src/lib`: sesión, Discord, pedidos, keys, almacenamiento, PayPal, admin y Prisma.
- `prisma/schema.prisma` y `prisma/migrations`: modelo y migración inicial de PostgreSQL.
- `resources/vortex_welcome`: recurso FiveM de ejemplo; autor VORTEX SCRIPTS.

## Notas

- El catálogo público usa los datos de demostración de `src/lib/products.ts`. Al crear un pedido, el producto se sincroniza automáticamente con PostgreSQL para poder asociarle keys y pedidos. La sección **Keys** también sincroniza el catálogo al abrirse.
- El flujo PayPal anterior sigue en el código (`/api/paypal/*`, `/checkout/paypal/*`) pero la ficha de producto ya no lo muestra: la compra usa el chat de pagos con comprobante.
- Los archivos distribuibles deben guardarse fuera de `public/`.
