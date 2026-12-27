# Instalar y conservar Agenda Eduardo en Windows

La instalación es manual y gratuita con Edge. No requiere abrir Visual Studio Code para el uso diario. Elige un único perfil normal. La dirección de producción local propuesta es **http://127.0.0.1:4173/**. Mantén ese puerto reservado para la agenda.

## 1. Conservar el origen anterior

1. Abre la dirección y el perfil donde ya ves tus datos, por ejemplo http://localhost:5173/. Si el servidor de desarrollo está detenido, ejecuta `npm run dev` desde la carpeta del proyecto. Verifica que el host y el puerto coincidan exactamente con los originales.
2. Guarda los borradores. Si hay un cronómetro activo, páusalo antes de trasladar la agenda para evitar registrar el mismo trabajo en dos copias. No cambies más datos en el origen antiguo durante el traslado.
3. En Configuración → Respaldo local, pulsa **Exportar respaldo**. Guarda el JSON en una ubicación privada fuera del proyecto. Conserva una segunda copia. Si necesitas el estado anterior a la última restauración, descarga también la copia anterior por separado.
4. Si la agenda original aparece vacía o no se abre, detente antes de importar. Revisa perfil, navegador, dirección y puerto. Consulta la [guía de diagnóstico](USER_GUIDE.md#diagnóstico-en-brave). No borres el almacenamiento.

## 2. Preparar la versión instalable

En PowerShell, dentro del proyecto ya preparado, ejecuta por separado los dos comandos. Continúa solo si la compilación termina correctamente.

```powershell
npm run build
npm run agenda
```

El segundo comando sirve la compilación en la interfaz local. Deja esa terminal abierta durante la preparación. Si el puerto está ocupado, identifica la aplicación que lo utiliza antes de seguir. Usar otro puerto crea otro espacio de datos.

1. Abre http://127.0.0.1:4173/ en Microsoft Edge. En Configuración → Instalación e inicio comprueba el origen y espera **Disponible sin conexión**.
2. Si ya hay información en este destino, expórtala antes de importar. La restauración sustituye el conjunto completo y conserva una copia anterior recuperable. No fusiona agendas.
3. En Respaldo local selecciona el JSON del paso anterior. Revisa fecha y recuentos y confirma solo si corresponden. Comprueba actividades, notas, fechas, lista, rutinas, tiempos, categorías y avisos. Una exportación antigua de formatos 1–3 carece de los dos módulos nuevos.
4. Elige la pantalla inicial. Si se ofrece, puedes solicitar almacenamiento persistente. El navegador puede denegarlo. Exporta periódicamente aunque lo conceda.
5. Pulsa **Instalar Agenda Eduardo** si aparece, o usa el icono de instalación de la barra de direcciones de Edge. Si ya está instalada, consulta `edge://apps`. Abre desde Inicio y confirma **Ventana independiente** en Configuración. Puedes crear un acceso directo desde las opciones de la aplicación en Edge.
6. Guarda y cierra todas las ventanas de la agenda. Detén con Ctrl+C los servidores que hayas iniciado. Abre la aplicación desde Inicio y comprueba que aparecen los datos correctos. Conserva el respaldo original. Usa en adelante una sola copia de trabajo.

## 3. Arranque y actualizaciones

En `edge://apps` abre las opciones de Agenda Eduardo y cambia **Inicio automático al iniciar sesión**. Para desactivarlo, desmarca la misma opción. Las políticas del equipo pueden limitarla. Abrir manualmente desde Inicio, iniciar una ventana con Windows y seleccionar la sección de entrada son decisiones independientes. Cerrar la aplicación puede suspender los avisos.

Para actualizar, exporta primero. Detén la previsualización anterior si la iniciaste, compila la nueva versión y vuelve a ejecutar `npm run agenda`. En Configuración pulsa **Buscar actualizaciones**. Guarda los cambios y cierra las otras pestañas. Pulsa **Activar actualización** y después **Abrir nueva versión**. Confirma la recarga y revisa el número de versión. También puedes cerrar todas las ventanas para permitir la activación de una actualización ya descargada. Ante un fallo conserva el perfil, vuelve a servir una compilación válida en el mismo origen y reintenta.

## 4. Desinstalar o cambiar de equipo

Exporta y verifica una copia privada antes de desinstalar. En `edge://apps` abre los detalles de la agenda, elige Desinstalar y conserva los datos del sitio si Edge ofrece esa opción. Comprueba el respaldo antes de aceptar cualquier borrado. Desinstalar el acceso directo, eliminar almacenamiento y retirar permisos son operaciones distintas. En otro equipo, navegador o perfil prepara la aplicación e importa explícitamente la copia. Mantén una sola agenda de referencia para evitar divergencias.

## 5. Teléfonos

En el teléfono, 127.0.0.1 apunta al propio teléfono. Se necesita una compilación accesible desde el dispositivo mediante HTTPS con certificado de confianza, por ejemplo en un entorno de pruebas privado autorizado. No se ha abierto la red ni publicado un sitio.

- En Chrome para Android, abre el menú de instalación y elige instalar la aplicación. Algunos dispositivos ofrecen únicamente un acceso directo.
- En Safari para iPhone, usa Compartir → Añadir a pantalla de inicio y habilita Abrir como app web si se ofrece. Abre el icono antes de importar. Comprueba el almacenamiento dentro de esa ventana.
- En ambos casos verifica caché, teclado, rotación, permisos y conservación de datos. No hay sincronización con el PC.

Guías oficiales de [Microsoft Edge](https://learn.microsoft.com/microsoft-edge/progressive-web-apps/ux), [Chrome para Android](https://support.google.com/chrome/answer/9658361?co=GENIE.Platform%3DAndroid&hl=es) y [Safari para iPhone](https://support.apple.com/es-es/guide/iphone/iphea86e5236/ios).
