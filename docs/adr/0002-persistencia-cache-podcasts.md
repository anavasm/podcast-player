# ADR 0002: Persistencia de la caché de podcasts

- **Estado:** aceptado.
- **Fecha:** 2026-12-20.
- **Ámbito:** listado de podcasts y detalle de cada podcast.

## Contexto

El enunciado solicita almacenar el listado y el detalle de cada podcast en el cliente y no volver a solicitarlos hasta transcurrido un día. La caché debe sobrevivir a recargas. El proyecto utilizará React y TypeScript, con un tiempo estimado de 15 a 20 horas, por lo que la solución debe ser sencilla de implementar, comprobar y explicar.

Existe experiencia previa con TanStack Query para consultas, caché y reintentos, pero su caché en memoria no garantiza persistencia tras una recarga.

El enunciado no distingue expresamente entre solicitudes correctas y fallidas. **Se acuerda como supuesto del proyecto** que el periodo de 24 horas se cuenta para cada recurso desde su última respuesta correcta. Un fallo puede reintentarse sin esperar un día y no inicia ni renueva ese periodo; tras una respuesta correcta comienza un nuevo periodo.

## Decisión

Utilizar **TanStack Query con persistencia en `localStorage`**, mediante las utilidades oficiales de persistencia. Cada recurso tendrá una clave estable: una para el listado y otra para el detalle de cada podcast.

Se elige esta combinación porque permite aprovechar una herramienta conocida para coordinar solicitudes y reintentos, aporta persistencia entre recargas y evita desarrollar una caché completa desde cero. Para el volumen esperado de esta prueba, `localStorage` se considera suficiente, sujeto a comprobación con datos reales.

La configuración acordada es:

- Restaurar la caché mediante `PersistQueryClientProvider` y el persistor asíncrono oficial compatible con `localStorage`, evitando solicitudes mientras se restaura. El persistor síncrono oficial está obsoleto.
- Configurar `staleTime` de 24 horas por consulta desde la última respuesta correcta. Evitar invalidaciones, solicitudes forzadas u otras opciones que vuelvan a solicitar datos válidos antes de tiempo.
- Ajustar `gcTime` al menos al valor de `maxAge` de persistencia y comprobar la restauración. `maxAge` afecta a la antigüedad de la caché persistida en conjunto; no sustituye la caducidad individual de cada consulta.
- Configurar explícitamente hasta tres reintentos tras el intento inicial, con las esperas predeterminadas de TanStack Query: aproximadamente 1, 2 y 4 segundos. La política reintenta los errores lanzados por la consulta, también los HTTP permanentes si se convierten en error; hay que comprobar `response.ok` para que `fetch` trate una respuesta HTTP no satisfactoria como fallo. No tratar los errores como respuestas correctas ni renovar la fecha de éxito tras un fallo.
- Conservar la última respuesta válida si falla una actualización, también tras restaurar la caché. Para ello se persisten las consultas con datos disponibles, incluso si su estado es de error, sin modificar la fecha del último éxito.
- Versionar la caché persistida y validar los modelos del listado y de cada detalle al restaurarlos, incluyendo la coincidencia del ID de detalle con su clave y una fecha de éxito no negativa ni futura. Si una consulta es inválida se registra y descarta, conservando el resto.
- Mantener los datos remotos en TanStack Query sin duplicarlos en Context API. El estado de navegación se aborda por separado en el ADR 0001.

La persistencia, las claves y la validación del listado y del detalle de cada podcast están implementadas.

## Alternativas consideradas

| Alternativa                     | Ventajas                                            | Motivo por el que no se elige                                                                                                |
| ------------------------------- | --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| TanStack Query solo en memoria  | Menos configuración y dependencias de persistencia. | No conserva la caché al recargar la aplicación.                                                                              |
| Caché propia con `localStorage` | Control directo y menos dependencias externas.      | Exige implementar y probar caducidad, serialización, errores, estados de solicitud y reintentos.                             |
| TanStack Query con IndexedDB    | Almacenamiento asíncrono con mayor capacidad.       | Añade complejidad de integración que no se justifica para el volumen esperado; se reconsiderará si las mediciones lo exigen. |

## Consecuencias

**Ventajas**

- Se reutilizan respuestas válidas entre navegaciones y recargas, reduciendo solicitudes innecesarias.
- Una herramienta conocida gestiona la caché y los reintentos, con menos lógica propia que mantener.
- Las claves por recurso permiten controlar de forma independiente el listado y cada podcast.

**Costes y limitaciones**

- Se añaden dependencias y configuración; la persistencia no funciona correctamente por el mero hecho de instalar TanStack Query.
- `localStorage` depende del navegador, tiene cuota limitada y puede estar bloqueado o ser borrado. Si no está disponible, los datos pueden utilizarse en memoria, pero no se garantiza su reutilización tras recargar.
- El almacenamiento subyacente de `localStorage` es síncrono, aunque se utilice el adaptador asíncrono oficial. El tamaño de las respuestas y la frecuencia de escritura deben comprobarse.
- La sincronización entre pestañas, las escrituras pendientes al cerrar rápidamente y la ausencia de solicitudes duplicadas entre pestañas no se dan por garantizadas; se comprobarán y documentarán sus límites.
- Las 24 horas desde una respuesta correcta son una interpretación acordada del enunciado, no una aclaración oficial.
- Si el reloj del dispositivo retrocede, una fecha de éxito puede parecer futura y provocar que se descarte esa consulta al restaurar; sin conexión no estarán disponibles esos datos descartados. Esta validación no se aplica al `timestamp` general de la instantánea.

## Verificación

Las pruebas automatizadas cubren la reutilización y caducidad del listado y detalles independientes, también tras restaurar un cliente nuevo; los reintentos y la conservación del último éxito tras un fallo; y la espera a que termine la restauración. También cubren versiones incompatibles, datos o fechas persistidas inválidas y errores simulados de lectura, escritura y borrado en `localStorage`.

La comprobación manual en desarrollo y `vite preview` confirmó que, tras cargar los datos de un podcast, recargar la ruta de episodio no genera solicitudes adicionales y que la navegación entre episodio y podcast funciona sin conexión cuando hay caché disponible. Esta comprobación puntual no mide la caducidad exacta de 24 horas ni la independencia temporal entre varios detalles.

Queda pendiente comprobar:

- La caducidad de 24 horas de cada recurso y la independencia de varios detalles mediante mediciones controladas con respuestas de Apple.
- El comportamiento al cerrar o recargar rápidamente y entre pestañas.
- El volumen real y los límites de almacenamiento en el navegador.

## Referencias

- [Persistencia de TanStack Query](https://tanstack.com/query/latest/docs/framework/react/plugins/persistQueryClient).
- [Valores por defecto de TanStack Query](https://tanstack.com/query/latest/docs/framework/react/guides/important-defaults).
- [Persistor síncrono obsoleto](https://tanstack.com/query/latest/docs/framework/react/plugins/createSyncStoragePersister).
