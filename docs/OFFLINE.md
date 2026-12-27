# Qué funciona sin conexión

| Situación | Capacidad |
|---|---|
| Perfil nuevo sin servidor | Hace falta una primera carga completa. |
| Compilación preparada en el mismo perfil y origen | Se puede abrir incluso con la previsualización detenida mientras sigan disponibles el registro y la caché. |
| Agenda abierta sin red | Actividades, calendario, notas, lista, edición, preferencias, cronómetro, exportación e importación operan localmente. |
| Servidor detenido | La instalación inicial, reparar recursos ausentes y descargar actualizaciones requieren volver a servir la compilación. |
| Cambio de dirección, perfil, navegador o equipo | El almacenamiento está aislado. Trasladar mediante JSON siguiendo [Instalación](INSTALLATION.md). |
| Espacio agotado, datos del sitio borrados o perfil eliminado | Puede faltar la interfaz, los datos o ambos. Un respaldo externo es la protección recuperable. |

## Datos y avisos

El cambio de localhost a 127.0.0.1 o de puerto cambia el origen. Una pantalla vacía en otro origen no demuestra que se hayan borrado datos. El respaldo contiene la agenda, sus identificadores y preferencias de trabajo. La pantalla inicial, los permisos del sistema, la caché, la copia anterior y las marcas locales de emisión de avisos no se trasladan. Un aviso pendiente puede volver a aparecer en el destino.

El reloj se calcula con instantes almacenados. Al abrir de nuevo puede incluir el tiempo transcurrido con la aplicación cerrada. Los vencimientos se evalúan con la interfaz en ejecución. Varias ventanas del mismo perfil y origen comparten la reclamación de cada aviso. Confirmar el aviso es una acción aparte.

Una ventana minimizada puede sufrir retrasos, congelación o suspensión. La instalación y el inicio de sesión no mantienen un proceso de alarmas permanente. Con todas las ventanas cerradas no se garantiza aviso ni sonido. Al volver, revisa Recordatorios. Una etapa futura podría evaluar Web Push con un servidor y permisos o alarmas nativas del sistema. Ninguna está habilitada.

## Recuperación

Si no se abre, inicia de nuevo `npm run agenda` en el origen acordado y recarga. Si falta la compilación, ejecuta antes `npm run build`. Guarda los borradores antes de recargar. Comprueba el origen y el perfil antes de restaurar. Si una importación fue incorrecta, descarga la copia anterior antes de una nueva restauración. Nunca uses borrar datos del sitio como primer paso.

La opción de [almacenamiento persistente](https://developer.mozilla.org/en-US/docs/Web/API/StorageManager/persist) depende de la decisión del navegador y no protege ante borrado manual. Los respaldos contienen información legible. No deben subirse al repositorio.
