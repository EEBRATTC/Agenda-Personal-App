# Guía de uso de V0.1

## Abrir la agenda

Desde la carpeta del proyecto, ejecuta `npm ci` si faltan dependencias y después `npm run dev`. Abre la dirección indicada por Vite. Para mantener visibles los mismos datos, usa el mismo navegador, perfil y dirección cada vez. Pulsa Ctrl+C en PowerShell para cerrar el servidor.

## Planificar y registrar

1. En **Mi día**, selecciona una fecha, escribe el título y pulsa Enter o **Añadir**. En **Todas las actividades**, la creación rápida deja la tarea sin fecha.
2. Abre el **Formulario completo** para elegir tarea, evento o bloque. Puedes indicar horario, prioridad, categoría, subtareas y recordatorios. El plazo límite se conserva al cambiar la fecha planificada.
3. Cambia entre **Lista**, **Horario** y **Prioridad**. La vista seleccionada queda guardada. En **Calendario** puedes alternar Mes y Semana.
4. Marca la casilla para completar. Usa el menú **Acciones** para pausar, cancelar, duplicar, registrar tiempo o enviar a la papelera. El historial conserva las completadas y canceladas. En la papelera puedes restaurar durante 30 días.
5. Inicia el cronómetro desde una actividad abierta. Si existe otro, la agenda pide confirmar si debe pausarlo. **Pausar** guarda el tramo, **Finalizar** guarda el tramo y deja la actividad pendiente. Para cerrar como completada usa su casilla. Desde **Registros de tiempo** puedes añadir o corregir minutos manuales.

## Avisos y respaldo

Los recordatorios aparecen con la agenda abierta. Si la actividad carece de hora, el aviso se calcula desde las 09:00 de su fecha planificada. Puedes confirmarlo o posponerlo 10 minutos. Estas acciones dejan intacta la fecha de la actividad y su estado.

En **Configuración**, selecciona **Exportar respaldo** y guarda el JSON en una ubicación privada. Para restaurar, elige un archivo, revisa versión y cantidades y confirma. La opción **Descargar copia anterior** permite rescatar la agenda que había justo antes de la última restauración. Si el proceso falla, revisa el mensaje y conserva tu archivo original.

## Preferencias

Puedes ajustar zona horaria, formato de reloj, vista y tratamiento de pendientes. **Conservar** deja la planificación intacta. **Mover** lleva al día actual las actividades abiertas de jornadas pasadas. **Preguntarme** muestra la elección en Mi día. El calendario de cada actividad y su plazo siguen separados. En móvil, **Más** da acceso a las secciones secundarias.
