# Podcast Player

Aplicación de podcasts musicales construida como prueba técnica. Permite explorar y filtrar podcasts, consultar sus episodios y reproducirlos cuando hay audio disponible.

## Aplicación desplegada

La aplicación está disponible en [Netlify](https://podcast-player-alvaro.netlify.app/).

## Funcionalidades

- Listado de podcasts de Apple, con filtro por título o autor.
- Detalle de podcast con información y episodios disponibles.
- Detalle de episodio con descripción sanitizada y reproductor HTML5.
- Caché persistente para consultar datos previamente cargados incluso sin conexión.

## Tecnologías

- **Aplicación:** React, TypeScript, React Router y TanStack Query.
- **Herramientas:** Vite, Vitest, Testing Library y MSW.
- **Seguridad y calidad:** DOMPurify, ESLint y Prettier.

Las versiones están fijadas en `package-lock.json`.

## Puesta en marcha

Se recomienda Node.js `24.22.1` y npm `11.19.1`.

```bash
npm ci
npm run dev
```

Comandos principales:

| Comando           | Uso                                     |
| ----------------- | --------------------------------------- |
| `npm test`        | Ejecutar las pruebas                    |
| `npm run build`   | Comprobar TypeScript y generar la build |
| `npm run lint`    | Analizar el código                      |
| `npm run preview` | Previsualizar localmente la build       |

También están disponibles `npm run typecheck`, `npm run format` y `npm run format:check`.

## Indexación y SEO

Al ser una prueba técnica, la aplicación incluye `noindex` para solicitar a los buscadores que no la indexen. `robots.txt` permite el rastreo para que puedan leer esa directiva. Esto no restringe el acceso ni obliga a los robots que no la respeten; la puntuación SEO de Lighthouse puede ser menor intencionadamente.

Para un producto que deba aparecer en buscadores, habría que retirar `noindex` y valorar metadatos específicos por ruta y renderizado de contenido en el servidor o pre-renderizado, ya que el contenido actual se genera en el cliente.

## Arquitectura

Las respuestas externas se validan y transforman antes de llegar a las vistas. TanStack Query gestiona las consultas y persiste la caché en `localStorage` ([decisión y reglas de caducidad](docs/adr/0002-persistencia-cache-podcasts.md)).

```text
Apple RSS ──┐
            ├─► podcastApi ─► mappers ─► TanStack Query ─► vistas
Apple lookup┘                           │
                                        └─► localStorage

Listado cacheado ─► descripción del podcast ─► barra lateral
Descripción del episodio ─► DOMPurify ─► vista del episodio
```

El detalle de episodio reutiliza el lookup del podcast y selecciona el episodio por ID; no hace una petición individual. El indicador de navegación se coordina mediante Context API ([decisión y alcance](docs/adr/0001-estado-navegacion-context-api.md)).

### Estructura principal

El código se organiza por funcionalidades para mantener juntas las páginas, componentes y hooks relacionados con podcasts y episodios. Las piezas reutilizadas por varias áreas se agrupan en `shared/`.

```text
src/
├── app/                 # Router y configuración/persistencia de consultas
├── contexts/navigation/ # Indicador de navegación
├── features/
│   ├── episodes/        # Listado y detalle de episodios, reproductor
│   └── podcasts/        # Listado, detalle, filtros y barra lateral
├── shared/
│   ├── components/      # Layout y navegación compartida
│   ├── mappers/         # Validación de respuestas de Apple
│   ├── models/
│   ├── services/        # API y claves de consulta
│   └── utils/
├── styles/
└── test/
docs/adr/                # Decisiones de arquitectura
```

Los estilos globales definen la base visual y variables CSS compartidas para colores, espaciado, radios y sombras. Los componentes usan CSS Modules para mantener sus estilos locales y evitar colisiones entre clases.

### Rutas

| Ruta                                     | Contenido                           |
| ---------------------------------------- | ----------------------------------- |
| `/`                                      | Listado y filtro de podcasts        |
| `/podcast/:podcastId`                    | Detalle del podcast y episodios     |
| `/podcast/:podcastId/episode/:episodeId` | Detalle y reproducción del episodio |

## Pruebas y verificación

Las pruebas automatizadas cubren componentes, navegación, servicios y mappers, sanitización de descripciones, persistencia, restauración y errores. Las pruebas de integración HTTP usan MSW, sin solicitudes reales.

En el navegador se comprobó manualmente el acceso directo a una ruta de episodio en desarrollo y `vite preview`, la reutilización de datos tras recargar, la navegación sin conexión con caché disponible, la visualización en móvil y la carga con latencia 3G emulada. También se verificó la reproducción de audio.

## Limitaciones conocidas

- Apple limita el lookup a 20 episodios y no se implementa paginación ni búsqueda individual. «Episode not found» indica que el episodio no está entre los resultados recibidos; no demuestra que no exista.
- La descripción no viene en el lookup observado: se reutiliza `summary.label` del listado para evitar otra petición. Por eso, en un acceso directo sin esa caché puede mostrarse «Description unavailable» ([origen, alternativas y limitación](docs/adr/0004-descripcion-podcast-desde-listado.md)).
- Los datos dependen de Apple y de su política CORS. Se eligió el acceso directo tras comprobarlo, pero eso no garantiza el comportamiento futuro ni el del dominio desplegado ([decisión y comprobaciones](docs/adr/0003-acceso-directo-api-apple.md)).
- La persistencia depende de `localStorage`, que puede no estar disponible o ser borrado; la caché se valida al restaurarse y cada recurso caduca desde su último éxito ([política y casos límite](docs/adr/0002-persistencia-cache-podcasts.md)).

## Decisiones de arquitectura

Los detalles, alternativas y consecuencias se documentan en los ADR:

- [ADR 0001: Estado de navegación con Context API](docs/adr/0001-estado-navegacion-context-api.md).
- [ADR 0002: Persistencia de la caché de podcasts](docs/adr/0002-persistencia-cache-podcasts.md).
- [ADR 0003: Acceso directo a las API de Apple](docs/adr/0003-acceso-directo-api-apple.md).
- [ADR 0004: Descripción del podcast desde la caché del listado](docs/adr/0004-descripcion-podcast-desde-listado.md).
