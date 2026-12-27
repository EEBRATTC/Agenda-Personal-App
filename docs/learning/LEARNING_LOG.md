# Registro de aprendizaje

## 2026-12-16 · CODEX-000 · Entorno

PowerShell localiza los programas disponibles mediante `Get-Command`. Consultar `node --version` y `npm --version` permite distinguir el entorno que ejecuta JavaScript del gestor que administra los paquetes. Tener ambas herramientas disponibles permite preparar un proyecto sin instalar React globalmente.

## 2026-12-16 · CODEX-001 y R1 · Git y documentación

### ¿Cómo se conserva un documento al moverlo?

`Get-FileHash` calcula una huella SHA-256 de los bytes del archivo. La ruta puede cambiar sin alterar la huella. Al editar después la guía, la huella cambió. Para revisar la edición se deshicieron las sustituciones en memoria y se comparó el resultado con el original.

### ¿Por qué Git muestra archivos sin seguimiento?

`git init -b main` crea los metadatos locales en `.git/` y deja seleccionada la rama inicial. Una rama es un nombre que apunta a un commit y avanza al registrar cambios. Antes del primer commit, `HEAD` ya indica `main`, aunque todavía no hay una instantánea a la que apuntar.

`git status --short --untracked-files=all` muestra `??` junto a archivos nuevos sin seguimiento. Prepararlos para un commit y guardar ese commit son operaciones posteriores e independientes.

### Experimento de solo lectura

Desde la raíz, ejecutar `git check-ignore -v -- .env node_modules/demo/index.js README.md`. Git muestra qué regla excluye cada ruta ignorada. El README debe quedar disponible para seguimiento. Las rutas de ejemplo no necesitan existir.

`.gitignore` ayuda a excluir archivos locales sin seguimiento. No controla OneDrive ni elimina secretos del historial. Revisar siempre el contenido antes de compartirlo.

### Cómo documentar el siguiente aprendizaje

Registrar la fecha, el hito, la pregunta, la prueba realizada y el resultado observado. Guardar los acuerdos en [decisiones](../DECISIONS.md) y los cambios realizados en el [historial](../../CHANGELOG.md).

## 2026-12-16 · CODEX-002 · De un archivo a una pantalla

### ¿Qué ocurre al abrir la aplicación?

1. Node.js ejecuta herramientas fuera del navegador. Al pedir `npm run dev`, npm busca el script en `package.json` y arranca el servidor local de Vite.
2. El navegador recibe [index.html](../../index.html). Este documento indica el idioma, el título de la pestaña, un contenedor llamado `root` y el módulo de entrada.
3. Vite transforma los archivos TSX en JavaScript que el navegador puede ejecutar. [main.tsx](../../src/main.tsx) carga el CSS y usa React DOM para montar `<App />` en ese contenedor. `StrictMode` activa comprobaciones adicionales durante el desarrollo.
4. React llama a [App](../../src/app/App.tsx), un componente. En este caso es una función que devuelve JSX, una descripción de los elementos que deben aparecer en pantalla. Desde CODEX-003, [SetupPage](../../src/pages/SetupPage.tsx) contiene la vista y [global.css](../../src/shared/styles/global.css) determina su apariencia.

### ¿Por qué existen varias comprobaciones?

TypeScript añade tipos al lenguaje y permite detectar usos incompatibles antes de abrir el navegador. `npm run typecheck` ejecuta `tsc -b` sobre las configuraciones del navegador y de Node.js, ambas en modo estricto. ESLint busca problemas de código y de uso de React con `npm run lint`. Una pantalla puede verse bien y aun así fallar estas comprobaciones.

Se eligió TypeScript 6.0.3 porque `typescript-eslint` 8.76.0 declara compatibilidad con versiones anteriores a 6.1. Antes de cambiar de versión, comprueba los requisitos de ambas herramientas.

### ¿Qué se guarda en cada instalación?

- `package.json` declara los comandos y los rangos de versiones de las dependencias directas. React y React DOM forman parte de la aplicación. Las herramientas de desarrollo están en `devDependencies`.
- `package-lock.json` registra las versiones resueltas, incluidas las dependencias de otros paquetes. Permite reproducir la instalación con `npm ci`. Ambos archivos deben acompañar al código cuando se autorice el commit.
- `node_modules/` almacena los paquetes instalados y los ejecutables locales. Git lo ignora, al igual que la salida de producción en `dist/`.

### Experimento reversible de CODEX-002 (versión histórica)

En la pantalla anterior se podía cambiar «Organizador personal» en `src/pages/SetupPage.tsx` para observar la actualización en el navegador. En desarrollo, Vite actualiza la pantalla al editar el código. En producción se utilizan los archivos generados por `npm run build`, que primero comprueba los tipos. Para ver el resultado compilado usa `npm run preview`. Si editas después el código, vuelve a compilar para actualizar esa vista.

En CODEX-002 se comprobó que la pantalla se mostraba a 1280 × 720 y 360 × 740 sin errores ni advertencias de consola. El tamaño pequeño se simuló en el navegador. Queda pendiente probar en un teléfono físico.

## 2026-12-18 · CODEX-003 y R1 · Separar la pantalla y conservar una referencia

### ¿Qué cambió si la pantalla se ve igual?

La arquitectura de software define cómo se organiza el código y qué partes dependen de otras. La modularidad permite entender y modificar una parte por separado. Aplicamos la separación de responsabilidades al dejar el arranque en `main.tsx`, la composición en `App` y el contenido en `SetupPage`. Así, cambiar un texto solo requiere editar la página. Las capturas de ambas versiones coincidieron en los dos tamaños comprobados.

Un componente React describe una parte de la interfaz. Una página es un componente encargado de una vista completa. Una funcionalidad representa una capacidad del producto, como completar una actividad, que podría usarse desde distintas páginas. Esa capacidad todavía no está implementada.

Las rutas de importación se leen desde el archivo que importa. En `main.tsx`, `./app/App` parte de la carpeta actual. En `app/App.tsx`, `../pages/SetupPage` sube un nivel hasta `src` y entra en `pages`. Consulta el [diagrama de dependencias](../ARCHITECTURE.md).

### ¿Cómo se guardó la base?

`git add` prepara el contenido que tiene cada archivo en ese momento. Si lo editas después, la nueva edición queda fuera de la preparación hasta que la añadas. `git diff --cached` sirve para revisar lo preparado. `git commit` guarda esa selección como una instantánea local con un mensaje y un identificador. El primer commit conserva los 18 archivos de CODEX-002. Los cambios modulares quedaron para revisión aparte.

### Ejercicio de solo lectura

1. Ejecuta `git log --oneline` y localiza `1590cbd`.
2. Ejecuta `git show 1590cbd:src/App.tsx` para leer el componente en su ruta histórica sin sustituir archivos. Busca «Organizador personal» y localiza ese texto en `git show 8ea53d4:src/pages/SetupPage.tsx`.
3. Ejecuta `git diff 1590cbd -- src/main.tsx`. Sigue las dos importaciones modificadas en el editor. ¿Cuál lleva al texto y cuál al color del título?
4. Comprueba la respuesta en `SetupPage.tsx` y en la propiedad `color` de `:root` en `global.css`. Ejecuta `git status --short --untracked-files=all` para ver también los archivos nuevos que aún no aparecen en `git diff`.

Para recuperar solo un fragmento, consulta su versión con `git show`, compara y copia únicamente lo que necesites tras revisar tu trabajo actual. Si en el futuro necesitas la base completa, `git archive` permite exportar el commit a un ZIP con un nombre libre para examinarlo en otra carpeta, sin cambiar de rama ni descartar cambios.

## 2026-12-18 · CODEX-004 · Del tema al control

En CSS convencional, una regla como `display: grid` se escribe dentro de un selector. Tailwind genera esa regla a partir de la utilidad `grid`. En React, `className="grid gap-5 lg:grid-cols-2"` aplica las clases al elemento HTML. La distribución empieza con una columna y muestra dos desde 64 rem. Las reglas comunes como `:focus-visible` siguen en CSS.

Una variable CSS conserva un valor que se consulta con `var(...)`. Un token de diseño nombra una decisión visual por su propósito. En [global.css](../../src/shared/styles/global.css), `--color-accent` es el token de la acción principal. Tailwind lee `@theme` y crea `bg-accent` y `text-accent`.

Las props son datos o funciones que recibe un componente. [Button](../../src/shared/components/Button.tsx) se reutiliza tres veces. La prop `variant="secondary"` elige el estilo de Restablecer y `onClick={reset}` indica qué hacer al pulsarlo. El botón principal envía el formulario y también funciona con Enter.

En [SetupPage](../../src/pages/SetupPage.tsx), `useState(initialText)` devuelve el texto actual y una función para sustituirlo. `onChange` lee `event.target.value` en el campo y `event.target.checked` en la casilla. Al cambiar el estado, React vuelve a representar la vista. Al recargar se vuelven a usar los valores iniciales.

### Tres ejercicios breves

1. Escribe un mensaje, pulsa Mostrar aviso y repite con la casilla marcada. Comprueba qué aviso se modifica en cada caso. Pulsa Restablecer.
2. Recorre los controles con Tab. Activa Borrar con Enter y vuelve a pulsar Enter con el campo vacío. Comprueba el foco, el error y el botón deshabilitado. Vuelve a escribir.
3. Con `npm run dev`, cambia temporalmente `--color-accent` a `#A78BFA`. Observa el botón, los iconos y la muestra principal. Deshaz solo esa edición y guarda. Comprueba con `git diff -- src/shared/styles/global.css` que el acento vuelve a ser `#2DD4BF`.

## V0.1 · Del formulario a IndexedDB

### Nivel 1 · Interfaz

`ActivityRow` recibe props como `item`, `edit` y `start`. La lista usa `map` y la clave estable `item.id` para que React identifique la misma fila aunque cambie de vista. En `ActivityForm`, `useState` conserva el borrador. `onChange` actualiza su propiedad y `onSubmit` valida antes de guardar.

Ejercicio reversible. Crea una actividad ficticia, abre su formulario y altera el título. Usa Escape para observar la confirmación y descarta la edición. Envía la actividad de prueba a papelera cuando termines.

### Nivel 2 · Dominio y datos

`model.ts` define tipos como `Activity` y `AgendaData`. `dates.ts` conserva el día de calendario hasta que se necesita un instante, por ejemplo el momento de un aviso. `useAgenda` usa `useEffect` para instalar y retirar temporizadores y suscripciones. `await repository.update(...)` espera una promesa que se resuelve después de la transacción. IndexedDB permite guardar la misma agenda en el perfil al cerrar el navegador.

Ejercicio reversible. En un perfil temporal, crea una tarea con fecha límite, cámbiale la fecha planificada y verifica que el límite se conserva. Exporta JSON y examina las propiedades en un editor de texto.

### Nivel 3 · Pruebas y cambios

`tests/domain.test.ts` comprueba reglas con fechas fijas. Los escenarios de `tests/browser` verifican integración con formularios, persistencia y varias pestañas. Los enlaces hash identifican la vista sin cambiar el origen de IndexedDB. `git log --oneline` muestra los puntos de recuperación y `git diff 6669cf4` permite estudiar la evolución desde el sistema de diseño.

Ejercicio reversible. Ejecuta `npm test` y estudia el caso de medianoche. Cambia la fecha en una copia del caso, predice el resultado y restaura la prueba tras comprobarlo.

## CODEX-010 · Un mismo registro en varias fechas

Una tarea planificada el lunes y completada el miércoles conserva su UUID. La vista del lunes consulta la planificación y la del miércoles el instante de cierre convertido a la zona elegida. El progreso usa la primera consulta. Una rutina añade una segunda identidad, serie y fecha original, para distinguir sus ocurrencias aunque se reprograme una.

Una actualización de versión de IndexedDB agrupa la conversión de las claves current y recovery. Si una de las dos es inválida, se aborta toda la transacción. Para experimentar, importa una agenda ficticia en un perfil separado, cambia el modo y restaura la copia anterior.

## CODEX-011 · Tiempo civil, duración y concurrencia

Una hora de reloj sola no establece qué ocurre primero entre 23:50 y 00:51. La fecha explícita del fin permite comparar dos instantes en la zona de la agenda. El mismo principio reparte los segundos trabajados al cruzar medianoche. Dos pestañas que ven un aviso vencido deben acordar quién lo presenta: la transacción lee y escribe su marca antes de que la pestaña ganadora intente la señal. La confirmación del usuario es una operación posterior e independiente.
## CODEX-012 · V0.1.3

- Un intervalo de 17 a 19 libera su columna a las 19 en punto. Para experimentar, cambiar el inicio de la siguiente tarea a las 18:59 en un perfil ficticio y comparar el número de carriles.
- Un único registro de 75 segundos desde las 23:59 intersecta dos días. El tramo de cada fecha va desde el mayor de los inicios hasta el menor de los finales.
- El resultado de una petición individual de IndexedDB puede llegar antes de que la transacción termine. Esperar el evento complete permite confirmar el conjunto. Un aborto puede cancelar otras peticiones. Conservar el primer diagnóstico ayuda a distinguir el origen del fallo.
- La validación puede reconstruir objetos en otro orden. En una comprobación basada en JSON serializado, reordenar propiedades puede parecer una edición concurrente.

## V0.1.4 · identidad, orden y consistencia

Un UUID identifica el elemento aunque cambie su título. Dos altas pueden compartir el mismo milisegundo. chronological filtra en una copia y aplica ordenación estable por createdAt. Si hay empate, conserva el orden de inserción. Al restaurar se quita deletedAt en la misma posición. El ejemplo reproducible está en tests/v014.test.ts.

Un instante sirve para ordenar y se presenta en la zona elegida mediante Intl.DateTimeFormat. Una fecha de referencia, en cambio, conserva el día elegido incluso si se cambia de zona.

En IndexedDB, una transacción de actualización agrupa la conversión de agenda y recuperación. Si falla una de las dos, el navegador revierte ambas. Las pruebas de tests/browser/v014.spec.ts crean bases ficticias para observar este comportamiento sin tocar el perfil habitual.

## V0.2.0 · una agenda que abre sin servidor

Una PWA es una web que puede integrarse con el sistema como aplicación. El manifest describe nombre, iconos, dirección de entrada y modo de ventana. El navegador ofrece instalarla si lo admite. Edge y Windows gestionan el menú Inicio y el arranque al iniciar sesión.

En desarrollo Vite sirve módulos que cambian al editar. En producción genera archivos estáticos. El Service Worker es un programa que el navegador activa ante ciertos eventos. Guarda los recursos de la compilación en Cache Storage y puede responder sin contactar al servidor. IndexedDB contiene las actividades y notas. Cambiar la interfaz no exige sustituir esos datos.

Al compilar otra versión, los cambios en los archivos identifican una nueva caché. El trabajador la prepara antes de activarse. El usuario guarda sus formularios, activa la actualización y confirma la recarga. El navegador también puede hacer el relevo al cerrar la última ventana.

Ejercicio seguro en un perfil ficticio. Con las herramientas de Edge, consulta Aplicación → Service Workers, Cache Storage e IndexedDB. Compara las rutas de los recursos con los almacenes de datos. Detén el servidor de ensayo y abre de nuevo la misma dirección. La caché permite responder a la navegación. No mantiene un temporizador permanente ni sincroniza otro equipo.
