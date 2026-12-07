# Automatización de fidelización — Artist Medrano

Estado: módulo de detección y mensajes asistidos publicado; envío automático NO conectado ni desplegado.

## Flujo propuesto
- Función programada de Firebase (onSchedule), todos los días a las 10:00, zona America/Argentina/Tucuman. El horario es propuesto, ajustable.
- Consultar client_loyalty, clients y appointments; usar solo visitas finalizadas, nunca ausencias ni cancelaciones. Aplicar las mismas reglas del módulo.
- Priorizar cumpleaños del día, después mantenimiento vencido y recuperación a partir de 90 días. Excluir mantenimiento e inactividad si ya hay turno futuro.
- Requerir consentimiento comercial vigente y número normalizado. Implementar baja de mensajes mediante webhook y registro de consentimiento/fecha/origen antes de activar. Un contacto comercial cada 14 días como máximo, incluyendo manuales. Revisar la adecuación de mensajes a las políticas de Meta.
- Ejecutar primero en simulación: solo conteo y candidatos, sin enviar. Mostrar resultados a responsables antes de activar.
- Para envío: WhatsApp Business Platform Cloud API, número de envío habilitado, ID del número, versión Graph soportada y tres plantillas aprobadas en español. Token en Secret Manager, nunca en GitHub Pages o repositorio.
- Antes de enviar, revalidar consentimiento, próxima reserva y contacto reciente. Crear registro de envío determinista por clienta y fecha en una transacción junto con bloqueo por clienta; no duplicar aunque se reejecute el job. Si hay timeout ambiguo, dejar pendiente de conciliación, no reenviar automáticamente. Registrar ID devuelto por Meta y estados mediante webhook autenticado. Actualizar lastContact cuando la API acepte el envío; distinguir aceptado de entregado. Limitar volumen y disponer de interruptor global apagado por defecto.
- Mantener reglas de acceso del módulo V8 intactas. Colección de envíos accesible solo por backend de confianza. Revisar costos de Meta, Firebase y Cloud Scheduler antes de habilitar facturación.
- No enviar hasta verificar número de negocio, titularidad, consentimiento, pruebas con número del equipo, plantillas y aprobación del responsable. No interpretar un teléfono en la ficha como autorización.

## Plantillas propuestas (sujetas a aprobación de Meta)
- cumpleaños: Hola {{1}}, ¡feliz cumpleaños! Te deseamos un día hermoso. Con cariño, Artist Medrano. Si preferís no recibir más mensajes, avisanos.
- mantenimiento: Hola {{1}}, queremos acompañarte con el próximo mantenimiento de tu cabello. ¿Te gustaría coordinar una visita? Artist Medrano. Si preferís no recibir más mensajes, avisanos.
- recuperación: Hola {{1}}, hace un tiempo que no nos vemos. Si te gustaría volver al salón, podemos ayudarte a elegir un turno. Artist Medrano. Si preferís no recibir más mensajes, avisanos.

## Referencias
- https://developers.facebook.com/documentation/business-messaging/whatsapp/overview
- https://firebase.google.com/docs/functions/schedule-functions
- https://firebase.google.com/docs/functions/config-env

## Limitaciones actuales
La detección se recalcula al abrir el módulo. No hay scheduler desplegado ni credenciales configuradas. Los cumpleaños y consentimientos se completan en la ficha, por separado de V8. Los intervalos de mantenimiento son comerciales orientativos, ajustables por clienta. Las diez pruebas de lógica no sustituyen pruebas de interfaz ni de Firebase real.

## Implementación preparada
Código en `firebase/loyalty-functions`: función programada `loyaltyDaily`, modelo de selección probado (11 casos) y configuración de despliegue independiente `firebase/firebase.loyalty.json`. No desplegada. La función registra solamente conteos en modo dry-run. Requiere configurar el secreto ARTIST_WHATSAPP_TOKEN antes del despliegue. No guardar el token en GitHub.

Desde una copia de la rama agenda-v1, en el directorio firebase:
```
cd loyalty-functions
npm install
cd ..
firebase functions:secrets:set ARTIST_WHATSAPP_TOKEN --project artist-medrano
firebase deploy --only functions:artist-loyalty --config firebase.loyalty.json --project artist-medrano
```
Comprobar primero facturación, permisos, proyecto y el plan de despliegue; estos comandos son instrucciones, no fueron ejecutados. Aplicar las reglas de agenda previamente desde Firebase Console, conservando las reglas existentes V8.

El documento privado `automation_private/loyalty` tiene mode (dry-run por defecto, test o live), dailyLimit (5 por defecto, máximo 20), graphVersion, phoneNumberId, language, templates (birthday, maintenance, inactive), allowedNumbers (números internacionales de prueba), templatesApproved y optOutReady. No establecer live hasta implementar y verificar gestión de bajas, coordinar con contactos manuales, probar entregas y obtener autorización. El modo test solo admite destinos autorizados explícitamente en allowedNumbers. Los registros ambiguos permanecen bloqueados para revisión; no se reintentan. La API aceptó un mensaje no significa entregado. El webhook de entrega y baja todavía no está implementado; no activar producción.

El envío automático usa el último teléfono de una visita finalizada o el teléfono de la ficha. Se limita a móviles argentinos. No se han enviado mensajes reales.