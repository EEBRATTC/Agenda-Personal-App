# Datos locales de Agenda Eduardo

La aplicación abre IndexedDB con nombre `agenda-eduardo`, esquema 4 y los almacenes `agenda` y `deliveries`. Las claves `current` y `recovery` contienen la agenda actual y la copia inmediatamente anterior a la última restauración. El navegador aísla la base por origen y perfil. Usar siempre la misma combinación de protocolo, host y puerto para acceder a los mismos datos.

## Modelo

| Entidad | Campos y relaciones |
| --- | --- |
| Lista rápida | quickItems guarda UUID, título, descripción, referenceDate opcional y completedAt. Un valor nulo indica pendiente. |
| Nota | notes guarda UUID, título opcional, texto obligatorio y categoryId opcional que referencia noteCategories. |
| Categoría de nota | noteCategories contiene UUID y nombre. Su espacio de clasificación es independiente de las actividades. |
| Actividad | UUID, tipo tarea/evento/bloque, título, descripción, estado, prioridad, categoría opcional, fecha planificada, horario, plazo independiente, duración estimada y marcas de creación, edición, cierre y papelera. |
| Categoría | UUID, nombre y color semántico. La actividad conserva una referencia opcional. Eliminar una categoría limpia la referencia. |
| Subtarea | UUID, título y marca de cumplimiento. Pertenece a una actividad. |
| Aviso | UUID, importancia, confirmación y posposición. Un aviso vinculado usa anticipación respecto al inicio o al plazo. Un aviso independiente tiene mensaje, fecha y hora propios. |
| Registro de tiempo | UUID. Una sesión del cronómetro tiene instantes de inicio y fin. Un registro manual tiene fecha, duración en segundos e inicio opcional. Las entradas antiguas pueden expresar la duración en minutos. |
| Cronómetro | Referencia a la actividad e instante de inicio. Solo hay uno activo por agenda. |
| Preferencias | Vista predeterminada, modo de agenda, regla de pendientes, formato horario, zona IANA y opciones de recordatorios, sonido y notificaciones. |

Las fechas sin hora se guardan como `AAAA-MM-DD`. Las horas son `HH:mm`. Los instantes son milisegundos de Unix. En saltos de horario de verano se elige el primer instante en una hora repetida y se avanza por la duración del salto en una hora inexistente.

## Escrituras y versiones

`IndexedAgenda.update` abre una transacción de lectura y escritura. Lee el estado vigente, aplica una operación síncrona y guarda en la misma transacción. Solo se confirma éxito cuando la transacción termina. Reloj, borrado lógico, restauración y sustitución de un respaldo usan este mecanismo. La interfaz refresca por BroadcastChannel y al recuperar el foco. La edición de una actividad compara una copia de la versión abierta para evitar sobrescribir cambios de otra pestaña.

El esquema 1 crea el almacén desde versión 0. Cuando cambie el formato, agregar migraciones incrementales en `onupgradeneeded`, conservar los registros previos y probar con copias. El formato JSON tiene una versión independiente. Zod valida estructura, UUID, relaciones, estados, fechas y solapamientos. La importación guarda una copia anterior antes de sustituir la agenda, dentro de la misma transacción. La recuperación anterior puede descargarse y restaurarse como JSON.

## Retención y límites

La papelera conserva actividades durante 30 períodos de 24 horas desde el borrado. Al sincronizar la jornada local, la aplicación purga las expiradas. La confirmación explícita permite eliminar antes un único registro. Un borrado de datos del navegador, cambio de perfil u origen puede dejar inaccesible la base. Conviene exportar JSON con regularidad y proteger los archivos, ya que contienen datos sin cifrado propio de la aplicación.

En una etapa conectada, habrá que dividir estas entidades en tablas, aplicar propiedad y RLS y diseñar la importación de agendas existentes. Los UUID pueden conservarse. El contrato de repositorio separa IndexedDB de React. El manejo de concurrencia entre equipos requerirá un diseño específico.

## Formato local 2 · V0.1.1

Al abrir una base V0.1, la transacción de actualización valida y convierte juntas las claves existentes current y recovery. Un fallo aborta la actualización. Las pestañas de versión 1 cierran la conexión durante el cambio de versión; el navegador rechaza reabrir la base actualizada con una versión inferior. Cierra las pestañas antiguas y recarga ante un aviso de versión.

V0.1.1 exportaba respaldos de formato 2 e importaba también formato 1. Para campos ausentes en V0.1, el lector asigna modo completo, hora 09:00 y colecciones vacías. Admite bloques antiguos incompletos y comprueba las reglas de planificación al crear o editar actividades. El respaldo incluye el cronómetro, los avisos independientes, su confirmación, los vínculos, las series, la presentación y las excepciones de repetición.

Una tarea puede referirse a un bloque por UUID. Una serie conserva plantilla, inicio, fin inclusivo y fechas omitidas. Cada ocurrencia materializada identifica su serie y su fecha original además de tener UUID propio. Reprogramarla conserva esa identidad. Al purgar una ocurrencia se reserva su fecha para impedir su regeneración. La generación de una ventana de días ocurre en una transacción que vuelve a consultar las ocurrencias existentes. Las subtareas y avisos reciben identidades propias en cada jornada.

## V0.1.2 · esquema 3 y respaldo 3

La actualización crea deliveries y valida current y recovery en la transacción de cambio de versión. Un error de conversión revierte la transacción completa. La aplicación distingue conexión bloqueante, versión superior, formato inválido, permisos y errores de almacenamiento. Si una apertura bloqueada se completa después de haber mostrado el error, cierra su conexión para permitir un reintento limpio.

La planificación guarda endDate opcional. Una ausencia significa que el fin está en la fecha inicial. Los intervalos incluyen el inicio y excluyen el instante final. Las rutinas y reprogramaciones desplazan el fin el mismo número de días que el inicio. El progreso sigue contando por la fecha planificada original del registro en esa jornada.

El trabajo con hora de inicio se distribuye por las medianoches de la zona de la agenda. Para cada recordatorio, `deliveries` registra el último vencimiento cuya emisión reclamó una pestaña. La confirmación del usuario se guarda por separado. El registro de entregas pertenece al navegador y queda fuera de la exportación. V0.1.2 exporta formato 3 y sigue admitiendo los respaldos de formatos 1 y 2.
## V0.1.3 · compatibilidad y apertura

Se conserva la versión 3 de IndexedDB y JSON. Las preferencias opcionales tone y volume complementan sound y browserNotices. Una agenda anterior con sonido activo utiliza estándar al 75 %. El formulario convierte los componentes de duración en un total de segundos. La partición por jornada es una proyección sobre un único registro.

La apertura admite un almacén deliveries ya presente durante la migración. La comprobación de esquema identifica almacenes faltantes. La migración conserva el primer fallo de lectura, validación o escritura cuando el aborto cancela peticiones secundarias. Un AbortError de apertura anterior al cambio de versión admite un reintento. Las transacciones de escritura requieren una acción explícita para repetirlas. La validación del estado vigente conserva el orden de propiedades del objeto leído para que las comparaciones de edición concurrente sigan siendo estables.

## V0.1.4 · esquema y respaldo 4

Al actualizar se validan current y recovery en la misma transacción. Las tres colecciones nuevas se inicializan vacías cuando faltan en versiones anteriores. Se conservan las existentes. Un fallo de esquema, validación o escritura aborta el cambio de versión. Las conexiones se cierran ante versionchange. Si se aborta una lectura, el siguiente intento abre otra conexión.

La exportación JSON 4 incluye las tres colecciones, también sus elementos en papelera. La lectura del formato 4 exige su presencia y comprueba UUID y referencias de categoría. Se aceptan archivos 1 a 3. La restauración reemplaza el conjunto tras confirmación y conserva el anterior en recovery.

Las entradas guardan createdAt, updatedAt y deletedAt en milisegundos desde la época Unix, con null para la eliminación ausente. completedAt usa la misma unidad. La zona y el reloj solo afectan a la presentación. referenceDate representa un día de calendario sin hora ni efecto sobre los plazos. Restaurar antes de 30 días elimina la marca de borrado sin reconstruir el objeto.

## V0.2.0 · origen y persistencia

Se conservan IndexedDB 4 y JSON 4. La aplicación instalada debe abrirse en el origen y perfil elegidos. La selección de inicio y la última sección se almacenan como preferencias de interfaz en localStorage. La caché contiene exclusivamente recursos públicos de la compilación. No existe copia en la nube. Ver [traslado y recuperación](INSTALLATION.md).
