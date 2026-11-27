# Administración — implementación PostgreSQL

La autorización actual del usuario sustituye la propuesta provisional de Firebase. Firebase se eliminó de las dependencias y del código. La portada y el hero públicos se conservan.

## Capas

- `lib/client.ts`: tipos y solicitudes del navegador hacia APIs del mismo origen; sin credenciales de proveedores.
- `lib/validation.ts`: esquemas estrictos Zod para UUID, precios, enteros de stock, estados, roles y usuarios.
- `lib/server/db.ts`: pool `pg`, exclusivamente servidor, configurado por `DATABASE_URL`.
- `lib/server/auth.ts`: resolución de sesión, autorización y verificación de origen.
- `lib/server/catalog.ts`: consultas parametrizadas y transacciones para catálogo, inventario y usuarios.
- `app/api/catalog/[resource]`: GET público de productos publicados y categorías activas. No acepta escrituras.
- `app/api/admin/[...path]`: lectura solo para administradores, escrituras solo para superadmin; usuarios solo para superadmin.
- `app/api/auth/session`: login, consulta de sesión y logout.
- `app/api/admin-upload`: carga Cloudinary firmada en servidor; deshabilitada explícitamente si falta configuración.

Cada página protegida ejecuta `requireAdmin`; los endpoints vuelven a comprobar permisos independientemente de la UI. Los errores de base de datos no se convierten en catálogo vacío ni se exponen al cliente. Respuestas API privadas con `no-store`. El login general es `/login`, con compatibilidad en `/admin/login`. Clientes llegan a `/cuenta`; administradores a `/admin`. El registro público `POST /api/auth/register` valida nombre/correo/contraseña, rechaza campos extra y asigna exclusivamente `customer` en servidor. Google crea clientes para identidades nuevas y conserva los permisos locales de cuentas existentes.

## Autenticación

Contraseñas con scrypt de Node, sal aleatoria de 16 bytes y clave de 64 bytes. Sesiones con tokens aleatorios de 32 bytes; PostgreSQL conserva solo SHA-256 del token. Cookie HttpOnly, SameSite=Lax, Secure en producción, expiración absoluta de 12 horas. Cada solicitud comprueba expiración, usuario activo y rol actual. Login rota la cookie previa; logout y cambios de usuarios revocan sesiones. No hay correos privilegiados escritos en código.

Toda mutación exige `Origin` igual a `APP_ORIGIN` (o al origen de la solicitud local si no se configuró) y rechaza `Sec-Fetch-Site: cross-site`. Las solicitudes JSON se limitan a 64 KiB; cargas de imágenes a 5 MiB más sobrecarga multipart limitada. No hay CORS abierto. El proxy de producción debe usar TLS y `APP_ORIGIN` explícito.

Login tiene límites persistidos en PostgreSQL: 10 intentos por correo normalizado y 100 globales en una ventana de 15 minutos. Las cuentas inexistentes también consumen el límite y verifican un hash scrypt ficticio. La respuesta de credenciales inválidas no revela si existe el correo. No se confía en encabezados IP enviados por clientes.

## Modelo real

Migraciones SQL versionadas con checksum y bloqueo asesor en `scripts/migrate.ts`.

- `admins`: UUID, correo único normalizado, nombre, hash, rol `customer|superadmin|viewer` (nombre histórico de tabla; ahora reúne clientes y administradores), estado `active|disabled`, fechas.
- `sessions`: hash del token, cuenta,  fecha de expiración y creación.
- `login_attempts`: claves de limitación, contador y fin de ventana.
- `categories`: UUID, nombre, descripción, estado `active|archived`, fechas y autor de creación/actualización. Nombre activo único sin distinguir mayúsculas.
- `products`: UUID estable, título, descripción, precio decimal de dos cifras, stock entero no negativo, FK de categoría, imágenes HTTPS, estado `draft|published|archived`, fechas y autores.
- `inventory_movements`: producto, stock anterior y resultante, motivo, autor y fecha.

La API entrega `categoryId` estable y nombre `category` para conservar la presentación pública. Renombrar o archivar categorías no rompe referencias. Archivar una categoría oculta sus productos del catálogo público; estos se conservan en administración. Productos y categorías se archivan; usuarios se deshabilitan. La edición permite reactivar/restaurar estados.

El precio debe ser positivo y el stock entero no negativo. Se permiten cero a cinco imágenes. El catálogo vacío es un estado real; no hay datos comerciales inventados.

## Concurrencia y permisos

| Acción | Administrador completo (`superadmin`) | Administrador de lectura (`viewer`) | Cliente (`customer`) | Público |
|---|---|---|---|---|
| Catálogo publicado | Sí | Sí | Sí | Sí |
| Leer inventario/categorías incluidos borradores/archivados | Sí | Sí | No | No |
| Crear/editar/archivar catálogo, ajustar stock y cargar imágenes | Sí | No | No | No |
| Leer/crear/editar/deshabilitar usuarios y asignar roles | Sí | No | No | No |

Los ajustes incrementales usan `POST /api/admin/products/:id/stock` con `{delta, reason}` y bloqueo de fila en una transacción. La edición completa usa PATCH con los campos completos más `expectedStock`; rechaza cambios si el stock leído ya cambió, para evitar sobrescribir ajustes simultáneos. Los movimientos y el producto se actualizan atómicamente.

Las mutaciones de usuarios se serializan con bloqueo asesor compartido con el CLI de bootstrap; no se puede deshabilitar ni degradar al último superadmin activo. Las consultas no devuelven hashes de contraseñas ni tokens.

## Operación y límites

`npm run db:migrate` aplica estructura sin semillas. `npm run admin:create` recibe `ADMIN_EMAIL`, `ADMIN_NAME` y opcionalmente `ADMIN_PASSWORD`; genera una contraseña segura si falta. El CLI es administrativo y requiere acceso al entorno de servidor. Ver README para despliegue y pruebas reales con limpieza de fixtures.

Carrito, checkout, pedidos, comprobantes privados y administración de pagos están implementados; ver COMMERCE.md para activación y límites. No se ofrecen envíos. No se migran automáticamente registros de Firebase. No se eliminan automáticamente archivos Cloudinary huérfanos. No se agregan recuperación por correo ni MFA en este alcance. La migración 003 amplía la restricción de roles sin alterar usuarios, claves, sesiones ni referencias existentes. Las cuentas de clientes no tienen acceso a ninguna lectura administrativa; el servidor usa una lista explícita de roles autorizados. El registro tiene límites por correo y global independientes de los del login.
