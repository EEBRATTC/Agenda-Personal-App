# Agenda Eduardo — Guía Maestra V1.0

**Fecha:** 16 de diciembre de 2026  
**Estado:** implementación local V0.2.0, sujeta a revisión técnica\
**Nombre técnico provisional:** `agenda-eduardo`  
**Propietario del producto:** Eduardo  
**Revisión personal más reciente:** V014-02 a V014-08 aprobados. V014-01 y V014-09 pendientes.

> **Actualización de alcance por CODEX-014.** Para V0.2.0 prevalece la [PWA local](PWA.md) con lectura y escritura sin conexión. El plan de versiones original que figura a continuación es histórico en cuanto a fechas de nube, RF-066, RN-009 y modalidad de solo lectura. La autenticación y la persistencia central requieren una autorización posterior. IndexedDB sigue siendo la fuente de datos.

## 1. Visión y alcance

Agenda personal de uso cotidiano para organizar actividades, tareas, eventos, bloques de tiempo, rutinas y recordatorios. Debe permitir registrar una actividad rápidamente, consultar la planificación y tachar tareas completadas. Se utilizará inicialmente por Eduardo, con arquitectura preparada para cuentas independientes de otros usuarios. Una agenda general por usuario; categorías opcionales, no agendas separadas. Español inicial; interfaz moderna oscura por defecto, personalizable. Objetivo económico: cero costo adicional inicialmente, sujeto a límites de proveedores y uso; posibilidad de pagar después. Objetivos equivalentes: funcionalidad, aprendizaje práctico y portafolio.

La primera versión no pretende implementar todas las funciones. Se desarrollarán incrementos útiles, revisados por Eduardo, con código comprensible y pruebas. No son objetivos iniciales la colaboración, IA dentro del producto, sincronización offline de escrituras ni publicación en tiendas móviles.

## 2. Arquitectura y herramientas

- Frontend compartido: React, TypeScript, Vite y Tailwind CSS. Dependencias locales y lockfile versionado. Separar dominio, acceso a datos, interfaz y adaptadores de plataforma.
- Persistencia local provisional: IndexedDB (o adaptador local sencillo acordado para el prototipo). La V0.1 no se considera respaldo definitivo de datos personales.
- Nube: Supabase, PostgreSQL, Auth (correo/contraseña y Google desde la primera versión autenticada) y Realtime. La base central será fuente oficial a partir de V0.2. Políticas RLS por propietario, validaciones y restricciones de datos; nunca exponer claves privilegiadas en el cliente. Versionar migraciones. No crear ni configurar servicios externos sin autorización.
- Multiplataforma: web responsive y PWA, manifiesto, service worker y caché de lectura local mediante IndexedDB. En Windows, autoarranque al iniciar sesión mediante mecanismo compatible. En móviles, instalación PWA donde esté soportada.
- Notificaciones: adaptadores de avisos internos, Web Push y programación de entregas del lado servidor cuando sea necesario; permisos y limitaciones explícitos. Probar temprano Windows y móviles reales. Evitar duplicaciones y registrar confirmaciones por separado de la finalización de tareas.
- Tauri: candidato a integración nativa de Windows (ventanas, bandeja, autoarranque, panel compacto). No es una dependencia inicial. Alarmas nativas móviles se evaluarán solo si PWA no cubre la necesidad.
- Calidad: Git, GitHub, TypeScript estricto, lint, Vitest y Playwright según el avance; VS Code y Codex App. Hosting gratuito por evaluar. No se ha seleccionado proveedor definitivo ni versiones específicas de dependencias.

### Entorno reportado por CODEX-000

| Herramienta | Versión |
|---|---|
| Windows | 26H2, x64 |
| PowerShell | 7.6.9 |
| Node.js | 24.16.0 |
| npm | 11.13.0 |
| Git | 2.53.0.windows.2 |
| VS Code | 1.150.0 x64 |
| GitHub CLI | 2.102.0 |

En CODEX-000 la carpeta estaba vacía y sin repositorio Git. En CODEX-001-R1 se aprobó mantener `la carpeta local del proyecto`. El propietario indica que no usa la sincronización de OneDrive. Su posible activación futura es un riesgo preventivo que no bloquea el desarrollo. GitHub CLI instalado, autenticación e identidad Git no verificadas. Supabase pendiente. Las versiones son las informadas por el diagnóstico, no una comprobación independiente de esta guía.

## 3. Requisitos funcionales

Prioridad esencial significa necesaria para el producto base conectado o su integración multiplataforma, no necesariamente V0.1. Alta, media y futura indican orden relativo; el roadmap define la entrega.

| ID | Requisito | Prioridad |
|---|---|---|
| RF-001 | Crear actividades rápidamente | Esencial |
| RF-002 | Editar actividades | Esencial |
| RF-003 | Eliminar actividades | Esencial |
| RF-004 | Marcar actividades completadas | Esencial |
| RF-005 | Reabrir actividades completadas | Esencial |
| RF-006 | Asignar fechas y horarios | Esencial |
| RF-007 | Agregar descripciones | Alta |
| RF-008 | Asignar prioridades | Alta |
| RF-009 | Crear categorías personalizadas | Alta |
| RF-010 | Crear subtareas | Media |
| RF-011 | Duplicar actividades | Media |
| RF-012 | Buscar y filtrar actividades | Alta |
| RF-013 | Reprogramar actividades | Alta |
| RF-014 | Crear actividades recurrentes | Alta |
| RF-015 | Adjuntar archivos, imágenes o enlaces | Futura |
| RF-016 | Ver agenda de hoy | Esencial |
| RF-017 | Ver actividades de otras fechas | Esencial |
| RF-018 | Ver actividades vencidas | Esencial |
| RF-019 | Mostrar actividades sin fecha | Alta |
| RF-020 | Calendario diario | Alta |
| RF-021 | Calendario semanal | Alta |
| RF-022 | Calendario mensual | Alta |
| RF-023 | Crear bloques de tiempo | Alta |
| RF-024 | Reorganizar actividades arrastrándolas | Media |
| RF-025 | Consultar historial | Alta |
| RF-026 | Estadísticas de cumplimiento | Media |
| RF-027 | Notificaciones internas | Esencial |
| RF-028 | Recordatorios programados | Esencial |
| RF-029 | Notificaciones Windows | Esencial |
| RF-030 | Notificaciones móviles | Esencial |
| RF-031 | Recordatorios visuales destacados | Alta |
| RF-032 | Alarmas sonoras | Alta |
| RF-033 | Posponer recordatorios | Alta |
| RF-034 | Múltiples recordatorios por actividad | Alta |
| RF-035 | Historial de avisos | Media |
| RF-036 | Configurar sonidos | Media |
| RF-037 | Alarmas persistentes nativas | Alta, sujeta a viabilidad |
| RF-038 | Configurar dispositivos receptores | Alta |
| RF-039 | Iniciar y cerrar sesión | Esencial |
| RF-040 | Mantener sesiones iniciadas | Esencial |
| RF-041 | Almacenar información permanentemente | Esencial |
| RF-042 | Sincronizar entre dispositivos | Esencial |
| RF-043 | Aislar datos por usuario | Esencial |
| RF-044 | Consultar información sin Internet | Alta |
| RF-045 | Instalar en Windows | Esencial |
| RF-046 | Instalar en teléfonos | Esencial |
| RF-047 | Iniciar automáticamente con Windows | Esencial |
| RF-048 | Ventana compacta configurable | Alta |
| RF-049 | Widget de escritorio | Alta, sujeto a viabilidad |
| RF-050 | Segundo plano | Alta, según plataforma |
| RF-051 | Exportar información | Media |
| RF-052 | Tema oscuro | Esencial |
| RF-053 | Tema claro | Alta |
| RF-054 | Diferentes estilos visuales | Alta |
| RF-055 | Personalizar colores | Media |
| RF-056 | Personalizar densidad visual | Media |
| RF-057 | Personalizar pantalla inicial | Alta |
| RF-058 | Configurar formatos de fecha y hora | Media |
| RF-059 | Preferencias de notificaciones | Alta |
| RF-060 | Configurar comportamiento al iniciar Windows | Alta |

### Ampliaciones derivadas de decisiones aprobadas

Se proponen identificadores nuevos para mantener trazabilidad sin renumerar los anteriores.

| ID | Requisito | Prioridad propuesta |
|---|---|---|
| RF-061 | Configurar tratamiento de tareas no ejecutadas en el día | Alta |
| RF-062 | Gestionar cinco estados de actividad | Esencial |
| RF-063 | Cronómetro persistente, pausa y reanudación | Alta |
| RF-064 | Registro manual de tiempo dedicado | Alta |
| RF-065 | Confirmaciones de recordatorios sincronizadas | Alta |
| RF-066 | Autenticación por correo/contraseña y Google | Esencial (V0.2) |
| RF-067 | Fecha de ejecución y fecha límite independientes | Esencial |
| RF-068 | Papelera con restauración durante 30 días | Esencial |
| RF-069 | Notas rápidas y bandeja de entrada | Media |

## 4. Reglas de negocio

| ID | Regla |
|---|---|
| RN-001 | Solo se necesita título para crear una tarea rápida; los eventos requieren fecha (RN-003). |
| RN-002 | Una tarea puede existir sin fecha ni horario. |
| RN-003 | Un evento requiere fecha; puede durar todo el día. |
| RN-004 | Completar conserva datos originales y fecha de finalización. |
| RN-005 | Una actividad completada puede reabrirse como pendiente. |
| RN-006 | Las tareas vencidas quedan visibles hasta completar, cancelar o reprogramar, respetando RN-023 y manteniendo visibles las fechas límite incumplidas. |
| RN-007 | Completar no equivale a eliminar. |
| RN-008 | Cada usuario accede solo a sus datos. |
| RN-009 | La base de datos central será la fuente oficial desde V0.2. |
| RN-010 | Los cambios guardados se reflejan en los demás dispositivos conectados. |
| RN-011 | Sin Internet, la aplicación conectada permite inicialmente solo consultar información previamente sincronizada. |
| RN-012 | Completar cancela recordatorios pendientes, salvo configuración expresa. |
| RN-013 | Recordatorios antes o en el momento de la actividad. |
| RN-014 | Posponer una alarma no cambia automáticamente la fecha de actividad. |
| RN-015 | Las ocurrencias recurrentes tienen registros de cumplimiento independientes. |
| RN-016 | Eliminar envía a papelera. |
| RN-017 | Categorías y prioridades son opcionales. |
| RN-018 | Se permiten eventos simultáneos con advertencia de conflicto. |
| RN-019 | Preferencias generales o específicas por dispositivo. |
| RN-020 | Informar si faltan permisos para una notificación. |
| RN-021 | Diferenciar notificación enviada de confirmada por el usuario. |
| RN-022 | Horarios respetan zona horaria configurada. |
| RN-023 | Tareas no realizadas: conservar en pendientes, mover al siguiente día o preguntar al usuario, según configuración. |
| RN-024 | Estados: pendiente, en progreso, pausada, completada y cancelada. |
| RN-025 | Completar no exige iniciar cronómetro. |
| RN-026 | Tiempo registrado automática o manualmente. |
| RN-027 | Pausar conserva tiempo acumulado. |
| RN-028 | Estado de cronómetro sincronizado entre dispositivos conectados. |
| RN-029 | Fecha planificada independiente de fecha límite. |
| RN-030 | Reprogramar no modifica automáticamente fecha límite. |
| RN-031 | Cada recordatorio puede tener dispositivos receptores específicos. |
| RN-032 | Confirmación de recordatorios sincronizada. |
| RN-033 | Confirmar una notificación no equivale a completar la actividad. |
| RN-034 | Actividades eliminadas recuperables durante 30 días. |
| RN-035 | Actividades eliminadas o canceladas no generan nuevos recordatorios. |
| RN-036 | Acceso por correo/contraseña o Google. |

### Precisiones técnicas propuestas, pendientes de validación

- Un solo cronómetro activo por usuario; registrar sesiones con timestamps, no depender de un contador en pantalla. Iniciar o pausar desde otro dispositivo requiere conexión y control de concurrencia.
- Mantener fecha límite original al reprogramar. Diferenciar incumplimiento de planificación y vencimiento real. Política predeterminada propuesta: conservar pendientes sin mover automáticamente.
- La papelera es distinta de los estados de actividad; conservar fecha de eliminación, permitir restauración y purga al vencer el plazo. Definir tratamiento de recordatorios y restauraciones antes de implementarlo.
- Almacenamiento temporal local separado por cuenta; al cerrar sesión invalidar/limpiar datos privados accesibles offline. Mostrar última sincronización y estado de conectividad.
- Fechas con hora: representar instantes y zona horaria; fechas sin hora: conservar fecha de calendario sin desplazamiento accidental. Zona inicial propuesta: America/Bogota, configurable.
- Notificaciones: distinguir programado, enviado, confirmado, pospuesto y cancelado; evitar duplicados con identificadores de entrega y operaciones idempotentes. No asumir que enviar equivale a mostrar o leer. Un aviso ya entregado puede no ser retirable en otros dispositivos.
- Decisiones no cerradas (no bloquean scaffolding): recurrencias complejas, edición de series, recuperación de sesiones, política de concurrencia de ediciones, implementación de purga y restricciones de alarmas móviles.

## 5. Diseño y experiencia

Pantalla principal «Mi día»: tareas de hoy, pendientes anteriores, próximos eventos, progreso y creación rápida. Navegación: Mi día, calendario, tareas, rutinas, notas/bandeja, historial y configuración según disponibilidad. Tipos conceptuales: tarea, evento, bloque, rutina, nota y subtarea; modelo concreto por diseñar. Tema moderno oscuro como predeterminado; temas claro/minimalista, profesional y natural como propuestas posteriores. Colores y densidad configurables. Accesibilidad: no depender solo del color para identificar estado; foco visible, teclado y contraste adecuado. Los prototipos del chat son orientativos, no especificaciones pixel-perfect.

Modos Windows deseados: ventana completa, compacta, widget y discreto en segundo plano. PWA cubre parte de la experiencia; control avanzado de ventanas y alarmas queda sujeto a prueba nativa. No presentar una simulación web como widget real.

Niveles de avisos: informativo interno; notificación del sistema; recordatorio destacado con sonido cuando sea viable; alarma prioritaria con posponer/detener. Pruebas de permisos, aplicación abierta/cerrada, conectividad, pantalla bloqueada y modos de concentración. Si una plataforma no permite un comportamiento, mostrar limitación y ofrecer alternativa compatible, no prometer entrega garantizada.

## 6. Requisitos no funcionales

| Área | Criterio inicial |
|---|---|
| Usabilidad | Crear tarea con título en pocos pasos; editar, completar y reabrir sin confusión. |
| Rendimiento | Interfaz ligera; medir cargas e interacciones en equipos reales antes de fijar presupuestos numéricos. |
| Seguridad/privacidad | Aislamiento por usuario, RLS y pruebas negativas de acceso; no incluir secretos ni datos reales en repositorio. |
| Mantenibilidad | Módulos con responsabilidades claras, código legible, tipos y documentación. |
| Compatibilidad | Responsive, validación real en Windows y móviles disponibles; diferenciar capacidades por plataforma. |
| Accesibilidad | Teclado, foco visible, nombres accesibles y contraste. |
| Fiabilidad | Persistencia tras recarga, tratamiento de errores, no confirmar guardado si falla, deduplicación de avisos. |
| Portabilidad | Exportación futura de datos. |
| Aprendizaje | Explicaciones del código, experimentos reversibles y registro de decisiones. |
| Economía | Priorizar servicios gratuitos, comprobar cuotas y solicitar autorización antes de costos. |

## 7. Roadmap aprobado y criterios de salida propuestos

| Versión | Alcance | Salida verificable |
|---|---|---|
| V0.0 | Fundamentos, repositorio y documentación | Guía y AGENTS.md en repo; Git preparado; entorno y scaffolding comprobados. |
| V0.1 | Agenda básica local | Crear, listar, editar, completar/reabrir, cancelar, gestionar estados, fechas y papelera; datos de prueba persisten tras recarga; interfaz oscura adaptable. |
| V0.2 | Agenda conectada | Correo/contraseña y Google, datos aislados, persistencia central, sincronización y pruebas con dos sesiones/cuentas; evaluar migración de datos locales sin pérdidas. |
| V0.3 | Multiplataforma | PWA instalada en Windows/móvil disponible, autoarranque compatible y consulta offline tras sincronización; indicador de última actualización. |
| V0.4 | Notificaciones | Avisos internos, programación, permisos, selección de dispositivos, confirmación sincronizada y pruebas reales; documentar limitaciones. |
| V0.5 | Planificación avanzada | Calendarios, eventos, rutinas, recurrencias, subtareas, gestión de pendientes configurables y seguimiento de tiempo (cronómetro/manual). |
| V0.6 | Integración nativa | Evaluar Tauri y alarmas nativas; aprobar alcance antes de añadir dependencias. |
| V0.7 | Personalización y seguimiento | Temas, historial, estadísticas y preferencias. |
| V1.0 | Estable | QA, seguridad, documentación, publicación y portafolio sin datos privados. |

Realizar una prueba de viabilidad temprana de Web Push y comportamiento en dispositivos antes de V0.4. El orden interno de requisitos es una propuesta que puede ajustarse con autorización, especialmente notificaciones y tiempo. V0.1 es local de desarrollo: no confundirla con la modalidad offline de solo lectura de V0.2+.

## 8. Metodología y control

Eduardo: decide alcance y aprueba cambios. Chat de dirección: arquitectura, especificación, revisión y tutoría. Codex: ejecuta tareas delimitadas, informa cambios y pruebas. No avanzar automáticamente ni cambiar decisiones aprobadas. Un prompt por tarea con objetivo, restricciones, criterios de aceptación, pruebas y resumen pedagógico.

Git: `main` estable; ramas de funcionalidad y experimentación. Una rama `develop` es opcional, no necesaria para el primer ciclo; validar estrategia antes de adoptarla. Revisar diffs; commits pequeños cuando estén autorizados. No crear remoto, publicar ni subir datos sin autorización. Preferir repositorio privado hasta revisar la exposición de información.

Documentos previstos: README.md, AGENTS.md, CHANGELOG.md, docs/MASTER_GUIDE.md, REQUIREMENTS.md, BUSINESS_RULES.md, ARCHITECTURE.md, DATABASE.md, DESIGN_SYSTEM.md, ROADMAP.md, DECISIONS.md, QA.md y docs/learning/ según necesidad. La guía es la fuente de requisitos inicial; evitar duplicar reglas contradictorias. Separar decisiones aprobadas de propuestas y registrar modificaciones.

## 9. Secuencia inicial de tareas

- CODEX-000: diagnóstico completado y aprobado.
- DOC-001: decisiones funcionales y arquitectónicas iniciales aprobadas. Las propuestas identificadas como tales siguen sujetas a validación.
- Preparación de ubicación: se mantiene la carpeta actual por decisión del propietario. El identificador técnico y nombre del futuro repositorio es `agenda-eduardo`.
- CODEX-001: inicializar Git y documentación base, sin instalar dependencias. Verificar estado y exclusiones; no commit o remoto sin autorización.
- CODEX-002: scaffolding React + TypeScript + Vite, respetando archivos de documentación, y validación.
- CODEX-003: estructura modular del frontend.
- CODEX-004: sistema de diseño y tema oscuro.
- CODEX-005: pantalla principal y navegación.
- CODEX-006: modelo de actividades.
- CODEX-007: gestión funcional de actividades.
- CODEX-008: persistencia local.
- CODEX-009: QA y validación V0.1.

La numeración mantiene el plan de dirección previo, no la secuencia alternativa sugerida por CODEX-000.

## 10. Estado y límites

### Ampliación autorizada para V0.1

El encargo integral CODEX-005 a CODEX-009 adelanta calendario mensual y semanal, bloques de tiempo, subtareas, categorías, vencimientos, cronómetro, tiempo manual, avisos internos y respaldo local con restauración. La agenda funciona con IndexedDB en el navegador. Los avisos se calculan con la aplicación abierta. Las decisiones de sincronización, permisos y avisos del sistema mantienen su alcance en las etapas posteriores.

La versión local, la evidencia de pruebas y los puntos pendientes se registran en [V0.1_STATUS.md](V0.1_STATUS.md). La implementación y las validaciones no sustituyen la aprobación de la dirección técnica.

Al cierre de CODEX-000, completado y aprobado, el proyecto aún no tenía repositorio, dependencias, frontend ni base de datos. Este archivo documenta requisitos, no acredita implementación. Las prioridades nuevas, criterios de salida y decisiones técnicas no cerradas son propuestas de dirección para revisión. El modelo relacional y el diseño de notificaciones se especificarán antes de implementarlos.

### Ampliación local CODEX-010

V0.1.1 adelanta rutinas diarias y presentación minimalista, y amplía planificación, tipos y avisos. La colaboración se limita a la propuesta de diseño para revisión. Consultar las [decisiones](DECISIONS.md) y la [matriz de aceptación](V0.1.1_ACCEPTANCE.md).

CODEX-011 amplía la agenda local con los requisitos R18–R28. La revisión acumulativa se documenta en [V0.1.2_ACCEPTANCE.md](V0.1.2_ACCEPTANCE.md).

### CODEX-012 y CODEX-013

Tras la revisión dirigida de V0.1.3, V0.1.4 incorpora Lista rápida para pendientes informales y Notas para textos con categorías propias. Ninguno participa en la planificación, los recordatorios o las estadísticas. Se revisan el diagnóstico de almacenamiento, las fechas, los plazos y la entrada horaria. Se conserva el horario proporcional. Consultar [estado local](V0.1.4_STATUS.md) y [aceptación dirigida](V0.1.4_ACCEPTANCE.md).
