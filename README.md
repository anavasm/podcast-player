# Podcast Player

## Descripción y estado

Prueba técnica para una SPA de exploración de podcasts musicales. La portada consulta el listado de Apple y permite filtrarlo por título o autor. El detalle de podcast muestra sus datos y hasta 20 episodios; cada episodio incluido en la respuesta puede abrirse en una vista con su descripción y reproductor cuando están disponibles.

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
- DOMPurify: `3.5.1`, utilizado para sanitizar la descripción HTML de los episodios.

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

## Estructura del proyecto

Árbol resumido con las carpetas y archivos principales; se omiten estilos y pruebas individuales para facilitar la lectura:

```text
.
├── docs/
│   └── adr/                         # Decisiones de arquitectura
├── public/                          # Recursos estáticos
├── src/
│   ├── app/                         # Router, Query Client y persistencia
│   │   ├── queryClient.ts
│   │   ├── queryPersister.ts
│   │   └── router.tsx
│   ├── contexts/
│   │   └── navigation/              # Estado y ciclo de navegación
│   ├── features/
│   │   ├── episodes/
│   │   │   ├── components/          # EpisodeList y EpisodePlayer
│   │   │   └── pages/
│   │   │       └── EpisodeDetailPage/
│   │   └── podcasts/
│   │       ├── components/          # PodcastCard, PodcastFilter y PodcastSidebar
│   │       ├── hooks/               # Consultas y descripción cacheada
│   │       └── pages/               # Listado y detalle de podcast
│   ├── shared/
│   │   ├── components/              # Layout, cabecera y navegación
│   │   ├── mappers/                 # Validación y mapeo de respuestas Apple
│   │   ├── models/                  # Modelos de dominio
│   │   ├── services/                # API y claves de consulta
│   │   └── utils/                   # Formateadores compartidos
│   ├── styles/                      # Estilos globales
│   ├── test/                        # Configuración común de pruebas
│   ├── App.tsx                      # Composición de proveedores
│   └── main.tsx                     # Entrada de la aplicación
├── index.html
├── package.json
└── vite.config.ts
```

## Flujo de datos

```text
Apple RSS / lookup
        │
        ▼
podcastApi ──► podcastMappers ──► TanStack Query ──► páginas y componentes
                                      │
                                      ↕
                              localStorage persister

Descripción del podcast ──► listado ya cacheado ──► PodcastSidebar
Descripción del episodio ──► DOMPurify ──► vista de episodio
```

El servicio obtiene las respuestas de Apple y los mappers las validan y convierten a modelos propios. TanStack Query coordina las consultas y la persistencia; las vistas consumen sus datos. La descripción del podcast se deriva del listado en caché, mientras que el HTML de la descripción del episodio se sanitiza antes de renderizarse.

## Rutas y componentes

Las rutas están declaradas con React Router y comparten el mismo layout:

| Ruta                                     | Vista actual                                                                       |
| ---------------------------------------- | ---------------------------------------------------------------------------------- |
| `/`                                      | Listado de podcasts con filtro por título o autor y contador de resultados.        |
| `/podcast/:podcastId`                    | Detalle del podcast, descripción disponible y listado de hasta 20 episodios.       |
| `/podcast/:podcastId/episode/:episodeId` | Detalle de un episodio recibido en el lookup, con descripción y audio disponibles. |

`index.html` carga `src/main.tsx`, que monta `App` con `StrictMode` y los estilos globales. `App` compone la persistencia de TanStack Query, `BrowserRouter`, el proveedor de navegación y el router. `AppLayout` proporciona la cabecera y el área de contenido mediante `Outlet`.

La cabecera ofrece el enlace a la portada y el indicador de navegación. `NavigationLink` informa al contexto del inicio de una navegación interna; lo usan la cabecera, las tarjetas y los enlaces de episodios.

El contexto conserva el destino pendiente. Las páginas usan `useFinishNavigationWhenReady` para finalizar la navegación cuando termina la restauración y tienen datos, un error final o una consulta pausada. El indicador muestra el estado visual y lo anuncia mediante una región de estado.

Componentes y capas principales:

- **Listado:** `PodcastListPage` coordina consulta y filtro; `PodcastCard` presenta cada resultado y `PodcastFilter` ofrece búsqueda accesible y contador. `usePodcasts` conecta la vista con TanStack Query.
- **Detalle del podcast:** `PodcastDetailPage` coordina consulta y estados; `PodcastSidebar` muestra los datos del podcast y `EpisodeList` presenta los episodios disponibles. `usePodcastDetail` consulta por ID y `useCachedPodcastDescription` lee la descripción del listado sin solicitarlo.
- **Detalle del episodio:** `EpisodeDetailPage` selecciona por ID el episodio incluido en el lookup del podcast. Reutiliza `PodcastSidebar`; `EpisodePlayer` presenta el audio con controles nativos cuando está disponible.
- **Datos compartidos:** `podcastApi` obtiene los recursos de Apple, `podcastMappers` valida y adapta sus respuestas, y `formatEpisode` formatea fechas y duraciones.

La descripción del podcast se obtiene de `summary.label` en el listado cacheado y se presenta como texto. La descripción del episodio se sanitiza con DOMPurify antes de renderizar HTML permitido (párrafos, saltos de línea, énfasis, listas y enlaces con `href` y `title`). Si falta la descripción o el audio, se presenta el estado correspondiente. Más detalles sobre límites y estados se recogen en “Limitaciones conocidas”.

## Decisiones de arquitectura

- **React Router declarativo con `BrowserRouter`:** las rutas y su layout compartido se definen de forma explícita con `Routes` y `Route`, adecuadas para las vistas actuales. El servidor de producción deberá servir la aplicación también para las URLs de cliente, para que funcionen los accesos directos y las recargas.
- **Context API para la navegación:** el proveedor coordina un único destino pendiente entre enlaces, páginas e indicador, y escucha eventos `popstate` del historial. No representa todas las peticiones de la aplicación: solo se activa por los mecanismos de navegación conectados al contexto. Los datos remotos se gestionan por separado. Véase el [ADR 0001: Estado de navegación con Context API](docs/adr/0001-estado-navegacion-context-api.md).
- **TanStack Query y persistencia:** el listado usa la clave `["podcasts", "list"]` y cada detalle `["podcasts", "detail", podcastId]`. Se conservan en memoria y, cuando está disponible, en `localStorage`, con 24 horas de validez desde el último éxito de cada consulta y hasta tres reintentos tras el intento inicial. La restauración termina antes de iniciar las consultas. Si falla una actualización, se conservan los últimos datos y su fecha de éxito. La caché está versionada; al restaurarla se validan los modelos y fechas, y se descarta solo la consulta inválida. Una fecha de éxito futura también se descarta; si el reloj retrocede, esto puede eliminar datos utilizables sin conexión. Véase el [ADR 0002: Persistencia de la caché de podcasts](docs/adr/0002-persistencia-cache-podcasts.md).
- **Acceso directo a Apple:** el listado RSS y el lookup se solicitan directamente, sin proxy ni AllOrigins. Véase el [ADR 0003: Acceso directo a las API de Apple](docs/adr/0003-acceso-directo-api-apple.md).
- **Filtrado local inmediato:** el RSS solicitado contiene como máximo 100 podcasts, por lo que no se ha considerado necesario añadir `debounce`, `useDeferredValue` ni transiciones. Si se detectaran problemas de rendimiento con un volumen mayor, se podrían evaluar las funcionalidades de concurrencia de React; para consultas al servidor mientras se escribe, `debounce` también podría reducir peticiones.
- **Componentes y estilos propios:** el layout, la cabecera, el indicador y los componentes del listado y detalle utilizan CSS Modules, complementados por estilos y variables globales.
- **TypeScript estricto y pruebas con Vitest:** TypeScript está configurado en modo estricto; Vitest usa `jsdom`, Testing Library y MSW para probar componentes, navegación y el límite HTTP.

## Limitaciones conocidas

- **Episodios:** el lookup de Apple está limitado a 20 episodios y no se implementa paginación ni una consulta individual por episodio. «Episode not found» significa que no está en los resultados cargados; no demuestra que el episodio no exista.
- **Descripción del podcast:** depende de que el listado cacheado contenga ese podcast y una descripción. En un acceso directo sin esa caché se muestra «Description unavailable»; si existe, puede estar desactualizada. No se garantiza mostrarla en todos los accesos. Véase el [ADR 0004](docs/adr/0004-descripcion-podcast-desde-listado.md).
- **Servicios externos y despliegue:** la aplicación depende de la disponibilidad y políticas de Apple. Aunque se verificó CORS en los servidores locales probados, no garantiza el comportamiento futuro ni el del dominio de despliegue. El servidor de producción debe además resolver las rutas de cliente para soportar accesos directos y recargas; ese rewrite no se ha probado en despliegue.
- **Persistencia:** `localStorage` puede no estar disponible o ser borrado, y los límites de almacenamiento varían por navegador. Se verificó navegación offline con caché disponible, pero no se midieron el volumen máximo ni la caducidad exacta de 24 horas en el navegador.

## Tests

Las pruebas comprueban los mappers y servicios de Apple, estados y filtrado del listado, detalles de podcast y episodio, selección del episodio por ID, sanitización de descripciones, componentes y navegación. También verifican la restauración y caducidad por recurso, los reintentos, los datos inválidos y los fallos de almacenamiento simulados. Las pruebas de integración HTTP usan MSW sin realizar solicitudes reales.

En una comprobación manual con datos reales de Apple, se probó en desarrollo y en `vite preview` el acceso directo a una ruta profunda, la persistencia tras recargar, la navegación offline con caché disponible, la carga de imagen, el layout móvil y la carga con latencia 3G emulada. La reproducción y sus controles también se verificaron en un navegador. No se comprobó el rewrite de rutas en el dominio desplegado ni se verificó manualmente la accesibilidad con teclado o lector de pantalla. `preview` es local y no sustituye pruebas en el dominio de despliegue.

Se ejecutan con `npm test` o en modo watch con `npm run test:watch`. `vite.config.ts` configura Vitest con `jsdom` y `src/test/setup.ts` prepara `jest-dom` y limpia el DOM después de cada prueba.
