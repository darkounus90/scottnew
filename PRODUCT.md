# El Pedalazo

Tienda de ciclismo en español de Colombia. Se conserva la portada inmersiva actual y su hero, marca y navegación. No inventar inventario, precios, disponibilidad, garantías, certificaciones ni datos de contacto.

## Dirección visual

Mantener una sola dirección visual en todos los apartados y rutas. La portada y su hero aceptados son la referencia: tipografía Syne, paleta existente de verdes, fondos claros y oscuros, y tratamientos coherentes de botones, enlaces, imágenes y espaciado. Adaptar la composición a la función de cada sección sin introducir estilos independientes. Revisar cada cambio visual junto con la navegación y las secciones contiguas, tanto en escritorio como en móvil.

## Alcance actual autorizado

- Rutas públicas: inicio, catálogo, carrito y checkout autenticado; pedidos con reservas de stock, historial y pagos Bold preparados para activar con credenciales reales.
- Transferencias con cuenta configurable, comprobantes privados y aprobación administrativa auditada; recogida desactivada hasta confirmación comercial. No se ofrecen envíos automáticos.
- Pedidos y pagos administrativos con conciliación, estados de entrega independientes y devoluciones bancarias registradas manualmente.
- Catálogo público de solo lectura conectado a PostgreSQL.
- Acceso general `/login` para clientes y administradores, registro público solo de clientes y cuenta `/cuenta`; Google respeta el rol local y crea clientes nuevos.
- Administración con permisos internos superadmin/viewer, CRUD y archivado de productos y categorías, inventario y gestión de clientes y administradores. Clientes sin acceso a páginas ni APIs administrativas; viewer conserva solo lectura.
- Migración completa de Firebase a PostgreSQL autohospedado en Docker/VPS; infraestructura gestionada por separado.
- No agregar datos comerciales ficticios ni credenciales hardcodeadas.

Ver README y ADMIN-ARCHITECTURE.md para implementación y operación.
