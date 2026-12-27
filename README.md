# Agenda Eduardo

Agenda personal en español para organizar el día, planificar actividades y registrar el tiempo. V0.2.0 permite instalar la agenda y usarla sin conexión después de prepararla. La aplicación funciona en el navegador con datos locales y un tema oscuro turquesa.

## Uso cotidiano en Windows

Antes de cambiar de dirección, exporta en el perfil donde ves tus datos. Sigue la [guía de instalación](docs/INSTALLATION.md) para preparar la compilación con `npm run build`, servirla con `npm run agenda` y abrirla en http://127.0.0.1:4173/. El puerto de desarrollo usa almacenamiento independiente. Consulta [uso sin conexión](docs/OFFLINE.md), [estado](docs/V0.2.0_STATUS.md) y [aceptación](docs/V0.2.0_ACCEPTANCE.md).

## Desarrollo en Windows

Con Node.js 24.16.0 y npm 11.13.0, abre PowerShell en la carpeta del proyecto.

```powershell
npm ci
npm run dev
```

Si las dependencias ya están instaladas, ejecuta directamente `npm run dev`. Abre la dirección que indique Vite y conserva esa misma URL y perfil de navegador para volver a tus datos. Detén Vite con Ctrl+C.

Consulta la [entrega V0.1.4](docs/V0.1.4_STATUS.md) y la [revisión dirigida](docs/V0.1.4_ACCEPTANCE.md). La [matriz de V0.1.2](docs/V0.1.2_ACCEPTANCE.md) relaciona los cambios con las pruebas anteriores. La [revisión de V0.1.1](docs/V0.1.1_ACCEPTANCE.md) cubre bloques, rutinas, avisos y las modalidades Completo y Minimalista.

## Usar la agenda

En **Mi día**, escribe un título y pulsa Enter. El formulario completo añade tipo, horarios, plazo, subtareas y avisos. Cambia entre Lista, Horario y Prioridad para consultar las mismas actividades. **Todas las actividades** permite búsquedas, filtros y creación sin fecha. **Configuración** reúne las preferencias y los respaldos JSON.

Los recordatorios aparecen con la agenda abierta. La base se guarda en IndexedDB en el navegador y los respaldos se descargan en forma manual. Consulta los pasos de uso en la [guía del usuario](docs/USER_GUIDE.md).

## Verificar

```powershell
npm run typecheck
npm run lint
npm run build
npm test
npm run test:e2e
npm run preview
```

Vitest ejecuta las pruebas de dominio. Playwright usa Microsoft Edge, puertos de prueba y perfiles temporales. `npm run preview` sirve los archivos de `dist/` creados por el build. Consulta [QA](docs/QA.md) para los resultados y el procedimiento de previsualización con pruebas.

## Documentación

- Requisitos y secuencia de etapas. [Guía Maestra](docs/MASTER_GUIDE.md) · [Roadmap](docs/ROADMAP.md)
- Estructura, persistencia e interfaz. [Arquitectura](docs/ARCHITECTURE.md) · [Datos](docs/DATABASE.md) · [Sistema de diseño](docs/DESIGN_SYSTEM.md)
- Trazabilidad y aprendizaje. [Decisiones](docs/DECISIONS.md) · [Historial](CHANGELOG.md) · [Bitácora](docs/learning/LEARNING_LOG.md)
- Validación de V0.1.2. [Resultados técnicos de V0.1.2](docs/QA.md#resultado-final-de-codex-011) · [Casos de aceptación acumulativa](docs/V0.1.2_ACCEPTANCE.md)
- Entregas anteriores. [Estado de V0.1.1](docs/V0.1.1_STATUS.md) · [Estado histórico de V0.1](docs/V0.1_STATUS.md)
- Reglas para manejar secretos, datos y publicaciones. [Seguridad](docs/SECURITY.md)
