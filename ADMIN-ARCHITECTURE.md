# Fase 1 — Arquitectura del panel administrativo

**Proyecto:** El Pedalazo  
**Estado:** definición inicial, sin implementación nueva  
**Fecha:** 2026-11-11

## 1. Hechos verificados

- El proyecto usa Next.js App Router y TypeScript.
- Existen rutas administrativas en `app/admin/` para inicio, productos, creación de producto, categorías, creación de categoría y usuarios.
- `app/admin/layout.tsx` protege visualmente el área mediante `onAuthStateChanged` y una consulta a Firestore.
- El área administrativa depende actualmente de Firebase Authentication y Firestore.
- Existen servicios Firebase para productos, categorías y administradores.
- Existe carga de imágenes de productos hacia Cloudinary desde el cliente.
- No se encontró una ruta o módulo implementado de pedidos, checkout, pagos o envíos.
- El carrito público actual no constituye un flujo de compra real.
- Se encontraron credenciales/configuración Firebase representadas por variables de entorno; este documento no reproduce secretos.
- No se verificó un archivo de reglas de Firestore dentro del proyecto durante esta fase.

## 2. Decisiones de alcance para esta fase

### Incluido

1. Definir el contrato de datos administrativo.
2. Definir roles y permisos mínimos.
3. Definir límites de la primera versión operativa.
4. Separar catálogo, inventario y usuarios como módulos independientes.
5. Identificar riesgos de seguridad antes de construir más pantallas.

### No incluido todavía

- No se implementa login nuevo.
- No se cambia el backend.
- No se elimina Firebase.
- No se modifica el storefront público.
- No se construye checkout, pagos, envíos ni pedidos sin aprobación explícita del alcance.
- No se modifican los archivos locales protegidos de la usuaria.

## 3. Propuesta de arquitectura mínima

### Backend provisional

Mantener Firebase únicamente como backend administrativo provisional hasta validar reglas, modelo y seguridad. Esta decisión no significa reutilizar Firebase como base del storefront público.

Capas previstas:

- **Autenticación:** Firebase Authentication.
- **Autorización:** documento de administrador asociado al `uid`, con rol explícito.
- **Datos:** Firestore.
- **Imágenes:** proveedor de archivos separado, con configuración segura y limpieza de archivos huérfanos.
- **Interfaz:** rutas protegidas de Next.js, con validaciones compartidas.

Toda mutación futura debe pasar por una capa controlada y validada; no debe depender únicamente de botones ocultos en el cliente.

## 4. Modelo de datos propuesto

### `admins/{uid}`

```ts
{
  uid: string,
  email: string,
  name: string,
  role: "superadmin" | "catalog" | "inventory" | "viewer",
  status: "active" | "disabled",
  createdAt: Timestamp,
  updatedAt: Timestamp,
  lastLoginAt?: Timestamp
}
```

El `uid` debe ser la identidad principal. El correo no debe utilizarse como identificador único de autorización porque puede cambiar y no garantiza identidad.

### `categories/{categoryId}`

```ts
{
  name: string,
  slug: string,
  description?: string,
  status: "active" | "archived",
  createdAt: Timestamp,
  updatedAt: Timestamp,
  createdBy: string,
  updatedBy: string
}
```

### `products/{productId}`

```ts
{
  name: string,
  slug: string,
  description: string,
  price: number,
  stock: number,
  lowStockThreshold: number,
  categoryId: string,
  images: Array<{ url: string, alt: string, position: number }>,
  status: "draft" | "published" | "archived",
  sku?: string,
  createdAt: Timestamp,
  updatedAt: Timestamp,
  createdBy: string,
  updatedBy: string
}
```

El identificador del documento no debe depender del título del producto. Los nombres pueden cambiar sin romper referencias ni URLs históricas.

### `inventoryMovements/{movementId}` — segunda entrega

```ts
{
  productId: string,
  type: "increase" | "decrease" | "adjustment",
  quantity: number,
  previousStock: number,
  resultingStock: number,
  reason: string,
  createdAt: Timestamp,
  createdBy: string
}
```

## 5. Roles mínimos

| Rol | Catálogo | Inventario | Usuarios | Configuración |
|---|---:|---:|---:|---:|
| `superadmin` | Sí | Sí | Sí | Sí |
| `catalog` | Sí | No | No | No |
| `inventory` | Lectura | Sí | No | No |
| `viewer` | Lectura | Lectura | No | No |

La primera implementación debe comenzar con `superadmin` y `viewer`. Los roles intermedios se agregan cuando existan casos reales que los necesiten.

## 6. Primera versión operativa del panel

La primera versión debe cubrir únicamente:

1. Acceso administrativo seguro.
2. Dashboard con métricas derivadas de datos reales.
3. Listado, creación, edición y archivado de productos.
4. Listado, creación, edición y archivado de categorías.
5. Stock actual y validación contra valores negativos.
6. Gestión de administradores por `superadmin`.
7. Estados de carga, vacío, error y permisos.
8. Registro básico de quién creó o modificó cada registro.

Quedan fuera hasta definirlos: pedidos, clientes, pagos, envíos, promociones, cupones y reportes financieros.

## 7. Bloqueos antes de implementar CRUD

- Obtener o revisar las reglas de Firestore reales.
- Confirmar el proyecto Firebase utilizado y sus entornos sin exponer valores sensibles.
- Confirmar el proveedor de imágenes, preset y permisos de subida.
- Decidir si el panel se desplegará en el mismo dominio o en una ruta separada.
- Confirmar los campos comerciales reales de un producto.
- Confirmar si `precio`, `stock` y disponibilidad están autorizados para publicarse.
- Definir política de archivado y recuperación.
- Definir quién será el primer `superadmin` sin guardar sus credenciales en el código.

## 8. Orden de la siguiente fase

1. Auditar y corregir autenticación/autorización.
2. Especificar tipos compartidos para producto, categoría y administrador.
3. Validar reglas de Firestore contra esos roles.
4. Crear una capa de acceso a datos con resultados y errores tipados.
5. Implementar productos y categorías con archivado, no borrado destructivo.
6. Añadir pruebas de permisos y estados de interfaz.

## 9. Riesgos conocidos

- La autorización actual tiene correos administrativos escritos en código.
- Algunas comprobaciones usan correo y otras `uid`.
- La protección de rutas se ejecuta en el cliente.
- La actualización de stock debe revisarse para evitar carreras entre operaciones.
- Las funciones de categorías no están completamente implementadas.
- La carga de imágenes requiere revisión de seguridad y limpieza.
- Firebase aparece en el proyecto y no debe retirarse hasta completar la auditoría administrativa.

Este documento define el punto de partida de la fase 1; no declara que las funcionalidades descritas ya estén implementadas.
