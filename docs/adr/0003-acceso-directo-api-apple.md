# ADR 0003: Acceso directo a las API de Apple

- **Estado:** aceptado
- **Fecha:** 2026-12-20.
- **Ámbito:** endpoints de listado y detalle especificados en el enunciado.

## Contexto

La aplicación debe consultar el listado de podcasts y el detalle de cada podcast de Apple. El enunciado propone AllOrigins para acceder a recursos externos que no proporcionen cabeceras CORS; no establece que deba utilizarse si el acceso directo funciona.

## Comprobaciones realizadas

- Desde el navegador, mediante peticiones `fetch` sin credenciales a los dos endpoints del enunciado, tanto desde `https://example.com` como desde una página publicada en `https://github.github.io/gfm/`: ambos devolvieron HTTP 200 y respuestas JSON legibles. El listado contenía 100 entradas; el detalle de ejemplo devolvió 21 resultados, incluido el podcast.
- En terminal, enviando cabeceras `Origin` representativas de `localhost:5173`, `localhost:4173`, GitHub Pages, Netlify y Vercel, las respuestas de Apple comprobadas devolvieron `Access-Control-Allow-Origin: *`. Los orígenes de alojamiento enviados por terminal son ejemplos, no despliegues reales del proyecto.
- Una prueba puntual de AllOrigins recibió cabeceras HTTP 200 pero la transferencia terminó con un error HTTP/2. Esta observación no demuestra que el servicio esté indisponible de forma general.

Estas comprobaciones puntuales respaldaron el acceso directo a las dos API JSON especificadas. No demuestran por qué se incluyó el servicio en el enunciado ni garantizan que Apple mantenga estas cabeceras en el futuro. Tampoco sustituyen la comprobación de la aplicación desde su propio origen. Las URLs de imágenes y audio son recursos distintos y deberán comprobarse por separado; esta decisión no afirma que todas las URLs externas admitan CORS.

## Decisión

Consumir **directamente los endpoints de Apple desde el navegador**, sin AllOrigins, JSONP ni proxy propio, para las solicitudes normales de listado y detalle. La implementación encapsula ambas solicitudes en `podcastApi` y valida las respuestas en `podcastMappers`. La persistencia y los reintentos se gestionan según el [ADR 0002](0002-persistencia-cache-podcasts.md).

Se elige esta opción porque las pruebas actuales permiten acceso directo, reduce dependencias externas y evita un salto adicional. Se mantendrá el acceso encapsulado en el servicio de datos para poder adaptar el transporte si cambian las condiciones. No se implementará un fallback automático a un proxy ante cualquier error: el navegador no siempre permite distinguir un fallo CORS de otros fallos de red.

Las peticiones comprobadas son GET sin credenciales ni cabeceras especiales. La cabecera `Access-Control-Allow-Origin: *` no garantiza que funcionen peticiones con credenciales, cabeceras adicionales o cambios futuros en las políticas de Apple.

## Si AllOrigins fuera necesario

Si una comprobación futura detecta que el acceso directo deja de funcionar por CORS, se revisará la decisión y se documentará el cambio. Para utilizar el servicio sugerido habría que:

1. Comprobar la disponibilidad, las condiciones de uso y el comportamiento del servicio desde el origen real de la aplicación; valorar su privacidad y dependencia operativa.
2. Modificar el servicio de acceso a datos para construir la URL de AllOrigins con la URL completa de Apple correctamente codificada, incluidos sus parámetros. Limitar los destinos a los endpoints previstos por la aplicación.
3. Elegir y comprobar el formato de respuesta: `/raw` devuelve el contenido sin el envoltorio JSON de AllOrigins; `/get` devuelve un objeto con `contents`, que requiere interpretar el contenido JSON de Apple. Verificar los estados de error tanto del proxy como del origen y la validación del resultado.
4. Añadir pruebas de construcción de URLs, respuestas correctas, errores y reintentos; verificar que la caché sigue utilizando claves por recurso y respeta el periodo acordado.
5. Documentar en el README la configuración adoptada, la dependencia externa y sus limitaciones. No se da por hecho que AllOrigins resuelva incidencias ajenas a CORS, como una CSP restrictiva, errores de Apple o fallos de red.

## Consecuencias y verificación pendiente

- Se elimina una dependencia de ejecución mientras Apple mantenga la política observada. CORS depende de la respuesta remota y debe verificarse de nuevo si cambia.
- Las pruebas automatizadas usan respuestas simuladas para el servicio; no demuestran el comportamiento CORS real.
- La aplicación se comprobó manualmente con datos reales de Apple en desarrollo y en `vite preview`, incluyendo el acceso directo a una ruta profunda de episodio. Esto valida ese recorrido en los dos servidores locales probados, pero no garantiza el comportamiento futuro de Apple ni el de otros orígenes.
- Queda pendiente verificar el rewrite de rutas y las peticiones desde el dominio del despliegue real.
- Mantener en el README las pruebas realizadas y la alternativa de AllOrigins.

## Referencias

- [Documentación de AllOrigins](https://github.com/gnuns/allOrigins).
