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
