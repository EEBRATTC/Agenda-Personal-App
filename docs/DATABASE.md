# Datos locales de Agenda Eduardo

La aplicación abre IndexedDB con nombre `agenda-eduardo`, esquema 1 y un almacén `agenda`. Las claves `current` y `recovery` contienen la agenda actual y la copia inmediatamente anterior a la última restauración. El navegador aísla la base por origen y perfil. Usar siempre la misma combinación de protocolo, host y puerto para acceder a los mismos datos.

## Modelo

| Entidad | Campos y relaciones |
| --- | --- |
| Actividad | UUID, tipo tarea/evento/bloque, título, descripción, estado, prioridad, categoría opcional, fecha planificada, horario, plazo independiente, duración estimada y marcas de creación, edición, cierre y papelera. |
| Categoría | UUID, nombre y color semántico. La actividad conserva una referencia opcional. Eliminar una categoría limpia la referencia. |
| Subtarea | UUID, título y marca de cumplimiento. Pertenece a una actividad. |
| Aviso | UUID, anticipación, importancia, instante de confirmación y nuevo instante al posponer. Se calcula desde la planificación. |
| Registro de tiempo | UUID. Una sesión del cronómetro tiene instantes de inicio y fin. Un registro manual tiene fecha de calendario y minutos. |
| Cronómetro | Referencia a la actividad e instante de inicio. Solo hay uno activo por agenda. |
| Preferencias | Vista, regla de pendientes, formato horario, zona IANA y visibilidad de recordatorios. |

Las fechas sin hora se guardan como `AAAA-MM-DD`. Las horas son `HH:mm`. Los instantes son milisegundos de Unix. En saltos de horario de verano se elige el primer instante en una hora repetida y se avanza por la duración del salto en una hora inexistente.

## Escrituras y versiones

`IndexedAgenda.update` abre una transacción de lectura y escritura. Lee el estado vigente, aplica una operación síncrona y guarda en la misma transacción. Solo se confirma éxito cuando la transacción termina. Reloj, borrado lógico, restauración y sustitución de un respaldo usan este mecanismo. La interfaz refresca por BroadcastChannel y al recuperar el foco. La edición de una actividad compara una copia de la versión abierta para evitar sobrescribir cambios de otra pestaña.

El esquema 1 crea el almacén desde versión 0. Cuando cambie el formato, agregar migraciones incrementales en `onupgradeneeded`, conservar los registros previos y probar con copias. El formato JSON tiene una versión independiente. Zod valida estructura, UUID, relaciones, estados, fechas y solapamientos. La importación guarda una copia anterior antes de sustituir la agenda, dentro de la misma transacción. La recuperación anterior puede descargarse y restaurarse como JSON.

## Retención y límites

La papelera conserva actividades durante 30 períodos de 24 horas desde el borrado. Al sincronizar la jornada local, la aplicación purga las expiradas. La confirmación explícita permite eliminar antes un único registro. Un borrado de datos del navegador, cambio de perfil u origen puede dejar inaccesible la base. Conviene exportar JSON con regularidad y proteger los archivos, ya que contienen datos sin cifrado propio de la aplicación.

En una etapa conectada, habrá que dividir estas entidades en tablas, aplicar propiedad y RLS y diseñar la importación de agendas existentes. Los UUID pueden conservarse. El contrato de repositorio separa IndexedDB de React. El manejo de concurrencia entre equipos requerirá un diseño específico.
