# WhatsApp de El Pedalazo: preparación

El panel `/admin/whatsapp` configura exclusivamente el nuevo asistente de bicicletas. No envía mensajes, no conecta Meta/OpenAI y no consulta salud externa. El servicio de joyería existente en `/opt/bot` es independiente e inmutable para este trabajo: no cambiar código, proceso, puerto, credenciales, número Meta, sesiones ni consultar sus endpoints de salud/dashboard/API.

El nuevo servicio de bicicletas debe desplegarse por separado (ruta propuesta `/opt/bot-bicicletas`, puerto exclusivo elegido y verificado al desplegar), con usuario/proceso/variables, número Meta y credenciales/sesiones propios. Ninguna ruta o puerto propuesto indica un despliegue realizado. No se ha activado el envío automático.

## Persistencia y permisos

Aplicar `004_whatsapp_config.sql` mediante `npm run db:migrate` únicamente durante el despliegue autorizado del sitio. No editar migraciones ya aplicadas. La tabla PostgreSQL `whatsapp_config` contiene una única fila y empieza con `enabled=false`.

- `GET /api/admin/whatsapp`: sesión de `viewer` o `superadmin`.
- `PATCH /api/admin/whatsapp`: solamente `superadmin`, Origin exacto (`APP_ORIGIN`) y rechazo de `Sec-Fetch-Site: cross-site`. JSON completo con los cuatro campos del contrato; campos adicionales rechazados.
- Clientes: sin acceso a página ni API. Sesiones ausentes: 401 en API; rol insuficiente: 403.
- Saludo y mensaje de derivación: texto, espacios extremos eliminados, 1–1000 caracteres. Horario: texto opcional, hasta 500 caracteres. No es un programador de horarios ni un editor de instrucciones del sistema.
- La tabla no almacena claves de proveedores, tokens ni URLs de catálogo. La interfaz muestra solo si el token de integración existe en el servidor. No representa salud del proceso ni conectividad de proveedores.

## Contrato para el bot nuevo

`GET /api/bot/config` con cabecera `Authorization: Bearer <WHATSAPP_BOT_API_TOKEN>`.

Respuesta 200, objeto directo sin envoltorio y sin propiedades adicionales:

```json
{
  "enabled": false,
  "greeting": "¡Hola! Soy el asistente de El Pedalazo. ¿Qué bicicleta o accesorio estás buscando?",
  "handoffMessage": "Te pondré en contacto con una persona del equipo para continuar tu consulta.",
  "businessHours": ""
}
```

`Cache-Control: private, no-store`. Autenticación de máquina independiente de las sesiones del panel. Comparación de resúmenes SHA-256 de longitud fija mediante `timingSafeEqual`.

- Token ausente o en blanco en servidor: 503, sin consultar la configuración.
- Bearer ausente, malformado o incorrecto: 401.
- Configuración/base no disponible: 503.
- Métodos de escritura: 405.

El bot debe consultar antes de responder y fallar cerrado ante 401/503, red fallida, respuesta inválida o `enabled=false`. Guardar `enabled=true` expresa una preferencia de configuración; no despliega ni conecta el nuevo servicio. Un bot que ya esté desplegado y consumiendo este contrato sí deberá respetar ese cambio en su próxima consulta.

Generar un `WHATSAPP_BOT_API_TOKEN` nuevo, fuerte y exclusivo de bicicletas. Configurarlo únicamente en el entorno servidor del sitio y del nuevo servicio. Nunca en `NEXT_PUBLIC_*`, en navegador, logs o control de versiones. Meta/OpenAI se configuran solo en el entorno del bot nuevo. La existencia de esas variables no verifica conexión real.

El catálogo se obtiene del origen de ESTE sitio: `GET /api/catalog/products` y `GET /api/catalog/categories`. No hay URL arbitraria editable en el panel. El bot recibe `id,title,description,price,stock,categoryId,category,images,status` del catálogo público y debe respetar disponibilidad/precios actuales. Las respuestas del catálogo siguen siendo los arrays públicos existentes.

## Verificación local

`npm test`, `npm run lint`, `npm run build`, `npm run test:integration`.

El runner crea `pedalazo_test_<hex>`, migra dos veces para comprobar idempotencia, ejecuta la integración del sitio y WhatsApp con un token efímero, reinicia sin token para verificar 503 y elimina la base desechable. No escribe esquemas ni fixtures en la base configurada del sitio. Requiere permiso `CREATE DATABASE` local; no usar credenciales de producción para probar.
