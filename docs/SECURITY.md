# Seguridad y privacidad

| Regla | Práctica |
| --- | --- |
| SEG-001 | Mantener claves API, contraseñas y tokens fuera de Git. |
| SEG-002 | Usar variables de entorno y mecanismos seguros para almacenar secretos. |
| SEG-003 | Mantener las credenciales privadas fuera del código y de los recursos del frontend. |
| SEG-004 | Usar valores ficticios en los archivos .env.example cuando hagan falta. |
| SEG-005 | Mantener los datos personales y los respaldos privados de usuarios fuera del repositorio. |
| SEG-006 | Inspeccionar archivos, historial y metadatos de los commits antes de publicar. |
| SEG-007 | Configurar el correo Git local con la dirección noreply oficial de la cuenta de cada colaborador. |
| SEG-008 | Usar rutas relativas o ejemplos genéricos en la documentación. |
| SEG-009 | Revocar y sustituir de inmediato cualquier credencial expuesta. |
| SEG-010 | Mantener las futuras claves privadas de OpenAI y de otros servicios externos en el backend. |
| SEG-011 | Reservar las variables VITE_ para valores que puedan ser públicos. Vite puede incluir estos valores en el código del navegador. |
| SEG-012 | Usar datos ficticios en issues, pull requests y documentación. Mantener los respaldos y los datos reales fuera de esos canales. |

Antes de publicar, revisar lo que viajará al remoto. Las reglas de exclusión se aplican a archivos sin seguimiento. Git conserva los contenidos ya registrados en los commits anteriores.

## Ejecución local de la PWA

Reservar el origen local completo para Agenda Eduardo. Servir otro proyecto en ese origen podría darle acceso al almacenamiento. Mantener el servidor restringido a la interfaz de bucle local. Verificar los recursos de compilación antes de actualizarlos. La integridad de la precarga comprueba coherencia con el trabajador descargado. No autentica al servidor ni cifra los datos. Mantener los respaldos fuera de public, dist y Git.
