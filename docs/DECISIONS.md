# Decisiones de Agenda Eduardo

Fecha de registro 2026-12-16. La [Guía Maestra](MASTER_GUIDE.md) contiene el alcance por versión. La aprobación de una decisión define el rumbo del proyecto. Su implementación requiere la tarea correspondiente.

## Aprobadas

| ID | Decisión | Motivo o consecuencia |
| --- | --- | --- |
| D-001 | Mantener `la carpeta local del proyecto` y usar `agenda-eduardo` como identificador técnico y futuro nombre del repositorio. | El propietario confirmó en CODEX-001-R1 que no utiliza la sincronización. El riesgo es preventivo y no bloqueante. Si se activa, revisar la sincronización de `.git`, dependencias y archivos privados. |
| D-002 | Usar Git con `main` estable y ramas para funcionalidades y experimentos. | Permite revisar cambios aislados. Los commits y la publicación requieren autorización. |
| D-003 | Compartir la interfaz web con React, TypeScript estricto, Vite y Tailwind CSS. Separar dominio, datos, interfaz y adaptadores de plataforma. | Las reglas de negocio podrán probarse sin depender de la presentación o el almacenamiento. Versionar el archivo de bloqueo de dependencias cuando exista. |
| D-004 | Una agenda por usuario con categorías opcionales y «Mi día» como pantalla inicial. | Facilita consultar pendientes y registrar tareas con un título. La interfaz inicial será en español, oscura y accesible. |
| D-005 | Usar persistencia local provisional en V0.1. Desde V0.2, PostgreSQL en Supabase será la fuente oficial con Auth, Realtime y políticas RLS por propietario. | Separar los datos por cuenta. La consulta sin conexión del producto conectado se limita inicialmente a datos ya sincronizados en IndexedDB. |
| D-006 | Priorizar web adaptable y PWA. Separar el envío y la confirmación de un aviso de la finalización de la actividad. | Cada plataforma tiene permisos y límites propios. Comprobar Web Push en dispositivos reales antes de V0.4. |

## Aplicadas en CODEX-003 · 2026-12-18

| ID | Decisión | Motivo o consecuencia |
| --- | --- | --- |
| D-007 | Conservar la base validada de CODEX-002 en el primer commit local `1590cbd`, sin el saludo del ejercicio. | Permite comparar la reorganización con una referencia anterior y recuperable. |
| D-008 | Separar el arranque, la composición y la página de comprobación con importaciones relativas directas. Conservar el CSS en `shared/styles/global.css`. | Mantiene la apariencia y evita crear módulos de dominio o componentes sin uso. La [arquitectura](ARCHITECTURE.md) distingue lo implementado de los ejemplos futuros. |

## Aplicadas en CODEX-004 · 2026-12-18

| ID | Decisión | Motivo o consecuencia |
| --- | --- | --- |
| D-009 | Registrar la arquitectura aprobada en el segundo commit local `8ea53d4`. | Permite revisar por separado los cambios visuales. |
| D-010 | Integrar Tailwind CSS 4.3.5 con `@tailwindcss/vite` y centralizar los valores semánticos en CSS. | Conserva React y Vite. El [sistema de diseño](DESIGN_SYSTEM.md) explica cómo ajustar colores y medir contraste. |
| D-011 | Usar controles nativos y componentes tipados. Mantener mensajes y selección temporal en la página de prueba. | Permite evaluar interacción y estados sin almacenamiento, permisos o avisos reales. La propuesta visual queda para revisión. |

## Pendientes de validación

- Elegir versiones de dependencias, alojamiento y adaptador local concreto para V0.1. IndexedDB es la opción prevista y una alternativa sencilla requeriría acuerdo.
- Definir el modelo relacional, la concurrencia entre dispositivos, las recurrencias complejas y la purga de la papelera.
- Validar la zona horaria inicial, la política predeterminada de pendientes y la propuesta de un único cronómetro activo por usuario.
- Evaluar Tauri, las alarmas nativas y los modos avanzados de ventana. La rama `develop` también queda como opción.

Las prioridades propuestas y los criterios de salida se revisarán conforme avance el proyecto. Al aprobar una propuesta, registrar aquí su fecha, motivo y efecto, y anotar el cambio en el [historial](../CHANGELOG.md).
