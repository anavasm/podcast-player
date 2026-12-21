# ADR 0001: Estado de navegación con Context API

- **Estado:** aceptado.
- **Fecha:** 2026-12-19.
- **Ámbito:** navegación de la SPA e indicador de la cabecera.

## Contexto

El enunciado exige un indicador en la esquina superior derecha durante la navegación cliente y que desaparezca al completar la transición.

La aplicación tiene un alcance reducido y no necesita una solución global generalista. Con la intención de gestionar el estado del servidor mediante TanStack Query, duplicar los datos remotos en Context API añadiría complejidad sin aportar valor.

El indicador de navegación es una necesidad concreta del enunciado que requiere coordinar la cabecera con las páginas, mientras que React Router gestiona la ubicación y sus parámetros. Se elige Context API para compartir ese estado de interfaz entre componentes separados, sin utilizarlo como caché ni como indicador global de todas las peticiones.

El contexto no es imprescindible técnicamente para una aplicación de este tamaño. Se acepta esta coordinación explícita porque permite utilizar Context API para una responsabilidad real y acotada.

## Decisión

Utilizar **`BrowserRouter` en modo declarativo** y un contexto propio, **`NavigationContext`**, gestionado por **`NavigationProvider`**. La cabecera muestra `NavigationIndicator`, que consume el estado del contexto.

El contexto coordina la navegación señalada por los componentes conectados a él; no representa todas las peticiones de la aplicación ni almacena datos de podcasts o episodios.

### Contrato de navegación

- El proveedor almacena un único destino pendiente, formado por ruta, búsqueda y fragmento. Expone `isNavigating`, `beginNavigation` y `finishNavigation`.
- `NavigationLink` inicia el seguimiento de un destino del mismo origen diferente de la ubicación actual. No lo inicia para clics cancelados, modificados, con un botón distinto del principal o dirigidos a otro contexto de navegación mediante `target`.
- El proveedor escucha `popstate` y registra como destino pendiente la ubicación del navegador.
- `useFinishNavigationWhenReady` solicita la finalización para la ubicación actual cuando recibe `true`. El proveedor solo la finaliza si esa ubicación coincide con el destino pendiente.
- El listado, el detalle de podcast y el detalle de episodio comunican que están listos cuando termina la restauración y disponen de datos, de un error final o de una consulta pausada. El detalle de episodio comparte la consulta del podcast y selecciona de sus resultados el episodio solicitado. No se introduce un retardo artificial, por lo que una transición rápida puede terminar sin que el indicador llegue a pintarse.

`BrowserRouter` no proporciona al contexto automáticamente el inicio y el fin de todas las transiciones: el seguimiento depende de estas señales explícitas. El indicador utiliza `isNavigating` y expone un mensaje visualmente oculto mediante una región de estado.

## Alternativas consideradas

| Alternativa                                                 | Motivo para no elegirla                                                                                                                                                                                                                                                                                                     |
| ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| React Router en modo de datos con loaders y `useNavigation` | Proporciona mecanismos específicos para gestionar transiciones y datos. Para el alcance de esta aplicación, se ha considerado que introducir ese modelo y su configuración supondría más complejidad de la necesaria, especialmente teniendo en cuenta la intención de utilizar TanStack Query para el estado del servidor. |
| Utilizar un estado global de peticiones para el indicador   | Una petición o revalidación en segundo plano no implica necesariamente que el usuario esté navegando. Mezclar ambos conceptos podría activar el indicador fuera de una transición.                                                                                                                                          |
| Gestionar el estado en la cabecera y pasarlo por props      | Evita un contexto, pero obliga a coordinar mediante el árbol de componentes señales originadas en enlaces y páginas distintas.                                                                                                                                                                                              |
| No crear contexto propio                                    | Es una alternativa válida para una aplicación pequeña. Se prefiere el contexto porque da una responsabilidad concreta y compartida al estado de navegación, sin convertirlo en un almacén global de datos.                                                                                                                  |

## Consecuencias

El indicador se ha diseñado para cubrir las interacciones conectadas a él —enlaces de navegación y eventos `popstate`— y la finalización comunicada por las páginas. Se acepta este alcance para mantener la solución proporcionada al objetivo de la prueba, junto con las limitaciones documentadas sobre navegaciones instantáneas y destinos pendientes.

**Ventajas**

- Se utiliza Context API para una responsabilidad concreta de interfaz, sin gestionar la ubicación del router ni almacenar datos remotos.
- Una finalización de un destino distinto del pendiente no desactiva el indicador de la navegación más reciente.

**Costes y limitaciones**

- Se añade coordinación entre los enlaces, el proveedor y las páginas. Los cambios de ubicación no señalados mediante `NavigationLink` o `popstate` no inician el indicador automáticamente.
- El destino se identifica por su URL, no por un identificador único de intento. Dos navegaciones al mismo destino no se distinguen entre sí.
- Una navegación hacia una ubicación que no llegue a notificar su finalización puede dejar el estado activo. Las transiciones rápidas pueden no mostrar el indicador visualmente.

## Referencias

- [Estado de navegación en React Router](https://reactrouter.com/api/hooks/useNavigation).
