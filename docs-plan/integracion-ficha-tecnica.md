# Integración de ficha maestra

Estado: diseño pendiente de implementación y validación; no desplegar con datos reales todavía.

## Fuente única
- Reutilizar `clients/{id}` de V8. No crear otra clienta al abrir un turno.
- Mantener `diagnoses` como evaluaciones independientes relacionadas por `client`.
- Agenda: `appointments` usa el mismo identificador `client`; su acceso ya está previsto mediante `agenda_members`.
- Incorporar `technical_visits` como registro de trabajos efectuados, con `client`, `appointment` opcional, fecha, servicios realmente realizados, profesional, productos (tipo, marca, línea opcional, identificación/tono, cantidad y unidad), tratamiento, observaciones, precio en centavos ARS y auditoría. No sobrescribir visitas anteriores.
- Una cita vinculada puede tener una única visita técnica finalizada, con idempotencia mediante identificador determinista de la cita. Visitas sin cita: ID independiente.
- Recuperar última fórmula como borrador editable; nunca alterar la anterior.

## Flujo
Desde el turno: abrir ficha por ID, mostrar diagnóstico/historial, precargar fecha y servicios, permitir corregir los servicios realizados, guardar visita y finalizar turno de forma atómica. El recordatorio debe basarse en servicios realizados; no duplicar el evento de visita. Mantener el motor existente para turnos históricos sin ficha técnica. Cumpleaños y preferencias permanecen en los datos existentes. Intervalos: color 30, mechas y corte 60, tratamiento y estética 15/30, decoloración 30/45, otros servicios manuales.
 
## Seguridad y despliegue
Las reglas del repositorio actualmente no contemplan las colecciones de agenda ni de ficha técnica; verificar reglas efectivamente desplegadas sin sustituirlas a ciegas. V8 permite autoalta anónima en las reglas revisadas: antes de datos reales, restringir el alta de dispositivos a personal autorizado y conservar acceso de usuarios legítimos. No poner datos de clientas o credenciales privadas en GitHub. Preparar reglas con acceso por personal autorizado, validación de relaciones y auditoría. No habilitar WhatsApp ni inventario en esta etapa; conservar cantidades estructuradas para stock futuro.

## Pruebas de aceptación
1. Clienta existente visible desde agenda y diagnóstico con mismo ID.
2. Dos servicios en una visita, dos recordatorios si corresponden, sin duplicados.
3. Guardado confirmado y persistencia tras recarga en dos dispositivos autorizados.
4. Reintento de guardado no duplica visita ni cobro.
5. Fórmula recuperada editable sin alterar historial anterior.
6. Usuario no autorizado no puede consultar datos ni crear visitas.
7. Diagnósticos existentes intactos, agenda de prueba separada de producción.
