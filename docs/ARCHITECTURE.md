# Arquitectura del frontend

## Organización de V0.1

```text
src/
  main.tsx
  app/          Composición, rutas hash, estado y persistencia en React
  pages/        Vistas de jornada y referencia visual histórica
  features/     Actividades, calendario, tiempo, avisos y configuración
  domain/       Modelos y reglas de negocio
  data/         IndexedDB y respaldo
  shared/       Componentes genéricos y tema
tests/
  domain.test.ts
  browser/agenda.spec.ts
```

`main.tsx` monta React con StrictMode. `App` elige la sección y compone las funciones de la agenda. Las rutas hash usan el historial nativo y funcionan con enlaces directos en un sitio estático. `MyDayPage` calcula la agrupación de las actividades de la jornada y muestra el progreso. `SetupPage` queda como referencia de CODEX-004.

`useAgenda` traduce resultados asíncronos en estado de React. Los controles llaman a operaciones de dominio a través de este hook, el repositorio aplica el cambio en IndexedDB y el hook actualiza la interfaz cuando finaliza la transacción. La capa de datos importa el modelo. El dominio puede ejecutarse fuera de React y de IndexedDB.

La dirección de dependencias va de composición y UI hacia dominio, datos y componentes compartidos. Los tipos que las vistas reciben desde la composición se importan mediante `import type`. Los componentes de `shared` desconocen las reglas de actividades. Los colores y el foco se declaran en el [sistema de diseño](DESIGN_SYSTEM.md).

## Reglas que comparten todas las vistas

- Estado pendiente, en progreso o pausada permite pasar a los demás estados. Completar o cancelar registra un instante. Reabrir vuelve a pendiente y limpia el instante de cierre. El formulario también permite corregir el estado de forma explícita.
- La papelera usa una fecha de eliminación independiente del estado. Completar, cancelar y enviar a papelera detienen el cronómetro asociado. Pausar acumula el tramo. Finalizar acumula el tramo y deja pendiente la actividad para que completar sea una acción separada.
- Solo hay un cronómetro activo. Cambiar de actividad requiere confirmar el reemplazo del cronómetro observado. Una comprobación en la transacción protege de cambios entre pestañas.
- El porcentaje es el número de actividades completadas planificadas para el día seleccionado dividido por todas las planificadas para ese día, excluyendo canceladas y eliminadas. Un día vacío muestra 0 %. El tiempo se reparte por medianoche en la zona configurada. El indicador de vencimiento cuenta los plazos incumplidos en las actividades abiertas.
- Reprogramar conserva el plazo y recalcula recordatorios asociados. En modo Mover, los días transcurridos se resuelven una vez hacia el día disponible actual. Mantener conserva la planificación. Preguntar ofrece mover o conservar desde Mi día.
- Una actividad simultánea aparece como un bloque separado en la misma hora. El formulario señala coincidencias entre eventos y bloques y permite guardar.

## Convenciones y verificación

Mantener nombres de componente en PascalCase, carpetas en minúsculas e importaciones relativas. Evitar dependencias circulares y mantener los valores de fechas, plazos y reloj separados. Al incorporar una capacidad nueva, situar primero su regla en dominio y después conectarla a la interfaz. Consultar [datos](DATABASE.md) antes de cambiar el esquema y [QA](QA.md) antes de validar persistencia.

## V0.1.1

El dominio separa las reglas de planificación y vínculos en `planning.ts`, los instantes de aviso en `noticeTime.ts` y el ciclo de las series en `routines.ts`. Los formularios de actividad y recordatorio comparten la previsualización. Mi día, Horario, Eventos y Minimalista consultan la misma colección. El repositorio sigue aplicando cambios sobre la versión vigente de IndexedDB. La [propuesta de colaboración](COLLABORATION_PROPOSAL.md) pertenece al diseño de la fase conectada.

## V0.1.2

La vista, la fecha seleccionada y los filtros de la colección se guardan en `sessionStorage` de cada pestaña y sobreviven a su recarga. La vista predeterminada, las actividades, los avisos y los tiempos se guardan en IndexedDB. Después de una escritura, `BroadcastChannel` indica a las otras pestañas que vuelvan a leer los datos. Una futura sincronización entre dispositivos deberá operar sobre los datos de agenda y las preferencias explícitas. El estado de navegación y las entregas por dispositivo conservarán su ámbito propio.

`intervals.ts` calcula el intervalo y distribuye los solapes en carriles reutilizables. El instante de fin queda fuera del intervalo. Por ejemplo, una actividad que termina a las 17:00 libera su carril para la que comienza a esa hora. Cada jornada muestra el tramo que le corresponde y el progreso se cuenta en la fecha inicial.

`timeRecords.ts` aplica correcciones y eliminaciones a registros finalizados por identificador y comprueba que el registro siga tal como lo vio el usuario. El aviso emergente reclama cada vencimiento en una transacción de IndexedDB antes de intentar audio o notificación. Una interrupción entre la reclamación y la presentación puede impedir la señal. El aviso pendiente sigue disponible en Recordatorios.
## V0.1.3 · recorridos y consistencia

El dominio recorta los intervalos a la jornada y los ordena por inicio, creación, fin e identificador. Para cada intervalo busca el primer carril cuyo fin sea anterior o igual al inicio. Si todos están ocupados abre uno más. Al alcanzar el fin máximo del grupo comienza otro grupo. La búsqueda recorre como máximo los carriles simultáneos por actividad. Timeline convierte las diferencias de instantes en posiciones y alturas sobre el eje. La lista inferior conserva las acciones, incluso para intervalos diminutos. La agrupación solo existe en la presentación.

Bulk conserva las actividades observadas al seleccionarlas. applyBatch vuelve a comprobar su identidad, contenido y ubicación en una transacción de IndexedDB y ejecuta las mismas reglas de papelera, restauración y purga que una acción individual. Una excepción aborta el conjunto. Si se purga un bloque, las tareas vinculadas conservan su existencia y pierden el vínculo obsoleto. Las ocurrencias purgadas se marcan como omitidas.

## V0.1.4 · captura independiente

- Lista rápida (#lista) y Notas (#notas) son vistas separadas. Cada una mantiene filtros y borrador en React. La navegación se elige por pestaña. El editor compartido distingue los campos y comandos de cada tipo.
- En src/domain/entries.ts, saveQuick y resolveQuick gestionan la lista. saveNote valida texto y asigna la categoría dentro de la misma operación. changeEntry controla papelera, restauración y eliminación. Las vistas de agenda siguen consultando activities.
- La acción de escritura lee la versión vigente dentro de una transacción de IndexedDB. Si otra pestaña ya cambió la entidad, se rechaza la edición antigua. El mecanismo existente de actualización entre pestañas propaga datos sin cambiar la ruta.
- ClockField conserva la escritura parcial local y normaliza la hora mediante normalizeHour. Las reglas del plazo (dueState) y del fin previsto (planEnded) se evalúan de forma independiente.

## V0.2.0 · ejecución instalada

El [complemento de compilación](PWA.md) crea el trabajador desde una lista cerrada de recursos. src/app/pwa.ts mantiene las señales de instalación y actualización fuera del ciclo de montaje de React. Installation.tsx las presenta en Configuración. navigation.ts lee la sección de inicio si falta un fragmento explícito. Las vistas y filtros siguen siendo independientes entre pestañas. El trabajador no abre la base de datos ni procesa avisos.
