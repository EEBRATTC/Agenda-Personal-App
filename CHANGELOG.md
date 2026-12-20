# Historial de cambios

## Sin publicar · V0.1

- Mi día, navegación, actividades, calendario, filtros, historial, categorías y papelera.
- IndexedDB con registros de tiempo, cronómetro recuperable, avisos internos y preferencias.
- Exportación y restauración JSON con validación y copia anterior. Pruebas y alcance en [QA](docs/QA.md) y [estado de V0.1](docs/V0.1_STATUS.md).

## V0.0

### 2026-12-18 · CODEX-004

- El segundo commit local `8ea53d4` registró la arquitectura aprobada de CODEX-003 antes de cambiar el diseño.
- Se integraron Tailwind CSS y su complemento oficial de Vite en versión 4.3.5, conservando las versiones previas del proyecto.
- Se creó el [sistema de diseño](docs/DESIGN_SYSTEM.md) y una demostración local con controles tipados, cinco estados y dos niveles de aviso. Se comprobaron teclado, contraste, compilación y cinco tamaños de ventana.
- Se conservó el acento turquesa `#2DD4BF` elegido por el propietario y se ajustaron el foco y los estados interactivos.

### 2026-12-18 · CODEX-003 y CODEX-003-R1

- Se retiró el saludo temporal del ejercicio y se comprobó que los tres archivos compilados coincidían con la base de CODEX-002. El primer commit local `1590cbd` conserva esa base.
- Después del commit se separó la composición de la pantalla de comprobación y se trasladó el CSS sin cambiar sus reglas. Se documentó la [arquitectura](docs/ARCHITECTURE.md).
- Las capturas anteriores y posteriores coincidieron en escritorio (1280 × 720) y móvil simulado (360 × 740).

### 2026-12-16 · CODEX-002

- Se inicializó `agenda-eduardo` 0.0.0 como proyecto privado en la raíz con React y React DOM 19.3.1, TypeScript 6.0.3, Vite 8.4.4 y ESLint 10.17.0. Se generó `package-lock.json`.
- Se añadió una pantalla de comprobación en español con CSS adaptable. Se documentaron los comandos de desarrollo, tipos, análisis, compilación y previsualización.
- Se verificaron los tipos, ESLint y la compilación. El servidor de desarrollo respondió con HTTP 200. Se revisaron la consola y la interfaz en dos tamaños de ventana del navegador.

### 2026-12-16 · CODEX-001 y CODEX-001-R1

- Se mantuvo la carpeta original y se confirmó `agenda-eduardo` como identificador técnico y nombre del futuro repositorio.
- Se trasladó la guía a [docs/MASTER_GUIDE.md](docs/MASTER_GUIDE.md). El SHA-256 coincidió antes y después del traslado.
- En la cabecera y las secciones 2, 9 y 10 se precisaron la ubicación aprobada, la aprobación de las decisiones funcionales y arquitectónicas iniciales y el cierre aprobado de CODEX-000. Las propuestas abiertas conservan ese carácter.
- Se inicializó Git en `main` y se añadieron las exclusiones, la presentación del proyecto, este historial, el registro de decisiones y la bitácora de aprendizaje.

### 2026-12-16 · CODEX-000

- Se completó y aprobó el diagnóstico de Windows, PowerShell y las herramientas de desarrollo. Se identificó el riesgo de sincronización de la carpeta. Las versiones comprobadas figuran en la sección 2 de la Guía Maestra.
