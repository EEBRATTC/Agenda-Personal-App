# Propuesta de colaboración para la fase conectada

Pendiente de revisión antes de diseñar migraciones de Supabase. La versión local sigue funcionando sin cuentas.

## Una jornada compartida

Ana invita a Luis al espacio «Taller». Ambos ven el horario común del viernes. Ana reserva una sala de 10 a 11 como evento compartido, y propone a Ana y Luis preparar materiales antes de las 9. Luis acepta la asignación, marca su preparación como terminada y responde «asistirá» al evento. Ana todavía tiene su propia preparación pendiente. Si Luis rechaza otra propuesta, queda registrada su respuesta y su agenda privada conserva su planificación. Ninguno puede consultar los compromisos privados que el otro haya creado fuera del grupo.

## Propiedad, permisos y cambios

| Actor | Operaciones propuestas |
| --- | --- |
| Propietario del espacio | Invitar, revocar membresías, transferir propiedad y cancelar actividades del grupo. |
| Coordinador | Crear eventos compartidos, editar o reprogramar actividades comunes y proponer asignaciones a uno o varios miembros. |
| Miembro | Consultar día y horario comunes, proponer actividades y aceptar o rechazar su propia asignación. Solo cambia su progreso, asistencia y avisos. |

Una asignación requiere aceptación individual para aparecer en la vista personal. Un evento compartido aparece en la agenda común, admite asistentes y no implica una obligación individual. Los cambios de hora, participantes y cancelación dejan autor, fecha y revisión visibles en el espacio. Ante una reprogramación significativa se solicita reconfirmación y se conserva la respuesta anterior en el historial.

## Modelo conceptual y aislamiento

Cuenta → agenda privada. Espacio → membresía con rol. Actividad compartida → espacio. Participación por actividad y cuenta → respuesta a la propuesta, cumplimiento y, por separado, asistencia (por confirmar, asistirá, no asistirá). Un aviso pertenece al participante. Confirmarlo en un dispositivo actualizaría el mismo identificador en los demás dispositivos de esa cuenta. El evento, el progreso de otros participantes y sus avisos siguen independientes.

La autorización debe comprobarse en el servidor por cuenta, espacio y operación, también para suscripciones y adjuntos futuros. La vista común muestra únicamente información compartida expresamente. Al salir del grupo se revoca el acceso y se invalidan las copias compartidas locales. Las anotaciones privadas permanecen con la persona. Para escrituras concurrentes se propone comparar una revisión y mostrar el conflicto antes de sobrescribir.

## Pruebas y decisiones abiertas

Probar con dos miembros y una tercera cuenta ajena: lectura de agendas privadas, acceso por identificador directo, propuesta rechazada, edición cruzada de progreso, respuesta de asistencia independiente, confirmación del aviso desde dos dispositivos y revocación durante una sesión. Resolver retención tras la baja, quién puede crear espacios, vencimiento de invitaciones, reconfirmación y política offline antes de implementar servicios.
