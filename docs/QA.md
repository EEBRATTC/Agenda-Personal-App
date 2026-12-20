# QA de V0.1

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

## Cobertura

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
