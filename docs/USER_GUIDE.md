# Guía de uso de V0.1.2

## Abrir la agenda

Desde la carpeta del proyecto, ejecuta `npm ci` si faltan dependencias y después `npm run dev`. Abre la dirección indicada por Vite. Para mantener visibles los mismos datos, usa el mismo navegador, perfil y dirección cada vez. Pulsa Ctrl+C en PowerShell para cerrar el servidor.

## Planificar y registrar

1. En **Mi día**, selecciona una fecha, escribe el título y pulsa Enter o **Añadir**. En **Todas las actividades**, la creación rápida deja la tarea sin fecha.
2. Abre el **Formulario completo** para elegir tarea, evento o bloque. Puedes indicar horario, prioridad, categoría, subtareas y recordatorios. El plazo límite se conserva al cambiar la fecha planificada.
3. Cambia entre **Lista**, **Horario** y **Prioridad**. La vista seleccionada queda guardada. En **Calendario** puedes alternar Mes y Semana.
4. Marca la casilla para completar. Usa el menú **Acciones** para pausar, cancelar, duplicar, registrar tiempo o enviar a la papelera. El historial conserva las completadas y canceladas. En la papelera puedes restaurar durante 30 días.
5. Inicia el cronómetro desde una actividad abierta. Si existe otro, la agenda pide confirmar si debe pausarlo. **Pausar** guarda el tramo, **Finalizar** guarda el tramo y deja la actividad pendiente. Para cerrar como completada usa su casilla. Desde **Registros de tiempo** puedes añadir o corregir minutos manuales.

## Avisos y respaldo

Los recordatorios aparecen con la agenda abierta. El aviso de inicio utiliza la hora planificada o la referencia guardada con el aviso. La preferencia inicial es 09:00. Puedes confirmarlo o posponerlo 10 minutos. Estas acciones dejan intacta la fecha de la actividad y su estado.

En **Configuración**, selecciona **Exportar respaldo** y guarda el JSON en una ubicación privada. Para restaurar, elige un archivo, revisa versión y cantidades y confirma. La opción **Descargar copia anterior** permite rescatar la agenda que había justo antes de la última restauración. Si el proceso falla, revisa el mensaje y conserva tu archivo original.

## Preferencias

Puedes ajustar zona horaria, formato de reloj, vista y tratamiento de pendientes. **Conservar** deja la planificación intacta. **Mover** lleva al día actual las actividades puntuales abiertas de jornadas pasadas cuyo plazo lo permite. **Preguntarme** muestra la elección en Mi día. El calendario de cada actividad y su plazo siguen separados. En móvil, **Más** da acceso a las secciones secundarias.

## Organizar una jornada

- **Tarea** permite trabajar sin fecha y marcar subtareas desde la fila. Marcar todos los pasos conserva la casilla principal independiente. La franja izquierda expresa prioridad y la etiqueta identifica la categoría. Puedes crear categorías durante la edición.
- **Evento** requiere fecha. En Eventos encontrarás los que siguen abiertos desde hoy. **Bloque de tiempo** reserva un intervalo o el día entero. En Horario, elige una franja, crea el bloque y vincula una tarea de esa jornada o créala desde el bloque. Puedes corregir su horario o desvincularla si cambia de día.
- Dos actividades con título, tipo, fecha y horario coincidentes se distinguen por un número junto al título. Cada una conserva su propio registro.
- **Fecha planificada** sitúa la actividad en la jornada. **Fecha límite** indica hasta cuándo entregar. Sin hora límite, el plazo incluye el día completo. La aplicación pide confirmación antes de reprogramar más allá de un plazo ya vencido. El progreso se calcula por planificación. «Completadas este día» permite revisar cierres de tareas planificadas para otra fecha.
- **Tiempo registrado** suma sesiones reales y registros manuales. Para reconocer media hora trabajada abre Acciones → Registros de tiempo e introduce 30 minutos para esa fecha.
- En **Recordatorios**, crea un aviso independiente con su propio mensaje o selecciona una actividad. Un aviso de límite con plazo a las 18:00 y anticipación de 30 minutos se muestra a las 17:30 en la zona de la agenda. Si el plazo solo tiene fecha, elige una hora para ese aviso. Puedes confirmar o posponer sin cambiar la tarea.
- En el formulario de tarea, **Repetir diariamente** usa la fecha planificada como primer día. El fin opcional es inclusivo. «Leer» el lunes y el martes ofrece dos casillas independientes. Puedes cambiar una ocurrencia o elegir **Desde este día en adelante**. Para detener la serie selecciona ese alcance y desmarca la repetición. Los días anteriores y las excepciones trabajadas se conservan.
- En **Configuración → Modo de agenda**, Minimalista reduce Mi día a una lista con fecha, captura, estados y plazos. Para recuperar el resumen y la vista seleccionada, elige Completo. Los avisos importantes siguen disponibles en ambos modos.

## Novedades de V0.1.2

- En el formulario, la barra inferior conserva Guardar actividad y Cerrar formulario mientras recorres los campos. Si hay cambios, X, Escape y Cerrar formulario abren la misma confirmación. Continuar edición vuelve al borrador.
- Para un turno nocturno, indica la fecha planificada y la fecha de fin prevista. Un turno de 23:50 a 00:51 del día siguiente dura 61 minutos. Consulta ambos días en Horario. Los carriles identifican actividades simultáneas y las tareas vinculadas siguen dentro del bloque.
- El selector de estado de la fila permite completar, pausar, cancelar o reabrir. Marcar En progreso conserva la elección independiente de iniciar el cronómetro.
- En Registros de tiempo puedes indicar horas, minutos y segundos y, opcionalmente, el inicio del trabajo. Eliminar registro pide confirmación incluso para un tramo de cronómetro ya finalizado. Un cronómetro activo conserva sus acciones de pausa y finalización.
- Configuración → Señales de recordatorios permite probar el sonido y solicitar permiso de notificaciones. Con la agenda abierta un aviso vencido aparece sobre la sección actual. Puedes ocultar el cartel y volver a Recordatorios para confirmar o posponer. La reproducción depende del permiso de audio de la pestaña, la salida del dispositivo y su volumen.
- Configuración → Preguntarme permite mover una selección y conservar las demás actividades. Revisa los recuentos antes de aplicar. Los plazos vencidos requieren confirmación. La agenda recuerda las decisiones del día y conserva las fechas de las rutinas omitidas.
- Lista, Horario y Prioridad se eligen por pestaña. Configuración conserva la vista predeterminada para nuevas pestañas. Puedes consultar fechas y filtros distintos mientras los cambios de actividades se comparten.
## V0.1.3

- En Horario, lee la hora inicial en la parte superior y la final en la inferior. Desplaza el eje cuando hay muchos carriles. Pulsa una franja para editar o usa Detalle y acciones para acceder a los intervalos breves y las tareas vinculadas.
- Horario previsto finalizado indica que pasó el fin del plan. Plazo vencido indica que pasó el límite. Para dejar constancia de la finalización real, marca la actividad como completada.
- En Configuración elige 12 o 24 horas. Escribe horas y minutos con dos puntos. En 12 horas selecciona a. m. para medianoche y p. m. para mediodía. Usa × para quitar una hora. Revisa las dependencias antes de confirmar.
- En Registros de tiempo escribe 75 en segundos o 90 en minutos. Revisa la duración normalizada y el reparto diario antes de guardar.
- En Señales de recordatorios selecciona el sonido, ajusta el volumen y pulsa Probar sonido. El permiso del sistema se controla aparte. Mantén la agenda abierta y habilita audio con una interacción.
- En Todas las actividades filtra antes de pulsar Seleccionar varias. Comprueba los títulos y el recuento. En Papelera abre Ver detalle antes de restaurar o eliminar definitivamente. El periodo de recuperación sigue siendo de 30 días.
- Si Brave informa de un fallo, anota el mensaje, el origen sin parámetros, versión del navegador, hora y número de pestañas. Cierra las demás pestañas de la agenda y pulsa Reintentar una vez. Anota si cambia la fase. Conserva el almacenamiento original. Comparte únicamente el diagnóstico sin títulos, respaldos ni contenido del perfil.

## V0.1.4

### Fechas y horas

Inicio planificado sitúa el trabajo en la agenda. Fin previsto admite otra jornada si se indica expresamente. Duración estimada expresa minutos de esfuerzo. Solo Plazo de entrega determina el vencimiento. Sin hora límite se dispone de todo el día. Si terminó el horario y el plazo sigue vigente, aún puedes entregar a tiempo. Marca la finalización real cuando corresponda.

Escribe 1 y sal del campo para completar los minutos en cero. En formato de 12 horas, 12 a. m. es medianoche, 12 p. m. es mediodía y 3:30 p. m. equivale a 15:30. Corrige minutos incompletos antes de guardar.

### Lista rápida

Abre Lista rápida en la barra lateral o en Más. Escribe un título y pulsa Enter o Añadir. Los nuevos elementos aparecen al final. Editar permite añadir descripción y referencia informativa. La creación se muestra debajo del título según la zona y el formato configurados. Marcar la casilla registra el cumplimiento y tacha el título. Desmarcar vuelve a pendiente y retira la marca de cumplimiento. La creación y la posición se conservan. Usa la búsqueda y el selector para limitar la vista.

### Notas

En Notas pulsa Nueva nota y escribe el contenido. Puedes dejar el título vacío, elegir una categoría propia de Notas o crear una al guardar. Pulsa Guardar nota. Si sales con cambios, elige continuar o descartar. Busca palabras del título o contenido y filtra por categoría.

Ambos módulos usan Papelera durante 30 días. Al restaurar se conserva la identidad. La eliminación definitiva requiere confirmación. Los respaldos incluyen notas y pendientes, así que guárdalos en privado. Importar sustituye el conjunto completo. Un archivo antiguo sin estos módulos los deja vacíos. Exporta antes de importar y revisa la vista previa. La copia anterior corresponde a la última restauración.

### Diagnóstico en Brave

Si aparece un error, anota fase, tipo, versiones de esquema, hora, versión de Brave, número de pestañas y origen (protocolo, host y puerto). Cierra otras pestañas de la agenda y pulsa Reintentar. Anota el segundo resultado. Si persiste, conserva el perfil y la base. Evita borrar almacenamiento o importar encima. Si sabes usar las herramientas del navegador, consulta únicamente versión y nombres de almacenes en Aplicación → IndexedDB. Comparte el diagnóstico sin valores, nombres personales ni respaldos.

## V0.2.0 · uso diario

Consulta la [guía de instalación y traslado](INSTALLATION.md) antes de cambiar de puerto. En Configuración → Instalación e inicio puedes elegir una de cinco secciones o la última utilizada. La dirección directa a una sección tiene prioridad. Comprueba Disponible sin conexión antes de detener la previsualización. Guarda los borradores antes de actualizar. Revisa las [limitaciones de los avisos y el almacenamiento](OFFLINE.md).
