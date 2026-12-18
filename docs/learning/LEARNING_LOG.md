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

### Experimento reversible

Con `npm run dev` activo, cambia por unos segundos «Organizador personal» en `src/pages/SetupPage.tsx`, guarda y observa la actualización en el navegador. Después restaura el texto y guarda otra vez. En desarrollo, Vite actualiza la pantalla al editar el código. En producción se utilizan los archivos generados por `npm run build`, que primero comprueba los tipos. Para ver el resultado compilado usa `npm run preview`. Si editas después el código, vuelve a compilar para actualizar esa vista.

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
2. Ejecuta `git show 1590cbd:src/App.tsx` para leer el componente en su ruta histórica sin sustituir archivos. Busca «Organizador personal» y localiza ese texto en la página actual.
3. Ejecuta `git diff 1590cbd -- src/main.tsx`. Sigue las dos importaciones modificadas en el editor. ¿Cuál lleva al texto y cuál al color del título?
4. Comprueba la respuesta en `SetupPage.tsx` y en la propiedad `color` de `:root` en `global.css`. Ejecuta `git status --short --untracked-files=all` para ver también los archivos nuevos que aún no aparecen en `git diff`.

Para recuperar solo un fragmento, consulta su versión con `git show`, compara y copia únicamente lo que necesites tras revisar tu trabajo actual. Si en el futuro necesitas la base completa, `git archive` permite exportar el commit a un ZIP con un nombre libre para examinarlo en otra carpeta, sin cambiar de rama ni descartar cambios.
