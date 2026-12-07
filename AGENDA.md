# Agenda inteligente V1 — Artist Medrano

- Producción propuesta: docs/agenda.html (rama agenda-v1).
- Demo local: docs/agenda-demo.html (main, solo datos ficticios).
- La V8 y sus colecciones no se modifican.

## Activación de agenda compartida

1. Revisar el cambio de firebase/firestore.rules en agenda-v1. Probar las reglas en Firebase Emulator antes de publicar. Mantener una copia de las reglas actuales de la consola: el archivo del repositorio podría no coincidir con las reglas efectivamente desplegadas.
2. Publicar únicamente después de revisión. Fusionar agenda-v1 con main para que GitHub Pages sirva docs/agenda.html.
3. En Firebase Console, Firestore Database, publicar las reglas revisadas. No copiar claves de servicio al navegador.
4. Cada dispositivo del equipo abre V8 en el mismo navegador que utilizará para la agenda. Luego abre agenda.html y copia su UID mostrado en el aviso.
5. En Firestore, el administrador crea un documento en agenda_members con ID igual a ese UID; campo active de tipo boolean true y campo name de tipo string con el nombre del integrante. No existe alta automática para agenda. Para revocar acceso, cambiar active a false. Si borra los datos del navegador, deberá habilitarse el nuevo UID.

## Datos
appointments enlaza client con el ID de clients. Nuevas clientas y turnos se guardan en un lote atómico. Cancelar cambia el estado, no borra el registro. Las vistas consultan la semana correspondiente y se actualizan con onSnapshot. Los turnos usan intervalos de 15 minutos y una duración de 15–480 minutos. El control de solapamientos usa cantidad de personas activas necesarias y una pausa editable dentro del trabajo, no cupos rígidos por servicio. Se propone 1 persona por turno y capacidad de 3 personas activas en total, ambos ajustables. El administrador configura `agenda_settings/capacity` con campo entero `workers` de 1 a 10 (si falta, se lee el antiguo `total` o se usa 3). Las pausas sugeridas son ejemplos de planificación, no instrucciones técnicas capilares. No se controla disponibilidad individual ni de equipamiento; el equipo confirma explícitamente cualquier coincidencia permitida. Los datos antiguos sin fases se consideran de atención continua. Verificar capacidad y tiempos reales antes de producción. Los horarios alternativos sugeridos se buscan hasta las 21 h, sin imponer ese cierre a los turnos manuales. Los datos previos sin duración y registro `agenda_days` requieren migración antes de editarlos. Los montos son ARS, opcionales si la seña fue abonada.

## Control simultáneo
Las operaciones de la aplicación compartida guardan el turno y el registro de ocupación `agenda_days/{fecha}` en una transacción Firestore; los intentos simultáneos sobre el mismo día se reintentan y comprueban la capacidad. Las reglas exigen consistencia básica de la reserva asociada, pero no recalculan toda la capacidad en servidor para clientes modificados. Para defensa frente a manipulación por un miembro autorizado, trasladar la lógica a un backend de confianza. Las reglas están preparadas en esta rama, no desplegadas ni comprobadas en emulador. La demo local no sincroniza dispositivos.

## Pruebas antes de uso real
- Crear clienta ficticia y turno; comprobar desde otro navegador habilitado.
- Seleccionar clienta existente sin duplicarla.
- Editar fecha y servicios, verificar otra semana, cancelar y mostrar cancelados.
- Verificar seña y origen, filtrado, fechas y comportamiento móvil.
- Comprobar que un UID no habilitado no puede leer ni escribir appointments.
- Comprobar que los diagnósticos V8 siguen operativos.

## Advertencia
Las reglas V8 existentes permiten autorregistro de dispositivos y por ello no protegen adecuadamente clients y diagnoses frente a visitantes ajenos. La agenda añade una lista de miembros independiente para restringir appointments, pero no corrige ese riesgo preexistente de V8. No usar datos reales en la demo. No se ha verificado el despliegue efectivo ni realizado una prueba de extremo a extremo con Firebase.

- Pruebas adicionales: solapamiento parcial, turnos consecutivos, servicios compatibles, cupo máximo, cancelación, edición, misma clienta, otro día, fracciones de 15 minutos, límite de medianoche y configuración por área. Ejecutar prueba de dos navegadores autorizados intentando ocupar el último cupo simultáneamente, confirmar que solo uno puede reservar.

## Control flexible por etapas
- Cada turno tiene `workers`, `pauseStart`, `pauseDuration` y duración total. Durante una pausa se considera libre el personal asignado; fuera de ella se contabiliza el personal requerido. Ajustar si algún trabajo necesita supervisión continua.
- Una coincidencia temporal con otro turno se muestra en amarillo y requiere confirmación; falta de personal o duplicado de clienta bloquea el guardado. La transacción vuelve a verificar el estado actualizado.
- Las pruebas unitarias de carga y confirmación pasaron; falta probar la interfaz en dispositivos y las transacciones con Firebase activo. No se han desplegado reglas de producción.
