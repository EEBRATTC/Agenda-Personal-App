# AGENTS.md — Agenda Eduardo

## Contexto y autoridad

Agenda Eduardo es una agenda personal multiplataforma con tres objetivos: utilidad cotidiana, aprendizaje y portafolio. Consulta `docs/MASTER_GUIDE.md` antes de trabajar y los documentos relevantes de `docs/` cuando existan. Respeta decisiones aprobadas; las propuestas no autorizan nuevas funciones. Si hay contradicciones o una decisión material sin cerrar, informa y limita el cambio a lo seguro.

## Modo de trabajo

- Una tarea por prompt. Inspecciona primero archivos, estado de Git y restricciones aplicables. No sobrescribas cambios del usuario ni trabajo ajeno.
- Explica el plan de forma breve y realiza únicamente el alcance autorizado. No avances automáticamente a otra tarea.
- No introduzcas dependencias, servicios, migraciones, cambios arquitectónicos o configuraciones globales no autorizados. Comprueba documentación oficial para APIs y versiones cuando corresponda.
- No ejecutes acciones destructivas, borres datos, restablezcas Git, publiques, hagas push, crees remotos, o realices commits sin autorización explícita. No expongas credenciales ni información privada; no accedas a archivos ajenos al proyecto.
- Mantén código legible, TypeScript estricto, módulos pequeños, accesibilidad, nombres claros y separación entre interfaz, lógica de negocio y persistencia. Evita abstracciones prematuras.
- Respeta el lockfile y las dependencias del proyecto; no instales herramientas globalmente como solución automática. Antes de usar una dependencia nueva, explica su propósito.
- En tareas de datos: valida propiedad por usuario, permisos y reglas de negocio; nunca incluyas claves privilegiadas en cliente ni repositorio. Verifica migraciones y políticas de seguridad cuando corresponda.
- En notificaciones: no prometas sonido, persistencia, entrega o ejecución en segundo plano que la plataforma no soporte. Distingue envío de confirmación. Prueba en dispositivos reales antes de dar por validada la compatibilidad.

## Aprendizaje y calidad

El propietario quiere entender y modificar el código. Explica conceptos nuevos, archivos relevantes, flujo de datos y puntos seguros de experimentación. Proporciona ejemplos breves cuando sean útiles. No hagas cambios innecesarios para enseñar. Mantén documentación acorde al alcance y registra decisiones que realmente se hayan aprobado.

Ejecuta las pruebas pertinentes y autorizadas; comunica comandos, resultado y limitaciones. Si no pudiste ejecutar una prueba, indícalo claramente. No inventes resultados ni califiques como terminada una funcionalidad no comprobada. Evita usar datos personales reales para pruebas.

## Formato del informe final

1. Objetivo y estado (completado, parcial o bloqueado).
2. Resumen de cambios y archivos creados/modificados.
3. Decisiones y razones técnicas; desviaciones del alcance, si las hay.
4. Comandos y pruebas ejecutadas, resultados y pruebas pendientes.
5. Explicación pedagógica de los conceptos y archivos principales.
6. Riesgos, limitaciones y próximos pasos propuestos, sin ejecutarlos.
7. Confirmación de si hubo cambios en Git, dependencias, servicios o configuraciones.

Al concluir, detente y espera la siguiente instrucción del propietario.
