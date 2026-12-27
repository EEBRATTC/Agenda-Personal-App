# Sistema de diseño · V0.1

Agenda Eduardo usa un tema oscuro para distinguir qué se puede editar, qué acción es principal y qué avisos requieren atención. La [pantalla Mi día](../src/pages/MyDayPage.tsx) aplica la paleta turquesa a los datos locales. El código de la demostración de CODEX-004 queda como referencia histórica fuera del flujo de navegación.

## Valores del tema

La única fuente de valores en ejecución es el bloque `@theme` de [global.css](../src/shared/styles/global.css). Un token es una decisión de diseño con nombre. Por ejemplo, `--color-accent` representa la acción principal y genera utilidades como `bg-accent` y `text-accent`.

| Variable | Valor | Uso | Contraste medido |
| --- | --- | --- | --- |
| `--color-canvas` | #0F1117 | Fondo y texto del botón principal | 10,14:1 sobre accent |
| `--color-panel` | #161A23 | Secciones y cabecera | 15,89:1 con ink |
| `--color-raised` | #1E2430 | Control secundario | 14,20:1 con ink |
| `--color-line` | #303746 | Separadores decorativos | 1,46:1 sobre panel |
| `--color-control` | #6B768C | Contorno de controles | 3,81:1 sobre panel y 3,40:1 sobre raised |
| `--color-ink` | #F1F5F9 | Texto principal | 17,22:1 sobre canvas |
| `--color-muted` | #A6B0C3 | Texto secundario | 7,98:1 sobre panel |
| `--color-accent` | #2DD4BF | Acción principal e iconos | 9,35:1 sobre panel |
| `--color-accent-hover` | #5EEAD4 | Foco y acción al pasar el puntero | 11,77:1 sobre panel |
| `--color-accent-active` | #24C2AF | Acción principal pulsada | 8,46:1 con canvas |
| `--color-highlight` | #A78BFA | Acento secundario | 6,93:1 con canvas |
| `--color-success` | #4ADE80 | Completada | 8,21:1 sobre tinte propio al 10 % |
| `--color-warning` | #FBBF24 | Aviso importante | 8,93:1 sobre tinte propio al 8 % |
| `--color-danger` | #F87171 | Borrado y validación | 6,29:1 sobre panel |
| `--color-info` | #60A5FA | Aviso informativo | 6,05:1 sobre tinte propio al 8 % |

Los cálculos usan luminancia relativa sRGB y composición de los tintes sobre el panel. El cuerpo de los avisos usa ink y supera 13:1 en ambos fondos. Se reservó line para bordes decorativos porque no alcanza 3:1. Los contornos que identifican campos y el botón secundario usan control. La acción principal lleva texto oscuro para superar 4,5:1.

## Escala y distribución

- Fuente del sistema con Segoe UI como primera opción. Texto general de 1 rem, secundario de 0,875 rem, encabezados de sección de 1,125 rem y título de 1,75 a 2 rem mediante `clamp`. Equivalen a 16, 14, 18 y 28–32 px con la configuración habitual.
- Espaciado base de 0,25 rem. Por ejemplo, `gap-3` separa 12 px y `p-6` añade 24 px con una raíz de 16 px. Radios de 8 px para controles y 12 px para secciones. La etiqueta de versión usa 6 px.
- Una columna inicial. Con `lg:grid-cols-2` los controles y avisos se colocan en paralelo desde 64 rem. La paleta pasa de dos a tres y a seis columnas. Botones e indicadores pasan a otra fila si hace falta. `wrap-anywhere` permite dividir mensajes largos.
- Las transiciones de color duran 200 ms con `motion-safe`. Cuando se solicita movimiento reducido se omiten.

## Componentes y estados

| Componente | Contrato y comportamiento |
| --- | --- |
| [Button](../src/shared/components/Button.tsx) | Botón nativo. Variantes `primary`, `secondary` y `danger`. El tipo predeterminado es `button`. Declarar `submit` para enviar. Incluye hover, pulsación, foco y deshabilitado. |
| [TextField](../src/shared/components/TextField.tsx) | Campo controlado y etiqueta vinculada mediante `useId`. El error visible se asocia con `aria-describedby` y `aria-invalid`. Permite enfocar el campo desde el formulario. |
| [Checkbox](../src/shared/components/Checkbox.tsx) | Casilla nativa con etiqueta pulsable. Usa `checked` y `onChange`. Admite teclado y estado deshabilitado. |
| [StatusBadge](../src/shared/components/StatusBadge.tsx) | Indicador de lectura con texto, icono y tono. La página asigna el significado de cada estado. |
| [Icon](../src/shared/components/Icon.tsx) | SVG local con trazo del color heredado. Se oculta a tecnologías asistivas porque lo acompaña texto explícito. |

Los avisos son ejemplos de la página. Un círculo con información y un triángulo de advertencia acompañan títulos y mensajes. La vista usa `role="status"` para anunciar cambios sin interrumpir con una alarma. El error de entrada usa `role="alert"`. El botón Borrar se desactiva con el campo vacío. Restablecer recupera los dos ejemplos, el texto y la casilla iniciales.

## Tailwind y personalización

[Vite](../vite.config.ts) conserva el complemento React e incorpora [la integración oficial de Tailwind](https://tailwindcss.com/docs/installation/using-vite). La importación de Tailwind incluye Preflight. La capa base fija el tema, los colores de raíz y el foco visible de 3 px con separación de 3 px. La apariencia de cada panel y de los iconos se define donde se usan. Evitar selectores globales para `main`, `footer` o `svg`.

La [detección de clases](https://tailwindcss.com/docs/detecting-classes-in-source-files) se limita a `src/` con `source("../../")` desde esta hoja para excluir los ejemplos de la documentación. Usar clases completas, incluso en mapas de variantes. Elegir el token por función. Para experimentar con el color principal, editar solo `--color-accent` y revisar también el contraste con canvas y panel. Un futuro tema podrá sobrescribir estas variables bajo un selector de tema. El selector y la persistencia quedan pendientes.

## Revisión manual

En V0.1, comprueba la navegación lateral y la inferior, la lectura de prioridades, el contraste de los avisos, el foco dentro de diálogos y los textos largos en la lista. Los pasos de la demostración de CODEX-004 quedan como referencia del commit `6669cf4`.

1. Ejecutar `npm run dev` y repetir con `npm run build` seguido de `npm run preview`.
2. Recorrer con Tab los controles. Alternar la casilla con Espacio y enviar con Enter. Comprobar ambos avisos, el error de entrada vacía y la restauración de los ejemplos.
3. Revisar los anchos de 1440, 1280, 768, 390 y 360 px. Probar texto largo sin espacios. Los botones, el campo y la etiqueta de la casilla deben ofrecer al menos 44 px de alto con la escala habitual.
4. Al cambiar colores, volver a medir los pares reales, incluidos los tintes. Objetivos de 4,5:1 para texto normal y 3:1 para texto grande y señales visuales necesarias de los controles. Estas comprobaciones parciales no certifican conformidad integral.

## Presentación de V0.1.1

La franja de prioridad acompaña al nombre de su nivel; la categoría aparece con un punto de color y una etiqueta independiente. Tareas, eventos y bloques muestran casilla, rombo y bandas respectivamente. Horario agrupa tarjetas por hora de inicio con una columna horaria en escritorio. En móvil la hora precede al grupo. Minimalista conserva la captura y el acceso a acciones en una sola columna, con menos indicadores y sin panel de progreso.

## Formulario, horario y señales de V0.1.2

El formulario reserva espacio para la cabecera y la barra inferior. Solo los campos se desplazan. La confirmación de descarte abre un diálogo centrado con foco inicial en Continuar edición. El selector de estado de la fila conserva los cinco estados y su texto accesible.

En Horario, los intervalos simultáneos forman un grupo con carriles numerados. El ancho disponible determina cuántos carriles se pueden mostrar lado a lado. En móvil se leen en una columna. La señal emergente distingue aviso importante e informativo con texto. Desde Recordatorios se gestionan los avisos directamente en sus tarjetas.
## V0.1.3 · Horario

El eje vertical usa 104 píxeles por hora y el acento turquesa #2DD4BF. Las franjas muestran inicio arriba y fin abajo. Un intervalo breve tiene una etiqueta complementaria legible. El recorrido por teclado permite editar una franja y llegar a las acciones detalladas. El desplazamiento horizontal se limita al eje si el número de carriles o el formato de hora excede el ancho disponible. Las actividades sin hora y las de todo el día se consultan en grupos independientes.

## Mejoras visuales futuras · horario compacto

V013-03 propone un modo alternativo con tarjetas parcialmente superpuestas y desplazamiento lateral entre actividades coincidentes. Ganaría anchura para los títulos, con riesgo de ocultar intervalos breves y acciones. Evaluar un borde visible por tarjeta, orden cronológico de teclado, elevación de la tarjeta enfocada, gesto táctil y alternativa sin gestos. Comparar legibilidad con tres o más coincidencias y ampliación de texto antes de decidir. V0.1.4 mantiene los carriles proporcionales actuales.
