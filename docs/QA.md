# Verificación local de Agenda Eduardo

## Cómo reproducir

```powershell
npm run typecheck
npm run lint
npm run build
npm test
npm run test:e2e
$env:AGENDA_PREVIEW = '1'
npm run test:e2e
Remove-Item Env:AGENDA_PREVIEW
```

Playwright requiere Microsoft Edge. La suite arranca y detiene su propio servidor en 127.0.0.1:5181 para desarrollo o :4181 para previsualización. Vite usa un puerto estricto y permite coexistir con otra instancia del proyecto, sin reutilizarla. Playwright crea perfiles nuevos y guarda sus resultados técnicos en directorios distintos para cada modo bajo `node_modules/.cache`. Las capturas opcionales se guardan en la carpeta indicada por `AGENDA_SCREENSHOTS`.

## Cobertura histórica de V0.1

`npm run typecheck`, `npm run lint` y `npm run build` finalizaron correctamente. Las 14 pruebas de Vitest y los 8 escenarios de Playwright pasaron. La suite de Edge se ejecutó completa en desarrollo y en previsualización. En la pasada final se capturaron las seis resoluciones con datos ficticios. Los dos servidores temporales terminaron con sus respectivas suites.

Durante las pruebas iniciales se corrigieron el foco del diálogo, el nombre accesible de los selectores y la entrega de la descarga JSON. En la pasada final el respaldo se descargó, se rechazó un JSON inválido y se restauró uno válido. Los artefactos de pruebas quedaron fuera del commit.

| Área | Comprobaciones |
| --- | --- |
| Dominio | Creación por título, títulos vacíos, fechas, intervalos, conflictos, subtareas, estados, clonación, reprogramación, vencimientos y caducidad de papelera. |
| Fechas y tiempo | Medianoche en Bogotá, ajuste estacional, porcentajes, sesiones que cruzan la medianoche, pausa, reanudación y cierre del cronómetro. |
| Aplicación | Formulario, progreso, coherencia entre vistas, navegación, teclado, filtros, avisos, respaldo, categorías y recuperación de papelera. |
| Integración de datos | Guardado y reapertura de pestaña, reinicio de Edge con perfil temporal, cambios desde dos pestañas, aislamiento entre perfiles e importación válida e inválida. |
| Visual | 1920 × 1080, 1440 × 900, 1280 × 720, 768 × 1024, 390 × 844 y 360 × 740. Actividades ficticias, títulos largos, anchura del diálogo y errores de consola. |

La comprobación visual se ejecuta en Edge. Las dimensiones de móvil y tableta son simuladas. Los datos reales del propietario quedan fuera de la suite. Una comprobación con lectores de pantalla y dispositivos físicos corresponde a validación posterior.

## Cobertura de V0.1.1

El procedimiento de arriba ejecuta la versión actual. Usar perfiles temporales y ejecutar desarrollo y previsualización consecutivamente. La prueba de reapertura lanza Edge dos veces con el mismo perfil de laboratorio. Tiene un margen de 90 segundos para completar ambos arranques. La suite conserva las comprobaciones de datos y de interfaz al reiniciar.

- `tests/legacyFixture.ts` construye una agenda ficticia V0.1 con sesión activa, subtareas, categoría, avisos confirmados y pospuestos, papelera y registros manuales y automáticos.
- `tests/version.test.ts` amplía el dominio con planificación, cálculo independiente de avisos, vínculos, duplicados, series, recuperación y rechazo de archivos dañados.
- `tests/browser/version.spec.ts` prueba las operaciones desde la interfaz, las dos claves migradas, el rechazo de un escritor antiguo, ventanas simultáneas, táctil emulado, confirmaciones y presentación.
- Las capturas de Horario y Minimalista usan 1280 × 720, 390 × 844 y 360 × 740. La regresión general conserva seis dimensiones. En la revisión de 360 px se ajustó la posición del distintivo de estado para dar más ancho al título de tareas vinculadas.

La [tabla de aceptación](V0.1.1_ACCEPTANCE.md) queda sin resultados personales. La [entrega por requisito](V0.1.1_STATUS.md) identifica la evidencia y los límites.

### Resultado final de CODEX-010

| Validación | Resultado |
| --- | --- |
| npm run typecheck, npm run lint y npm run build | Correctos. |
| npm test | 29 pruebas de dominio y respaldo aprobadas. |
| npm run test:e2e en desarrollo | 15 de 15 escenarios aprobados en Edge. |
| npm run test:e2e con AGENDA_PREVIEW=1 | 15 de 15 escenarios aprobados en Edge sobre el build final. |

Los 15 escenarios se ejecutaron en cada entorno. La comprobación táctil empleó emulación en 360 × 740. La agenda real del propietario quedó fuera de todas las pruebas.

## Verificación de V0.1.2

La suite de dominio añade el turno obligatorio de 61 minutos, grupos de tres solapes y un intervalo contiguo, fechas de fin de ocurrencias, relación explícita con bloques nocturnos, segundos con y sin inicio, recuperación de registros anteriores y tratamiento de pendientes.

Los escenarios de navegador usan datos ficticios, el servidor de prueba del modo elegido y perfiles aislados. La validación de avisos simula el constructor de notificaciones para contar emisiones entre pestañas. Otro escenario comprueba el permiso concedido en Edge y la activación del audio por interacción. La audibilidad y la presentación efectiva por el sistema operativo corresponden a la revisión en el equipo físico.

### Diagnóstico de la apertura

| Escenario | Preparación de laboratorio | Resultado que comprueba la prueba |
| --- | --- | --- |
| Actualización bloqueada | Mantener una conexión a una base ficticia de versión 2 y abrir V0.1.2 en otra pestaña | Indicación específica de bloqueo. Tras liberar la conexión y reintentar, carga Mi día. |
| Conexión antigua o huérfana | Después del reintento, solicitar una versión superior desde otra pestaña | Las conexiones de la agenda se cierran en versionchange y el cambio de versión puede concluir. |
| Aplicación anterior | Recargar V0.1.2 contra esa base de versión superior | Indicación de versión incompatible. |
| Migración inválida | Introducir contenido controlado incompatible en current de versión 2 | La aplicación identifica la migración y el registro afectado. Volver a leer la base de versión 2 recupera el contenido anterior. |

Se usa también un proceso independiente de Brave con un perfil temporal para inducir el bloqueo y comprobar el reintento. Este experimento permite distinguir mecanismos que antes compartían mensaje. La causa del episodio intermitente en el perfil habitual continúa sin determinar. Evitar borrar el almacenamiento como primer paso. Ante una repetición, registrar el diagnóstico mostrado y comprobar si cerrar otras pestañas del mismo origen libera la actualización. [Evento de bloqueo de IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IDBOpenDBRequest/blocked_event)

Las notificaciones locales requieren soporte y permiso. Si un navegador exige notificaciones persistentes mediante un service worker, la app conserva el canal interno. El audio puede requerir interacción en la pestaña. La agenda cerrada, el volumen del equipo y las restricciones de segundo plano limitan la entrega. [Notificaciones del navegador](https://developer.mozilla.org/en-US/docs/Web/API/Notifications_API/Using_the_Notifications_API) · [Audio en la web](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices)

### Resultado final de CODEX-011

| Validación local | Resultado observado |
| --- | --- |
| `npm run typecheck`, `npm run lint`, `npm run build` | Correctos. Vite generó la compilación local de V0.1.2. |
| `npm test` | 37 de 37 pruebas aprobadas en tres archivos de Vitest. |
| `npm run test:e2e` | 26 de 26 escenarios aprobados en desarrollo. Se repitió además el escenario de tres carriles tras ajustar la posición de Ahora. |
| `npm run test:e2e` con `AGENDA_PREVIEW=1` | 26 de 26 escenarios aprobados sobre la compilación final. |

En cada pasada completa, un escenario abrió Brave y los otros 25 usaron Edge. Ambos navegadores utilizaron perfiles de laboratorio. Las capturas de previsualización muestran datos ficticios en escritorio y móvil emulado y se guardaron fuera del repositorio. Quedan pendientes la aceptación personal, la revisión del colaborador y las comprobaciones físicas de la [matriz](V0.1.2_ACCEPTANCE.md).

| Requisitos | Evidencia reproducible en la suite |
| --- | --- |
| R18 y R19 | En un formulario de 360 px, las tres salidas abren la confirmación. El foco llega a Continuar edición y al volver se conservan título y subtarea. El pie permanece dentro de la pantalla. |
| R20 y R22 | El turno del 22 al 23 de diciembre ocupa dos jornadas y suma 61 minutos. A las 16:50, 16:53 y 16:54 aparecen tres carriles. Un comienzo a las 17:00 reutiliza el espacio liberado. Las tareas vinculadas se muestran en su bloque. |
| R21 | El selector de fila recorre los cinco estados. Con subtareas pendientes se comprueban cancelar y confirmar el cierre, una sesión de 45 segundos y la reapertura desde Historial. |
| R23 | Dos pestañas mantienen vista, fecha y búsqueda independientes. Una edición de estado actualiza el progreso de la otra pestaña. La recarga conserva la búsqueda. |
| R24 y R25 | Un registro de 7 segundos se conserva sin hora inicial. Un registro de 75 segundos desde las 23:59 reparte 60 y 15 segundos. La eliminación de un tramo finalizado conserva el otro registro incluso tras exportar y restaurar. |
| R26 | Entre dos pestañas se observan un cartel y una sola invocación al canal de sistema simulado. Edge concede el permiso en el entorno de prueba y Web Audio permite iniciar el tono. Se comprueban también el permiso denegado y la ausencia de API. |
| R27 | La selección parcial diferencia las actividades que se moverán de las que conservarán fecha. Se prueba cancelar y confirmar un plazo vencido, recargar y mantener las rutinas omitidas fuera del traslado. |
| R28 | Se induce bloqueo, se libera la conexión y se reintenta en Edge y Brave. Se distingue una versión superior y se verifica que una migración fallida en Edge conserva el registro original. |

Los casos adicionales están en [pruebas de dominio](../tests/v012.test.ts) y [pruebas de navegador](../tests/browser/v012.spec.ts). La [matriz de aceptación acumulativa](V0.1.2_ACCEPTANCE.md) identifica qué repetir, qué revisar por regresión y qué comprobar en un dispositivo físico.
## Resultado final de CODEX-012 · V0.1.3

| Validación | Resultado local |
| --- | --- |
| npm run typecheck, npm run lint, npm run build | Correctos |
| npm test | 41 de 41 en cuatro archivos |
| npm run test:e2e | 32 de 32 en desarrollo |
| npm run test:e2e con AGENDA_PREVIEW=1 | 32 de 32 sobre la compilación final |
| git diff --check | Sin errores de espacios |

Las dos ejecuciones usan los mismos escenarios. Cada una incluye un caso con Brave temporal y 31 con Edge. Las capturas del eje de cinco intervalos se revisaron a 1440, 768 y 390 píxeles. Las pruebas de diseño también conservan las seis resoluciones de regresión. Los datos son ficticios y el móvil se emula.

Durante la depuración se corrigieron selectores de hora ambiguos, la pérdida del primer diagnóstico tras abortar una migración, la comparación de objetos reordenados durante la validación y el desempate de franjas creadas al mismo instante. El ensayo de Brave induce un aborto durante la actualización en una base ficticia. La prueba de apertura transitoria simula el primer error en Edge. Continúan pendientes el perfil habitual, la audibilidad real y la aceptación del [cambio en dispositivos físicos](V0.1.3_ACCEPTANCE.md).

## CODEX-013 · V0.1.4

| Validación final | Resultado |
|---|---|
| npm run typecheck y npm run lint | Correctos |
| npm run build | Correcto, 150 módulos transformados |
| npm test | 48/48 en cinco archivos |
| npm run test:e2e | 37/37 en desarrollo |
| npm run test:e2e con AGENDA_PREVIEW=1 | 37/37 en previsualización de producción |
| git diff --check | Correcto |

Se ejecutan los mismos 37 escenarios en ambos modos, 35 con Edge y dos con Brave temporal. Las pruebas usan datos ficticios. Durante una ejecución intermedia el caso de reapertura en otra página de Edge excedió los cinco segundos con la pantalla de apertura visible. La repetición completa pasó sin modificar ese límite. No se ha identificado la causa de esa demora ni establecido una relación con el incidente personal de Brave.

[Dominio](../tests/v014.test.ts) cubre horario y plazo, normalización, orden con empates, reapertura, edición concurrente, referencias de categoría, caducidad y compatibilidad JSON. [Navegador](../tests/browser/v014.spec.ts) cubre fechas de creación y cumplimiento, pestañas, edición, filtros, foco, papelera, exportación, recuperación, abreviaturas en formularios, tiempos y avisos, migración 3 a 4 y rechazo de keyPath incompatible. Los escenarios anteriores conservan la comprobación de bloqueos, abortos, rutinas, tiempos y navegación.

Se capturaron las tres superficies a 360, 390, 768 y 1280 px y se comprobaron los anchos de página o formulario. Contraste calculado sobre el panel #161a23 para texto secundario #a6b0c3 de 7,98 a 1 y turquesa #2DD4BF de 9,35 a 1. Esta comprobación puntual y la emulación no sustituyen una auditoría de accesibilidad ni la prueba en dispositivo físico. [Revisión dirigida](V0.1.4_ACCEPTANCE.md).

## CODEX-014 · consolidación y PWA

Antes del commit pasaron typecheck, lint, build, 48 pruebas de dominio y 37 escenarios en cada entorno. Para V0.2.0 pasaron npm run typecheck, npm run lint, npm run build, npm test (48/48), npm run test:e2e (38/38) y el mismo comando con AGENDA_PREVIEW=1 (38/38). En una corrida intermedia se agotó la espera de la casilla de subtarea después de cambiar la configuración de Vite durante la ejecución. Sin cambios en esa prueba ni en su límite, las dos corridas completas finales pasaron. No se determinó la causa.

La [suite específica](../tests/offline/agenda.pw.ts) se ejecutó con npm run test:offline tras compilar. Pasaron tres de tres, también al repetirla con las suites generales cerradas.

1. Traslado de Vite de ensayo (4285) a previsualización (4286). Manifiesto sin errores críticos ni objeciones de instalabilidad informadas por Edge, cuatro PNG con dimensiones correctas, recursos permitidos, respaldo completo con UUID conservados, recarga sin red y arranque en frío tras cerrar el perfil y ambos servidores. Se comprobó el fallo de conexión de ambos puertos, respuesta desde el trabajador para documento, estilos y código, edición, restauración y una sola entrega interna entre dos ventanas. Se probaron anchos móviles y altura reducida.
2. Fallo al consultar una actualización sin servidor y recuperación con una compilación de ensayo distinta. Se conserva la nota abierta y se impide activar con otra ventana o una zona horaria sin guardar. Se comprueban los registros, cronómetro, datos y limpieza selectiva de cachés.
3. Aviso interno sin red en Edge automatizado con estado de ventana minimizada comprobado por el protocolo del navegador. Se usó un vencimiento ya producido. No demuestra precisión de alarmas prolongadas ni audibilidad física.

Además, se sirvió la compilación con los argumentos de npm run agenda en 127.0.0.1:4173. Tras cerrar el perfil temporal, detener ese servidor y comprobar que el puerto no respondía, se reabrió Edge con red desactivada. La respuesta de Mi día procedió del Service Worker. El Vite preexistente en 5173 no se detuvo y no intervino en esta carga. Ningún ensayo instaló la PWA en Windows.

Comprobaciones personales y limitaciones en [V0.2.0_ACCEPTANCE.md](V0.2.0_ACCEPTANCE.md).
