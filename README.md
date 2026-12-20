# Podcast Player

## Descripción y estado

Prueba técnica para una SPA de exploración de podcasts musicales. La portada consulta el listado de Apple, muestra los podcasts y permite filtrarlos por título o autor. Las páginas de detalle de podcast y episodio siguen siendo provisionales y muestran los parámetros de sus rutas.

## Tecnologías

Versiones declaradas en `package.json` y fijadas en `package-lock.json`:

- React y React DOM: `19.3.1`.
- TypeScript: `6.0.3`.
- Vite: `8.4.4`.
- Vitest: `5.1.2`.
- Testing Library para React: `16.3.3`; `jest-dom`: `8.0.0`; `user-event`: `14.6.15`.
- ESLint: `10.17.0`; Prettier: `3.10.3`.
- Entorno de pruebas `jsdom`: `31.3.0`.
- React Router: `8.5.5`.
- TanStack Query y utilidades de persistencia: `5.108.8`.
- MSW: `3.0.11`, utilizado en pruebas de integración HTTP.

## Requisitos e instalación

Se recomienda Node.js `24.22.1` y npm `11.19.1`. `package.json` declara los rangos `^24.22.1` y `^11.19.1`: npm avisa si las versiones no coinciden, pero no bloquea la instalación mientras `engine-strict` esté desactivado.

```bash
npm ci
```

Este comando instala las dependencias definidas en `package-lock.json`.

## Comandos disponibles

Scripts copiados de `package.json`:

| Comando                | Script                 | Descripción                                           |
| ---------------------- | ---------------------- | ----------------------------------------------------- |
| `npm run dev`          | `vite`                 | Inicia el servidor de desarrollo.                     |
| `npm run build`        | `tsc -b && vite build` | Comprueba TypeScript y genera la build de producción. |
| `npm run preview`      | `vite preview`         | Previsualiza localmente la build generada.            |
| `npm test`             | `vitest run`           | Ejecuta los tests una vez.                            |
| `npm run test:watch`   | `vitest`               | Ejecuta Vitest en modo watch.                         |
| `npm run lint`         | `eslint .`             | Analiza el código con ESLint.                         |
| `npm run format`       | `prettier --write .`   | Formatea los archivos reconocidos por Prettier.       |
| `npm run format:check` | `prettier --check .`   | Comprueba el formato sin modificar archivos.          |
| `npm run typecheck`    | `tsc -b`               | Comprueba los proyectos TypeScript.                   |

## Rutas y componentes

Las rutas están declaradas con React Router y comparten el mismo layout:

| Ruta                                     | Vista actual                                                                               |
| ---------------------------------------- | ------------------------------------------------------------------------------------------ |
| `/`                                      | Listado de podcasts con filtro por título o autor y contador de resultados.                |
| `/podcast/:podcastId`                    | Página provisional de detalle que muestra el identificador del podcast.                    |
| `/podcast/:podcastId/episode/:episodeId` | Página provisional de episodio que muestra los identificadores del episodio y del podcast. |

`index.html` define el elemento raíz y carga `src/main.tsx`, que monta la aplicación con `StrictMode` e importa los estilos globales. `App` monta el proveedor de persistencia de TanStack Query, `BrowserRouter`, el proveedor de navegación y el router. `AppLayout` proporciona la cabecera y el área principal en la que se renderiza la página correspondiente mediante `Outlet`.

La cabecera muestra «Podcaster» como enlace a la portada y contiene el indicador de navegación. `NavigationLink` envuelve el enlace de React Router y notifica al contexto cuando se inicia una navegación interna, sin activar el indicador para clics cancelados, modificados o dirigidos a otra pestaña. Lo utilizan tanto la cabecera como las tarjetas del listado.

El contexto conserva el destino pendiente y expone el estado de navegación. Las páginas llaman a `useFinishNavigationWhenReady` para finalizarla cuando están listas: el listado espera a la restauración y a disponer de datos o de un error final; las páginas provisionales finalizan inmediatamente. El indicador utiliza ese estado para mostrar un círculo animado y un mensaje visualmente oculto en una región de estado.

El listado utiliza estos componentes y capas:

- `PodcastListPage` coordina la consulta, sus estados y el filtro local. Muestra mensajes para carga, espera de conexión, error y resultados vacíos; si falla una actualización, mantiene visibles los datos anteriores.
- `PodcastCard` presenta título, autor y carátula, o un marcador si falta la imagen, y enlaza al detalle del podcast.
- `PodcastFilter` agrupa el campo de búsqueda accesible y el contador de resultados. El filtrado se aplica al escribir, sin distinguir mayúsculas.
- `usePodcasts` conecta la vista con TanStack Query; `podcastApi` consulta el RSS de Apple y `podcastMappers` valida y transforma la respuesta al modelo de la aplicación.

## Decisiones de arquitectura

- **React Router declarativo con `BrowserRouter`:** las rutas y su layout compartido se definen de forma explícita con `Routes` y `Route`, adecuadas para las vistas actuales. El servidor de producción deberá servir la aplicación también para las URLs de cliente, para que funcionen los accesos directos y las recargas.
- **Context API para la navegación:** el proveedor coordina un único destino pendiente entre enlaces, páginas e indicador, y escucha eventos `popstate` del historial. No representa todas las peticiones de la aplicación: solo se activa por los mecanismos de navegación conectados al contexto. Los datos remotos se gestionan por separado. Véase el [ADR 0001: Estado de navegación con Context API](docs/adr/0001-estado-navegacion-context-api.md).
- **TanStack Query y persistencia:** el listado se conserva en memoria y en `localStorage`, con un periodo de validez de 24 horas desde la última respuesta correcta y hasta tres reintentos. La restauración termina antes de iniciar la consulta. Si falla una actualización, se conservan los últimos datos y su fecha de éxito. La caché está versionada y, al restaurarla, se valida el modelo del listado: si es inválido, se descarta esa consulta y se conserva el resto. La persistencia y validación del detalle están pendientes. Véase el [ADR 0002: Persistencia de la caché de podcasts](docs/adr/0002-persistencia-cache-podcasts.md).
- **Filtrado local inmediato:** el RSS solicitado contiene como máximo 100 podcasts, por lo que no se ha considerado necesario añadir `debounce`, `useDeferredValue` ni transiciones. Si se detectaran problemas de rendimiento con un volumen mayor, se podrían evaluar las funcionalidades de concurrencia de React; para consultas al servidor mientras se escribe, `debounce` también podría reducir peticiones.
- **Componentes y estilos propios:** el layout, la cabecera, el indicador y los componentes del listado utilizan CSS Modules, complementados por estilos y variables globales. La animación del indicador respeta la preferencia de movimiento reducido.
- **TypeScript estricto y pruebas con Vitest:** TypeScript está configurado en modo estricto; Vitest usa `jsdom`, Testing Library y MSW para probar componentes, navegación y el límite HTTP.

### Limitaciones conocidas del indicador

- Las páginas provisionales de detalle y episodio finalizan la navegación inmediatamente. Al incorporar sus datos, deberán comunicar cuándo termina su carga o se produce un error. Las transiciones rápidas pueden terminar antes de que el indicador llegue a apreciarse.
- Solo se registra un destino pendiente, no un conjunto de peticiones ni todas las navegaciones posibles. Una ruta sin página asociada o un destino que no llegue a señalar que está listo puede dejar el estado pendiente.
- El indicador expone un mensaje mediante `role="status"` y `aria-live="polite"`.

## Funcionalidad pendiente

- Consultar y mostrar el detalle de cada podcast y sus episodios, con claves y validación de caché específicas para los detalles.
- Implementar la vista y reproducción del episodio.
- Sanitizar las descripciones HTML de episodios; se prevé utilizar DOMPurify.
- Comprobar el volumen real y los límites de almacenamiento, así como el comportamiento entre pestañas y ante cierres o recargas rápidos.

## Tests

Las pruebas comprueban los mappers y el servicio de Apple, los estados y el filtrado del listado, los componentes y la navegación con teclado. También verifican la restauración y caducidad de la caché, los reintentos, los datos inválidos y los fallos de almacenamiento simulados. Las pruebas de integración HTTP usan MSW sin realizar solicitudes reales; no se ha probado el indicador con un lector de pantalla.

Se ejecutan con `npm test` o en modo watch con `npm run test:watch`. `vite.config.ts` configura Vitest con `jsdom` y `src/test/setup.ts` prepara `jest-dom` y limpia el DOM después de cada prueba.
