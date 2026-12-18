# Podcast Player

## Descripción y estado

Prueba técnica para una SPA de exploración de podcasts musicales. El repositorio está en una fase inicial: la aplicación monta React y muestra el título «Podcast Player». La navegación, las consultas a Apple y las vistas de podcasts todavía no están implementadas.

## Tecnologías

Versiones declaradas en `package.json` y fijadas en `package-lock.json`:

- React y React DOM: `19.3.1`.
- TypeScript: `6.0.3`.
- Vite: `8.4.4`.
- Vitest: `5.1.2`.
- Testing Library para React: `16.3.3`; `jest-dom`: `8.0.0`; `user-event`: `14.6.15`.
- ESLint: `10.17.0`; Prettier: `3.10.3`.
- Entorno de pruebas `jsdom`: `31.3.0`.
- React Router: 8.5.5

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

## Funcionalidades implementadas

- Montaje de React en el elemento `#root` y renderizado del encabezado «Podcast Player».
- Configuración de TypeScript en modo estricto.
- Un test de renderizado del encabezado.

## Arquitectura actual

- `index.html` define el elemento raíz y carga `src/main.tsx`.
- `src/main.tsx` monta la aplicación con `StrictMode` e importa los estilos globales.
- `src/App.tsx` renderiza actualmente solo el encabezado.
- `src/styles/globals.css` está vacío.
- `vite.config.ts` configura el plugin de React y Vitest con `jsdom`.
- `src/test/setup.ts` prepara `jest-dom` y limpia el DOM después de cada test.

## Diseño técnico previsto

Este es el objetivo técnico, no una descripción de funcionalidades ya disponibles:

- SPA responsive con componentes y CSS propios; navegación cliente mediante React Router y `BrowserRouter`, con URLs limpias.
- Consultas directas a las API de Apple gestionadas por TanStack Query. Se prevé persistir en `localStorage` las respuestas correctas durante 24 horas.
- Context API para coordinar el indicador global de navegación. El estado de datos corresponderá a TanStack Query y el estado del filtro a su vista.
- Sanitización de descripciones HTML de episodios con DOMPurify.
- Vitest y Testing Library para pruebas; MSW se emplearía selectivamente para simular respuestas HTTP en tests, no como servidor de mocks durante el desarrollo.

## Tests

`src/App.test.tsx` contiene un test que comprueba que se renderiza el encabezado «Podcast Player». Se ejecuta con `npm test` o en modo watch con `npm run test:watch`. No se afirma ningún resultado de ejecución.
