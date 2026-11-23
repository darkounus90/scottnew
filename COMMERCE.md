# Pedidos y cobros

El carrito `/carrito` y `/checkout` usan el catálogo real. El cliente debe iniciar sesión. La API recalcula precios COP, guarda título/precio inmutables y reserva inventario durante 30 minutos bajo bloqueo PostgreSQL. No se ofrecen envíos ni se inventan fletes, impuestos o direcciones. La recogida requiere activación explícita en `/admin/payments/settings`.

Clientes: `/cuenta/orders` y `/cuenta/orders/{uuid}`. Administración: `/admin/orders`, `/admin/payments`, `/admin/payments/settings`. Viewer consulta pedidos y comprobantes; solo superadmin modifica cobros, entregas, configuración o exporta CSV. Cada decisión financiera registra actor, motivo y fecha.

## Activar transferencia

Introducir banco, titular, tipo y número reales en la configuración y habilitar transferencia y recogida solo cuando corresponda. La configuración se versiona; cada pedido conserva sus instrucciones originales. El cliente envía PDF/JPEG/PNG de máximo 5 MB y referencia bancaria. Los archivos viven en `PAYMENT_PROOFS_DIR`, fuera del directorio público, y solo se descargan con autorización del pedido. Nunca se publica una URL Cloudinary del comprobante.

Revisar el abono en el banco y luego aprobar o rechazar con referencia y motivo. Aprobar descuenta stock una sola vez. Un pago aprobado sin reserva vigente requiere conciliación y no habilita entrega. La devolución bancaria debe realizarse fuera de esta aplicación; el panel únicamente registra que se realizó, con evidencia escrita. No hay devolución automática Bold.

## Activar Bold Colombia

Configurar en el archivo privado del servidor, sin `NEXT_PUBLIC_`: `BOLD_MODE=test` o `prod`, `BOLD_IDENTITY_KEY` y `BOLD_WEBHOOK_SECRET`. La llave de identidad se usa para API y webhook según la documentación de Bold; en modo de pruebas la firma usa una clave vacía. Recrear el contenedor conservando el resto de variables y el volumen. El formulario de configuración solo muestra disponibilidad y ambiente; nunca devuelve secretos.

Configurar el webhook CloudEvents en Bold:
`https://www.bikeclubpedalazo.online/api/payments/bold`.
La redirección individual es `https://www.bikeclubpedalazo.online/cuenta/orders/{uuid}` y no confirma el pago. El checkout crea un enlace alojado por Bold con referencia estable, importe COP y vencimiento. Las tarjetas y datos bancarios nunca pasan por esta aplicación. La reserva vence y se libera automáticamente si no hay confirmación válida.

Los eventos `SALE_APPROVED`, `SALE_REJECTED`, `VOID_APPROVED` y `VOID_REJECTED` verifican `X-Bold-Signature` como HMAC-SHA256 de Base64 del cuerpo JSON exacto, con la llave de firma correspondiente. El evento debe coincidir en referencia, importe y moneda COP. Los IDs de evento se registran para idempotencia; duplicados, eventos fuera de orden y segundos pagos aprobados no consumen stock dos veces. Un error transitorio responde con error para permitir reintento. Las respuestas del checkout no acreditan pagos.

Documentación oficial consultada: https://developers.bold.co/pagos-en-linea/api-de-pagos-en-linea/integracion, https://developers.bold.co/pagos-en-linea/api-link-de-pagos y https://developers.bold.co/webhook.

Antes de producción, completar un pago sandbox real con credenciales del comercio y comprobar recepción del webhook de prueba. Las pruebas incluidas no realizan cargos. Bold permanece desactivado hasta configurar las variables privadas del servidor.

## Operación y recuperación

Migración aditiva `004_orders.sql`; no editar tras aplicar. Crear copia PostgreSQL antes de migrar. Montar `/opt/scottnew/payment-proofs:/data/payment-proofs` en el servicio web y respaldar ese directorio junto al dump. Los backups en el mismo VPS requieren una copia externa adicional para recuperación ante pérdida del host.

Cron cada minuto: `docker exec pedalazo-web node --import tsx scripts/expire-reservations.ts`, con `flock` y límite de ejecución. El proceso libera reservas incluso sin visitas. Comprobantes pendientes de revisión también vencen para no inmovilizar stock indefinidamente. Ante abono tardío, conciliar manualmente y devolver si no se puede atender; no preparar pedidos sin estado pagado.

`npm test`, `npm run lint`, `npm run build`, `npm run test:integration`. El último crea una base PostgreSQL desechable, prueba HTTP y elimina la base. Requiere permiso CREATE DATABASE. Nunca apuntar fixtures al esquema comercial. Incluye pruebas de concurrencia, comprobantes, autorizaciones, contabilidad, vencimiento programado y proveedor Bold simulado. Los fixtures no representan productos ni cuentas reales.

Para rollback, conservar la imagen `pedalazo-web:before-orders-v1`; la migración añade tablas/columna y permite ejecutar la imagen anterior sin eliminar datos financieros. Cambiar la imagen de Compose al tag anterior y recrear exclusivamente el servicio web del proyecto `pedalazo-web`. No revertir ni borrar movimientos financieros sin revisar conciliación.
