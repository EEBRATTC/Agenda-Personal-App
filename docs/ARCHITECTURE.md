# Arquitectura del frontend

## Estado actual · V0.0 · CODEX-003

La aplicación tiene una sola pantalla de comprobación. Su organización permite cambiar esa pantalla sin tocar el arranque de React. La [Guía Maestra](MASTER_GUIDE.md) describe el producto previsto y el [registro de decisiones](DECISIONS.md) distingue los acuerdos de las propuestas.

```text
src/
├── main.tsx
├── app/
│   └── App.tsx
├── pages/
│   └── SetupPage.tsx
└── shared/
    └── styles/
        └── global.css
```

| Archivo | Responsabilidad | Cuándo editarlo |
| --- | --- | --- |
| [main.tsx](../src/main.tsx) | Carga los estilos globales y monta React en el elemento `root` de [index.html](../index.html) con `StrictMode`. | Al cambiar el arranque del frontend. |
| [app/App.tsx](../src/app/App.tsx) | Compone la aplicación y presenta la única página actual. | Al cambiar la composición principal. |
| [pages/SetupPage.tsx](../src/pages/SetupPage.tsx) | Describe la pantalla de comprobación, incluidos sus textos e iconos. | Al modificar el contenido de esta vista. |
| [shared/styles/global.css](../src/shared/styles/global.css) | Mantiene la hoja de estilos de CODEX-002, cargada una sola vez. | Al revisar la apariencia global. |

## Dirección de las importaciones

```text
main.tsx ──→ app/App.tsx ──→ pages/SetupPage.tsx
    └──────→ shared/styles/global.css
```

Cada flecha indica que el archivo de la izquierda importa al de la derecha. La página desconoce quién la monta. Si importara a su vez `App`, se crearía un ciclo. Para comunicar una acción hacia arriba, la aplicación puede pasar una función como propiedad cuando haga falta. El código compartido debe poder usarse sin importar páginas ni la raíz.

## Convenciones

- Usar nombres de componente y archivo en PascalCase, por ejemplo `SetupPage.tsx`. Identificar las páginas con el sufijo `Page`. Reservar `.tsx` para JSX y `.ts` para módulos sin JSX.
- Nombrar carpetas en minúsculas, con guiones para separar palabras. Usar nombres descriptivos para archivos de estilos y funciones en camelCase.
- Importar primero paquetes externos, luego módulos locales por ruta relativa directa y por último estilos. Usar `import type` cuando solo se necesite un tipo. Evitar alias y archivos que reexporten directorios completos.
- Mantener TypeScript estricto. Dejar que infiera valores locales sencillos y declarar tipos para las propiedades y datos que cruzan módulos. Validar los datos externos antes de usarlos.
- Conservar junto a cada pantalla los elementos exclusivos de esa vista. Extraer una pieza compartida cuando varias vistas necesiten el mismo comportamiento. Mantener las reglas de negocio independientes del marcado y del almacenamiento.

## Crecimiento propuesto

Los siguientes ejemplos orientan tareas futuras. Las carpetas y funciones se crearán cuando se autorice su implementación.

| Necesidad futura | Posible ubicación | Criterio |
| --- | --- | --- |
| Mostrar «Mi día» | `src/pages/MyDayPage.tsx` | Componer la vista de un día. |
| Completar una actividad | `src/features/activities/completeActivity.ts` | Aplicar la regla de finalización con independencia de la pantalla que la invoque. |
| Mostrar un botón común a varias vistas | `src/shared/components/Button.tsx` | Compartir comportamiento accesible sin conocer reglas de actividades. |

Al incorporar una funcionalidad, identificar la regla y sus consumidores, elegir el módulo que la implementa y revisar que las importaciones sigan una sola dirección. Una página podrá usar funcionalidades y componentes compartidos. Una funcionalidad no debe importar la página desde la que se usa.

## Alternativas y límites

Concentrar la interfaz en `App.tsx` mezclaría composición y contenido. Separar cada icono en un componente añadiría archivos sin un segundo uso. Una sola página tampoco requiere enrutamiento. Por eso la estructura actual se limita a cuatro archivos.

Se trasladó la hoja CSS intacta para conservar la apariencia. Sus selectores generales, como `main`, `svg` y `footer`, también afectarían a páginas futuras. Antes de ampliar la interfaz conviene distinguir los estilos globales de los exclusivos de esta pantalla.

Para comprobar una reorganización, ejecutar `npm run typecheck`, `npm run lint` y `npm run build`. Con `npm run dev`, comparar la pantalla y la consola en escritorio y en una ventana estrecha. La [bitácora](learning/LEARNING_LOG.md) explica cómo consultar la base anterior sin cambiar archivos.
