# Mapa de Libotown (viaje rápido)

Encargo de Francisco del 1-12-2026, con una imagen de referencia (`referencia-directorio.jpg`: un «Directorio de Libotown» con
«Tu bloque» y el «Gran Hotel» en corte, carteles por planta y «Ir ahora» abajo). La imagen es una guía de estilo y de
distribución, no un recurso: no se usa de fondo ni se recortan sus textos (CLAUDE.md, «Fidelidad con maquetas»).

## Lo que pide (resumen de su especificación)

1. **Botón de acceso en el HUD** (`MapTriggerButton`): compacto, icono de mapa y la etiqueta «Mapa», arriba a la izquierda junto
   a volver (`SceneBackButton`), respetando la zona segura de arriba. Un punto `--accent-terracotta` si hay algo pendiente en otra
   zona (un encargo de don Celestino, el café, una nota nueva de un vecino).
2. **El diálogo** (`LibotownMapModal`), con `ModalShell` y el título «MAPA DE LIBOTOWN»:
   - un lienzo de proporción fija con la ilustración del barrio (o un sustituto limpio mientras llega) y **seis marcadores**
     colocados por porcentaje: Tu Piso, La Última Página (el café), Gran Hotel, Casino, Almacén y Vecinos;
   - el sitio actual, marcado («Estás aquí» o borde verde bosque); el elegido, con el borde reforzado y la sombra dura; y un punto
     terracota en los que tienen algo pendiente;
   - abajo, el nombre del sitio elegido, una línea que lo describe y el `Button` principal «Ir ahora» (sin efecto si ya estás ahí).
3. **Navegación**: los sitios, centralizados (id, nombre, descripción, escena de destino, coordenadas y si tienen aviso). «Ir
   ahora» cierra el mapa y va **directamente** al destino, sin pasar por las escenas de en medio, con un fundido rápido (250–300
   ms) a `--bg-wood-dark` en la capa `--z-transition`; la pantalla de carga entera solo si hace falta cargar. Al saltar, la
   cámara y los controles de la escena anterior se limpian y se cierra lo que hubiera abierto.
4. **Aceptación**: se abre y se cierra desde todas las escenas 3D sin romper el lienzo ni dejar etiquetas visibles detrás; ninguna
   etiqueta de marcador se sale ni se pisa a 375 px; y al llegar por el mapa, volver sigue siendo coherente.

Antes de escribir código: revisar el gestor de escenas y proponer los archivos que se crean o cambian para el salto directo sin
fugas de memoria en los lienzos.
