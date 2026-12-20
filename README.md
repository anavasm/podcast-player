# Podcast Player

## Descripción y estado

Prueba técnica para una SPA de exploración de podcasts musicales. Al cierre del hito 2, la aplicación dispone de la estructura de navegación, una cabecera compartida y tres páginas provisionales. Las páginas muestran títulos y parámetros de ruta; todavía no consultan ni muestran datos de podcasts o episodios de las API de Apple.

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
| `/`                                      | Página provisional del listado de podcasts.                                                |
| `/podcast/:podcastId`                    | Página provisional de detalle que muestra el identificador del podcast.                    |
| `/podcast/:podcastId/episode/:episodeId` | Página provisional de episodio que muestra los identificadores del episodio y del podcast. |

`index.html` define el elemento raíz y carga `src/main.tsx`, que monta la aplicación con `StrictMode` e importa los estilos globales. `App` monta `BrowserRouter`, el proveedor de navegación y el router de la aplicación. `AppLayout` proporciona la cabecera y el área principal en la que se renderiza la página correspondiente mediante `Outlet`.

La cabecera muestra «Podcaster» como enlace a la portada y contiene el indicador de navegación. `NavigationLink` envuelve el enlace de React Router y notifica al contexto cuando se inicia una navegación interna, sin activar el indicador para clics cancelados, modificados o dirigidos a otra pestaña. Actualmente, el enlace de la cabecera es el único `NavigationLink` utilizado en las vistas.

El contexto conserva el destino pendiente y expone el estado de navegación. Las páginas llaman a `useFinishNavigationWhenReady` para finalizarla cuando están listas; actualmente pasan `true` porque aún no hay carga de datos. El indicador utiliza ese estado para mostrar un círculo animado y un mensaje visualmente oculto en una región de estado.

## Decisiones de arquitectura

- **React Router declarativo con `BrowserRouter`:** las rutas y su layout compartido se definen de forma explícita con `Routes` y `Route`, adecuadas para las vistas actuales. El servidor de producción deberá servir la aplicación también para las URLs de cliente, para que funcionen los accesos directos y las recargas.
- **Context API para la navegación:** el proveedor coordina un único destino pendiente entre enlaces, páginas e indicador, y escucha eventos `popstate` del historial. No representa todas las peticiones de la aplicación: solo se activa por los mecanismos de navegación conectados al contexto. El futuro estado de datos se gestionaría de forma independiente. Véase el [ADR 0001: Estado de navegación con Context API](docs/adr/0001-estado-navegacion-context-api.md).
- **Componentes y estilos propios:** el layout, la cabecera y el indicador utilizan CSS Modules, complementados por estilos y variables globales. La animación del indicador respeta la preferencia de movimiento reducido.
- **TypeScript estricto y pruebas con Vitest:** TypeScript está configurado en modo estricto; Vitest usa `jsdom` y Testing Library para probar componentes y navegación.

La caché persistida conserva los datos disponibles incluso si falla una actualización, sin renovar la fecha del último éxito. Al restaurar se valida el modelo de la lista de podcasts: si es inválido, se descarta esa consulta y se conserva el resto.

### Limitaciones conocidas del indicador

- Las páginas marcan la navegación como terminada inmediatamente. Al incorporar las API, la condición deberá reflejar el estado de carga y error de los datos de la ruta actual; hasta entonces el indicador puede no llegar a apreciarse.
- Solo se registra un destino pendiente, no un conjunto de peticiones ni todas las navegaciones posibles. Una ruta sin página asociada o un destino que no llegue a señalar que está listo puede dejar el estado pendiente.
- El indicador expone un mensaje mediante `role="status"` y `aria-live="polite"`.

## Diseño técnico previsto

Este es el objetivo técnico, no una descripción de funcionalidades ya disponibles:

- Consultas directas a las API de Apple gestionadas por TanStack Query. Se prevé persistir en `localStorage` las respuestas correctas durante 24 horas.
- El estado de datos corresponderá a TanStack Query y el estado del filtro a su vista.
- Sanitización de descripciones HTML de episodios con DOMPurify.
- Vitest y Testing Library para pruebas; MSW se emplearía selectivamente para simular respuestas HTTP en tests, no como servidor de mocks durante el desarrollo.

## Tests

Las pruebas existentes comprueban el enlace de portada de la aplicación, el comportamiento del contexto y de `NavigationLink`, y la finalización de la navegación hacia las tres páginas mediante un router en memoria. No prueban el indicador con un lector de pantalla ni con cargas reales de API.

Se ejecutan con `npm test` o en modo watch con `npm run test:watch`. `vite.config.ts` configura Vitest con `jsdom` y `src/test/setup.ts` prepara `jest-dom` y limpia el DOM después de cada prueba.
