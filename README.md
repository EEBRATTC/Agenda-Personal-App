# Agenda Eduardo

Agenda personal para planificar el día, organizar actividades y consultar el calendario desde Windows, el navegador y dispositivos móviles. El producto previsto permitirá registrar tiempo y gestionar recordatorios. Su identificador técnico es `agenda-eduardo`.

## Estado

V0.0 en curso. Se completó el diagnóstico del entorno y se prepararon el repositorio local y la documentación base. Al cierre de CODEX-001 todavía no había una aplicación ejecutable, dependencias instaladas ni servicios configurados.

Desde CODEX-002 se puede ejecutar la aplicación con React, TypeScript estricto y Vite. En CODEX-004 la pantalla de comprobación presenta el [sistema de diseño oscuro](docs/DESIGN_SYSTEM.md) con Tailwind CSS. Aún no incluye funciones de agenda ni servicios externos.

La primera versión local (V0.1) se centrará en crear, consultar y editar actividades, gestionar sus estados y fechas, y recuperar elementos de la papelera. La persistencia local del prototipo será provisional. Usa datos de prueba.

## Ejecución local

Entorno probado con Node.js 24.16.0 y npm 11.13.0. Abre PowerShell en la carpeta que contiene `package.json`. En una copia nueva, instala primero las dependencias con `npm ci`. Este comando usa las versiones de `package-lock.json` y reemplaza la instalación local de `node_modules/` si existe. Si ya están instaladas, basta con ejecutar lo siguiente.

```powershell
npm run dev
```

Abre la dirección local que Vite muestre en la terminal, normalmente `http://localhost:5173/`. En «Sistema de diseño», escribe un mensaje y pulsa «Mostrar aviso». Marca «Marcar como importante» y prueba de nuevo para comparar los dos estilos. «Borrar» vacía el campo y «Restablecer» recupera los ejemplos. Los cambios se mantienen solo en memoria y no se envían notificaciones. Para detener el servidor, pulsa Ctrl+C en esa terminal.

## Verificación y previsualización

Desde la raíz del proyecto, ejecuta cada comando por separado.

| Comando | Resultado esperado |
| --- | --- |
| `npm run typecheck` | TypeScript revisa el código de la interfaz y la configuración de Vite. |
| `npm run lint` | ESLint analiza el código y muestra cualquier incumplimiento. |
| `npm run build` | Vuelve a comprobar los tipos y genera la versión de producción en `dist/`. |
| `npm run preview` | Sirve la última compilación localmente. Ejecuta antes el build y abre la URL indicada. Detén el servidor con Ctrl+C. |

## Objetivos

- Resolver necesidades cotidianas de organización con una pantalla «Mi día» y creación rápida de tareas.
- Aprender a modificar el código, comprobar su comportamiento y explicar las decisiones técnicas.
- Construir un portafolio profesional con documentación y pruebas reproducibles, sin datos privados.

## Tecnologías previstas

| Área | Plan |
| --- | --- |
| Interfaz | React, TypeScript estricto, Vite y Tailwind CSS |
| Control de versiones | Git local y, cuando se autorice, GitHub |
| Calidad | Vitest y Playwright |
| Datos | IndexedDB para consulta local. Supabase con PostgreSQL, Auth y Realtime desde la etapa conectada |
| Distribución | Web adaptable y PWA. Tauri queda sujeto a evaluación para Windows |

## Cómo orientarse

La [arquitectura del frontend](docs/ARCHITECTURE.md) explica cómo se organiza el código desde CODEX-003. [main.tsx](src/main.tsx) monta [App](src/app/App.tsx), que muestra [SetupPage](src/pages/SetupPage.tsx). Los estilos se cargan desde [global.css](src/shared/styles/global.css).

La [Guía Maestra](docs/MASTER_GUIDE.md) reúne los requisitos, las reglas de negocio y el plan de versiones. Consulta las [decisiones](docs/DECISIONS.md) para distinguir acuerdos y propuestas, y el [historial](CHANGELOG.md) para saber qué se realizó. El [registro de aprendizaje](docs/learning/LEARNING_LOG.md) explica cómo comprobar lo aprendido. [AGENTS.md](AGENTS.md) define las instrucciones de trabajo para Codex.
