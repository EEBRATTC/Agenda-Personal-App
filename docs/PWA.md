# Arquitectura de instalación · V0.2.0

La versión local utiliza las API de instalación del navegador y un complemento de compilación propio de Vite. Se evaluó vite-plugin-pwa. Para una página HTML con rutas hash y un conjunto pequeño y cerrado de recursos, el complemento propio permite inspeccionar cada recurso, controlar la activación y mantener las dependencias actuales. El equipo asume el mantenimiento del trabajador y sus pruebas.

## De la compilación a la apertura

1. El manifiesto public/agenda.webmanifest identifica la aplicación con id, inicio y alcance en la raíz de un origen exclusivo. El modo standalone solicita una ventana independiente. Los PNG de 192 y 512 píxeles, la variante adaptable y el icono Apple de 180 derivan de pwa/icon.svg.
2. pwa/build.ts inyecta el enlace al manifiesto en producción. En writeBundle calcula la integridad SHA-256 del HTML, recursos compilados y archivos públicos autorizados. El contenido junto con el código del trabajador determina la revisión. La versión visible procede del paquete.
3. src/app/pwa.ts registra /sw.js solo en producción. pwa/worker.js instala el lote completo mediante Cache.addAll con comprobación de integridad. Una descarga incompleta impide activar esa revisión. No se añaden peticiones arbitrarias, JSON de respaldo, notas ni datos de IndexedDB a la caché.
4. El trabajador atiende la navegación a la raíz con el HTML precargado y cada recurso permitido por su ruta. Los fragmentos como #notas se resuelven en React. La ruta explícita prevalece sobre la selección local y la última sección. Los datos de trabajo siguen en IndexedDB 4.
5. Una actualización disponible espera. El aviso no recarga la interfaz. Para activarla manualmente se pide cerrar las demás ventanas y terminar las operaciones pendientes. La recarga se confirma por separado. Si se cierran todas las ventanas, el ciclo normal del navegador puede activar la revisión pendiente. Al activar solo se limpian cachés anteriores con el prefijo agenda-eduardo-shell-. La versión del JSON y la de IndexedDB se mantienen.
6. El botón de instalación requiere una oferta real del navegador. El indicador de ventana independiente identifica el modo de presentación actual. Una pestaña no permite inferir siempre si la aplicación ya está instalada.

## Límites y alternativas

La previsualización local usa 127.0.0.1:4173 con puerto estricto y sirve únicamente para preparación y prueba local. Reservar ese origen a la agenda. El servidor de desarrollo usa otro origen. Un alojamiento HTTPS estable podría simplificar futuras actualizaciones y acceso móvil, con una migración explícita de origen. Tauri o Electron implicarían empaquetado, distribución, mantenimiento y permisos nativos adicionales. La versión actual no incorpora esos componentes.

Para repetir la prueba aislada, compilar y ejecutar `npm run test:offline`. La suite usa Edge temporal y puertos exclusivos de ensayo, crea datos ficticios y una segunda compilación en el directorio de resultados ignorado. La prueba no instala aplicaciones en Windows.

Referencias de [Vite](https://vite.dev/guide/api-plugin), [ciclo del Service Worker](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API/Using_Service_Workers) y [oferta de instalación](https://developer.mozilla.org/en-US/docs/Web/API/Window/beforeinstallprompt_event).
