# ADR 0004: Descripción del podcast desde la caché del listado

- **Estado:** aceptado.
- **Fecha:** 2026-12-20.
- **Ámbito:** descripción del podcast en las barras laterales del detalle de podcast y de episodio.

## Contexto

El enunciado solicita mostrar la descripción del podcast en su barra lateral. La aplicación obtiene el top 100 mediante el RSS JSON de Apple y el detalle y los episodios mediante `lookup`. La estrategia de persistencia se recoge en el [ADR 0002](0002-persistencia-cache-podcasts.md).

En el listado, `feed.entry[].summary.label` proporciona la descripción del podcast cuando está presente; el modelo `PodcastSummary.description` la conserva como texto o `null`. Una URL de detalle, sin embargo, puede abrirse directamente sin haber visitado el listado, y el top 100 no cubre todos los podcasts.

Se consultaron el listado y el lookup de 11 podcasts repartidos por sus posiciones 1, 10, 20, 30, 40, 50, 60, 70, 80, 90 y 100. Los 11 tenían un `summary.label` no vacío en el listado; ninguno presentaba un campo identificable como descripción en el objeto del podcast de su lookup. **Esta comprobación no demuestra que nunca exista dicho campo en otros podcasts ni garantiza que todos los listados incluyan descripción. La descripción de un episodio es un dato distinto.**

Un ejemplo revisado fue `Switched on Pop` (`934552872`): su lookup incluía el podcast y 20 episodios. El objeto del podcast no incluía descripción, aunque los episodios sí tenían campos descriptivos. Otro podcast de la muestra no incluía `feedUrl`, por lo que acudir al feed tampoco sería una solución universal.

## Decisión

Para mostrar la descripción del podcast, **reutilizar únicamente el listado ya disponible en la caché de TanStack Query** y buscar el podcast por su ID. Si existe una descripción no vacía, mostrarla como texto; si no, mostrar «Description unavailable». La regla se utiliza en las vistas de detalle de podcast y de episodio.

La vista observa la clave del listado existente mediante `useCachedPodcastDescription`, con la consulta deshabilitada para no iniciar una solicitud. No utiliza props de navegación como fuente, no consulta el `feedUrl` ni procesa su XML para esta finalidad. La descripción se deriva para la presentación y no se copia al resultado cacheado del lookup ni a Context API. Los datos del listado y del detalle conservan sus propios tiempos de actualización.

La lectura puede devolver datos del listado que sigan presentes en caché aunque hayan caducado: no provoca una solicitud ni renueva `dataUpdatedAt`, y la descripción podría estar desactualizada. La restauración, la validación y la persistencia siguen sujetas al ADR 0002; una caché ausente, descartada o no persistida no proporciona descripción.

## Alternativas consideradas

| Alternativa                                                     | Ventajas                                                   | Motivo de la decisión                                                                                                           |
| --------------------------------------------------------------- | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Pasar la descripción desde la tarjeta al navegar                | Sencilla para la navegación desde el listado.              | No cubre por sí sola el acceso directo; leer la caché existente evita depender de props o del estado de navegación.             |
| Solicitar el listado al entrar en detalle si no está disponible | Podría aportar descripción en una primera entrada directa. | Se ha acordado no hacer una petición adicional solo para esta información;                                                      |
| Leer y procesar el XML de `feedUrl`                             | Algunos feeds podrían contener la descripción del canal.   | Añade peticiones, análisis XML y dependencia de CORS y de terceros; además, no todos los lookups observados incluyen `feedUrl`. |
| Buscar la descripción en el propio lookup                       | Evitaría otra fuente si Apple la ofreciera.                | No apareció en el objeto del podcast en los 11 ejemplos revisados. No se deduce que sea imposible en otras respuestas.          |

## Consecuencias y limitaciones

- La navegación desde el listado suele disponer de la descripción correspondiente, siempre que el campo exista y la entrada permanezca en caché.
- Una URL directa puede mostrarla si se restaura la caché del listado y contiene el ID. Sin esa caché, se mostrará el estado de ausencia.
- Se acepta esta limitación para simplificar la solución, pero **no se garantiza el requisito de mostrar la descripción para todos los accesos**. El README documenta esta limitación y no la presenta como cumplimiento universal.
- No se debe mostrar la descripción de un episodio como si fuera la del podcast. React representará el texto sin interpretar HTML; la sanitización del HTML de episodios se trata aparte en el hito 5.
- Las comprobaciones de datos anteriores son una muestra puntual, no pruebas de la aplicación ni garantía del contrato futuro de Apple.

## Verificación

- Las pruebas automatizadas comprueban la selección por ID, la ausencia de caché o descripción, el acceso directo con caché restaurada y la actualización de la descripción al cambiar el listado. La vista de episodio también usa el hook de lectura de la descripción cacheada.
- También comprueban que leer el listado cacheado, incluso caducado, no inicia una petición ni modifica los datos del detalle, y que las etiquetas se presentan como texto.
- La vista de episodio ya está implementada y se incluyó en la comprobación manual de navegación con datos reales y caché disponible. Esa comprobación no garantiza la disponibilidad de la descripción en accesos directos sin caché del listado. Las pruebas automatizadas tampoco sustituyen la verificación en el navegador.

## Referencias

- [Listado RSS JSON de Apple](https://itunes.apple.com/us/rss/toppodcasts/limit=100/genre=1310/json).
