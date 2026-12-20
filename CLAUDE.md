# BookShelf · guía para trabajar en el proyecto

Este archivo lo lee Claude Code al empezar cada sesión en esta carpeta. Lo comparten **dos cuentas de Claude y una de
ChatGPT** (Codex; Francisco, 15-12-2026) que trabajan por turnos en este mismo ordenador y en esta misma carpeta, sin ver la
conversación de las otras. Todo lo que una cuenta sepa, decida o deje a medias solo llega a las demás a través de este archivo,
`docs/ESTADO.md` y git. Donde diga «la otra cuenta», es cualquiera de las otras dos. ChatGPT entra por `AGENTS.md`, que le manda
leer este: las reglas se escriben **solo aquí**; `AGENTS.md` se toca si cambia la forma de trabajar o de publicar.
La especificación completa está en `SPEC.md` (una sección por versión; la cabecera dice la versión vigente).

## 0. Traspaso entre cuentas (obligatorio, sin que Francisco tenga que pedirlo)

**Al empezar una sesión**, antes del primer cambio:
1. Leer `docs/ESTADO.md` entero (estado, pendientes y la bitácora, la entrada más reciente arriba).
2. Ejecutar `git log --oneline -15` y `git status`. Si hay commits posteriores a la última entrada de la bitácora,
   o cambios sin commit, los hizo la otra cuenta: revisarlos (`git show`, `git diff`) y no deshacerlos.
3. Si Francisco empieza con un encargo, hacerlo; si hay algo a medias de la otra cuenta que le afecte, decírselo.

**En cada commit** (cuando Francisco lo pida):
1. Añadir en `docs/ESTADO.md` una entrada arriba de la bitácora con el formato de ese documento (fecha, cuenta: «Claude» o «ChatGPT»,
   versión, qué se hizo, qué queda a medias o sin verificar, decisiones nuevas de Francisco) y actualizar «Estado
   actual» y «Pendiente».
2. Incluir `docs/ESTADO.md` (y `CLAUDE.md` si cambió) **en ese mismo commit**. El hash no hace falta escribirlo:
   ya está en `git log`.

**Reglas nuevas**: si Francisco da una instrucción que deba valer más allá de la tarea («a partir de ahora…»,
«nunca…», «siempre…», una preferencia de diseño o de trabajo), escribirla en el apartado que toque de este archivo
en ese momento, aunque no haya commit todavía. Lo que no esté aquí, la otra cuenta no lo sabe.

**Sesión sin commit**: si se trabaja y Francisco no pide commit, antes de terminar anotar igualmente en la bitácora
lo que queda sin commit y por qué (el archivo se queda en disco y la otra cuenta lo leerá).

**Nunca a la vez**: si al empezar hay cambios sin commit que no están descritos en la bitácora, preguntar a
Francisco antes de tocarlos (puede que la otra cuenta esté trabajando en ese momento).

## 1. Reglas de trabajo (las pone Francisco, el dueño del proyecto)

- **Foco lector** (20-12-2026). A Francisco le preocupa que las propuestas se alejen del núcleo de la app. Al proponer una mejora, explicar dónde encaja y cómo ayuda a leer, gestionar la biblioteca o recordar lo leído.
- **Revisión por evidencias, sin entrar en previews** (actualizado el 15-12-2026). Francisco pide ahorrar uso. Solo generar o grabar vídeos si los pide expresamente, incluso si una instrucción anterior los mencionaba. Desactivar la grabación en las pruebas.
  Cada entrega incluye recorridos reales de la interfaz, capturas comparables a 360 y 390 si hay cambios visuales, las comprobaciones relevantes con sus fallos y limitaciones y la versión o commit correspondiente.
  Enviar al chat las capturas principales y, cuando se hayan pedido, los vídeos. No basta con decir la carpeta de `qa-report/`.
  **Antes de fusionar con `main`, esperar su aprobación de esa entrega concreta.** Al aprobarla: commit si falta, fusionar
  con `main` y comprobar el despliegue de producción. Si hay cambios posteriores a lo revisado, indicarlos y volver a
  validar lo afectado. Aprobar este flujo no aprueba ninguna versión.
- **Todo en español**: respuestas, resúmenes, botones, mensajes de commit y comentarios de código. **Nunca en inglés**,
  ni una frase suelta ni en el cuadro final (Francisco lo recordó el 2-11-2026).
- **Commits y subidas, solo cuando se pidan** («haz el commit», «súbelo»). Subir `main` **despliega en producción**
  (Vercel). Nunca forzar el push ni reescribir historia publicada.
- **Sin líneas `Co-Authored-By`** ni firmas de IA en commits ni PR.
- **El nombre es Libotown** (Francisco, 15-11-2026; «BookShelf» era provisional). Se escribe «Libotown», sin subtítulo (confirmado el mismo día: las minúsculas son solo del dominio, `libotown.es`, y del logo). El
  icono lo da él: no inventarlo (los iconos salen de su material con `scripts/libotown-iconos.mjs`, §136.5). Lo interno sigue con «bookshelf» (`bookshelf:v1` y demás claves, `bookshelf:auth`, el
  IndexedDB, las cachés `bookshelf-`, `assets/bookshelf/`, `package.json`, el repositorio, Vercel y Supabase) y no se renombra
  sin una migración pensada y aprobada por él. Dominio: **libotown.es** (registrado en IONOS; Francisco, 15-11-2026). **Desde la
  1.136.1** (Francisco, «Hazlo ya») la dirección de antes redirige a libotown.es (308, todo menos `/sw.js`, que allí se despide;
  SPEC §136.7). Las direcciones de producción están en `src/domain/direcciones.js`.
- **Pantallas de carga, siempre la escena de Libotown** (Francisco, 15-11-2026: «cambia las pantallas de carga de la app para
  que utilicen la nueva escena de libotown y que como mucho cambie el mensaje de adonde te redirijen»): toda pantalla de carga
  de la app (al abrirla, al entrar en el piso, el edificio, el hotel y sus salas, el café…) es la misma escena que la del
  arranque (§136.5): el logo de Libotown sobre el marrón `#351c0e`, en el mismo sitio y tamaño. **Lo único que cambia es el
  mensaje**, que dice adónde vas. No volver a pantallas de carga propias de cada sitio (fondos, dibujos, barras o colores
  distintos).
- **Supabase**: nunca exponer claves de servicio ni secretas; no desactivar RLS. Las migraciones nuevas van en
  `supabase/migrations/` y **las aplica Francisco** en el SQL Editor. Desde el 1-11-2026, si él lo pide («hazlo tú»):
  abrir el SQL Editor del proyecto en el panel del navegador (él inicia sesión), pegar la migración comprobando su
  SHA-256 con el archivo, y que él pulse «Run» (el control de permisos no deja ejecutar en producción desde aquí);
  después, comprobarlo con la clave pública (las tablas nuevas deben dar «permission denied» al anónimo, no «not found»).
- **No manejar contraseñas** ni iniciar sesión en cuentas.
- **No borrar datos del usuario.** Al probar en el navegador, usar perfiles de prueba (Playwright con su propio
  `localStorage`), no sus datos reales. Si algo no cuadra con lo esperado, puede ser que él esté usando la app:
  no «arreglar» sus datos.
- **No cambiar** la paleta del Ático ni las reglas de recompensas, piezas, cajas y pity.
- **Figuras ocultas desde la 1.67** (decisión de Francisco del 1-11-2026, «Ocultarlas, sin borrar»): las figuras, el
  Ático, las Cajas Sorpresa, el Guardián y sus sellos no se ven en la app (`FIGURES_ENABLED = false` en
  `src/domain/figures.js`) mientras él decide cómo integrarlas; su lugar lo ocupan los tickets y la tienda del bajo.
  No se borra ningún dato de figuras. No volver a mostrarlas sin que lo pida.
- **Figuras SVG provisionales retiradas** (1.58.1, decisión de Francisco): el Pequeño Viajero, el Bardo del Viento y la
  Hechicera de Eea no deben volver como coleccionables ni sustituirse por otro marcador. Las cuentas antiguas conservan
  su inventario; se filtran con `RETIRED_FIGURES` (`src/domain/figures.js`).
- **Comunidad en el cuaderno de cuero** (1.60, decisión de Francisco): el panel de la comunidad usa el cuaderno con
  anillas (`NotebookShell`) y pestañas de papel en todas sus hojas, según sus maquetas; no volver a la tarjeta lisa. Se
  conserva «Visitar» (desde el 9-11-2026 abre el piso del lector). Una maqueta con una figura retirada no la recupera.
  **Desde la 1.62 (decisión de Francisco, paquete `material-diseno/social-radio/`)**: tres pestañas principales,
  Lectores / Salón / Clubes, visibles a 360 px sin desplazamiento; Perfil y Mi rincón se abren desde el avatar propio
  (no se pierde ninguna función). Sustituye a «se conservan las cinco pestañas» de la 1.60.
  **Desde la 1.237** (Francisco, 9-12-2026: «Eliminar la opción de mi rincon» y «Eliminar tambien por ahora ls clubes»): **sin
  «Mi rincón» ni Clubes**, ocultos sin borrar nada (`CLUBES_VISIBLES` y `RINCON_VISIBLE` en `src/features/social/ocultos.js`, a
  `false`). No volver a mostrarlos sin que lo pida; cómo hacerlo, en SPEC §237.1.
  **«Tu perfil»** (1.239, punto 4 del encargo del 9-12-2026; maqueta aprobada con «el personaje sale descentrado de los marcos y
  del eje principal»): una sola hoja (`src/features/perfil/`) con Aspecto, Nombre y Privacidad y un solo «Guardar»; se abre desde la
  placa de arriba del Menú de tu piso y desde tu avatar de la Comunidad. Sustituye a «Mi perfil y avatar» y a «Lo que ven tus
  amigos». El personaje y los retratos, siempre centrados en su marco y en el eje del escaparate. **La privacidad del tablón también
  va ahí** (Francisco: «estaba muy oculta en su sitio»): lo que ven tus visitas, recibir post-its y el permiso de lo que dejas en
  otros tablones; el menú del tablón la conserva.
- **Tu piso, solo en 3D fuera de Decorar** (1.240, punto 9 del encargo del 9-12-2026; Francisco quiere quitar la vista
  isométrica «salvo en Decorar»): tu ventana de la fachada y el telefonillo llevan a tu piso 3D (`onOpenMiPiso`, el mismo salto que
  el mapa). No volver a abrir la isométrica de tu piso desde el edificio. **«Tu mudanza»** (los 6 muebles de inicio de una cuenta
  nueva) va en Decorar (`MudanzaPiso.jsx`; eligió «Llevarlo al piso 3D»). Los datos de ropa, personaje y misiones no se borran.
- **Rediseño del menú de Decorar, «Modo Catálogo de Madera»** (Francisco, 10-12-2026, con maqueta; se hará como 1.241, después de
  la 1.240): liberar la habitación 3D, nada de textos cortados, todo a un pulgar a 360–390 px, **sin tocar la lógica** (colocar,
  arrastrar, girar, guardar, obras y salas). Paleta caoba / pergamino / esmeralda / miel con los tokens `--arte-*` (nunca `#000`);
  botones con borde de 2 px `--arte-tinta`, sombra dura de 2 px y al pulsar bajan 2 px sin sombra. Fuera el cartel fijo «Decorando:
  arrastra…» (como mucho, una nota que se va a los 3 s). Arriba «← Volver», «Obras · usados/máximo» y un ojo que esconde toda la
  interfaz (solo queda el ojo, semitransparente); a la derecha un carril de caoba con Deshacer, Cuadrícula y «En el piso»; con un
  mueble elegido, una barra encima del cajón con Girar, Guardar y «✓ Listo» en esmeralda; abajo, un cajón de madera con remaches y
  pestañas físicas Tu cuarto | Terracita | Galería, categorías en iconos cuadrados (**desde la 1.242**, Francisco: todas a la vista, la activa en miel
  sin ensancharse y su nombre debajo; cada una con un dibujo propio, no un mueble), «Objetos | Pintura» cuando toca y una balda de tarjetas de pergamino con «×N». Plan de archivos y estado, enseñado el
  10-12-2026 (respuesta en la conversación; `docs/ESTADO.md`, «Pendiente» 7). **Hecho, aprobado y publicado en la 1.241.0** (SPEC §241): «Paredes y suelo» pasa a ser dos categorías, **Paredes** y **Suelos**, cada una con «Objetos | Pintura»; las obras
  se abren desde la píldora de arriba. Interfaz nueva de Decorar, solo en `decorar-madera.css` (bajo `.ep--madera`).
- **Visita social** (decisión de Francisco del 9-11-2026; sustituye a la fachada y al vídeo de la 1.62): «Visitar» abre directamente el piso actual del lector (`VisitaLector` → `VisitaPiso`). El rincón heredado, su vídeo y sus recursos están retirados: no volver a enlazarlos. Se puede ver el piso de los vecinos y de quien sigues (`piso_visita`, migración `20261119120000_piso_visita.sql`, la aplica Francisco), con comunidad activa y sin bloqueo. Volver lleva al origen: Comunidad, salón o edificio. **La biblioteca del visitante** enseña solo lo que el lector tiene expuesto en el mueble y lo que decide compartir (9-11-2026; `piso_expuestos`, migración `20261121120000_piso_expuestos.sql`), en solo lectura.
- **Tablón libre** (paquete «Tablón v2», 9-11-2026): composiciones libres de notas, libros y citas, privadas por defecto. **El tablón va montado en el escritorio del ordenador**, por encima del monitor, y se mueve con él (decisión de Francisco del 9-11-2026, «para que no se pierda»): ya no es un mueble que se coloque aparte, y se pulsa por separado del monitor. Con relieve y con su contenido nítido, no con la resolución baja de la escena. **El ordenador no abre el tablón** (no es una app suya; decisión de Francisco del 9-11-2026): se entra tocando el tablón, o desde «Tablón» en el Menú del piso. Tocarlo abre primero una **vista para mirar** (propia o de un visitante, como los libros de la estantería) y un botón discreto «Diseñar» pasa a editar, solo para el dueño. Las notas son objetos distintos entre sí (adhesiva, hoja rayada, ficha, cita mecanografiada, libro, correo). Monitor y tablón son objetos independientes: lo decide lo primero que se ve bajo el dedo, y la mesa, la pared o el hueco no abren ninguno. Lo público es una copia aparte, publicada con vista previa. Los post-its (texto plano ≤ 200, uno al día por remitente y destinatario en UTC) sustituyen al libro de visitas, que queda como archivo privado, y son, junto con los dibujos, la **única excepción a «sin texto libre»** entre vecinos; exponer uno exige permiso de quien lo escribió. Regalar no cambia. **Dibujos** (decisión de Francisco del 9-11-2026, levanta el veto al dibujo libre): quien visita puede dejar un dibujo en vez del post-it (comparten el cupo de uno al día) y el dueño puede dibujar en su tablón. Se guardan como trazos validados, nunca como imagen, con paleta cerrada y solo Deshacer y Empezar de nuevo. Se deja **la hoja o la forma** recortada: elige quien dibuja y el dueño puede cambiarlo al clavarlo. Mismas reglas que un post-it: solo lo ve quien lo recibe hasta clavarlo, exponerlo exige permiso de quien lo dibujó, y se puede retirar, denunciar y bloquear. Sin relleno, pinceles, capas, colores libres ni importar imágenes. No añadir fotos, colaboración en directo ni adornos de pago.
- **Paquete `material-diseno/social-radio/`** (1.62): se implementa por bloques, enseñando capturas al terminar cada uno
  antes de seguir (decisión de Francisco). Orden: 1) comunidad y tarjetas públicas, 2) asientos del salón y visita,
  3) radio y continuidad en el EPUB, 4) clubes.
- **Minijuego «La librería del puerto»** (prototipo, decisiones de Francisco del 31-10-2026):
  - Se entra desde una 7.ª app del ordenador.
  - Sin encargos: los libros no se distinguen.
  - Estrellas por movimientos: terminar, mínimo + 2, y mínimo sin pistas.
  - El ranking usa un nivel generado cada semana; el mes suma las semanas; en caso de empate gana quien llegó antes.
  - Distinción en el perfil para el top 3 semanal y el mensual.
  - Nada pasa a la app ni a Supabase sin su aprobación (plan en `docs/qa/libreria-puerto.md` §9).
- **Prototipo «El edificio del puerto»** (decisiones de Francisco del 1-11-2026):
  - Tu piso es una habitación isométrica que se decora y está en un edificio de 3 plantas × 2 pisos.
  - **No sustituye** al rincón ilustrado ni a su visita.
  - Visitas en diferido; el directo, más adelante.
  - Reparto en edificios **al azar** (confirmado el 1-11-2026):
    - Solo entran los perfiles con la comunidad activada.
    - Se llenan primero los edificios con hueco y la puerta se elige al azar.
    - Lo decide el servidor.
  - **Entrada en la app:** la tablet del Salón pregunta entre «Comunidad» (lo de antes) y «El edificio del puerto»; no se
    quita nada.
  - Catálogo gratis: no toca recompensas, cajas ni pity.
  - Sin texto libre: solo sellos de frase cerrada.
  - Otros cambios en a qué lleva la tablet del Salón Social necesitan su aprobación.
  - Del vídeo de referencia se toma el género, nunca su arte.
  - **Más personalidad** (encargo del 1-11-2026, por bloques con capturas entre uno y otro: 1) fachada que se vea como
    un edificio de verdad, 2) piso y personalización más integrados, con un catálogo lo más intuitivo y orgánico
    posible, 3) sets de sagas). **Sets de sagas**: nombre propio y un guiño («Para quien leyó …»); muebles originales
    que evocan la saga, nunca portadas, logos ni diseños oficiales. Primera tanda: Alas de sangre, Mistborn, El nombre
    del viento, Una corte de rosas y espinas y El archivo de las tormentas.
  - **Fachada** (1-11-2026): según una foto de un edificio clásico mostaza que pasó Francisco (estilo, no copia). En
    la azotea, el cartel «AQUÍ NO HAY QUIEN LEA» (guiño a «Aquí no hay quien viva»), con letra propia de píxeles:
    nunca el logotipo de la serie. Por las ventanas, siluetas de frente (`windowView.js`); al tocar una, la vista se
    asoma y entras.
  - **Controles del piso en el mismo pixel art** (1-11-2026, a Francisco las píldoras HTML le desentonaban):
    - marcos de píxel e iconos propios (`pixelUi.js`);
    - telón tramado dentro del dibujo;
    - «Decorar» y la luz en las esquinas de la habitación, y las herramientas flotando junto al mueble;
    - el catálogo es una balda de madera de la que se arrastran los muebles.
    - No volver a botones redondeados sueltos alrededor del piso.
      **Excepción, el HUD de tu piso** (Francisco, 5-12-2026, «Sí, opción A», encargo «variante B»): «Al edificio» y el mapa,
      cápsulas de pergamino gemelas, y abajo dos piezas flotantes, «Registrar lectura» en miel y Estantería · Decorar · Menú en una
      cápsula de pergamino, con el radio `--radius-lg` y sus tokens `--hud-*` (`src/theme/tokens.css`). Solo ahí; el resto sigue
      con esquinas de píxel en escalón. El botón del mapa de tu piso pasa a tener fondo (en las demás escenas, Libo sin caja).
      **Pulido del 6-12-2026 (1.215.0)**: lo que flota sobre la escena (carteles de la hucha, el calendario, el huerto, «Toca para
      registrar») se coloca con `colocarCartel` (`src/features/pisoLab/cartelFlotante.js`), que nunca lo mete bajo «Al edificio»
      ni el mapa (zona de 110 px como poco; si lo señalado queda debajo, se desvanece). Lo que va sobre la fila de abajo se sube con
      `--plab-dock` (la tarjeta del libro elegido, a 18 px). Libo y sus monedas, 4 px por encima de la cápsula de la derecha.
  - **Pantalla completa** (2-11-2026, «que la app ocupe toda la pantalla sin dejar un borde encima»): en el móvil, el
    edificio (portal, piso, tienda) llena la pantalla hasta arriba, con su color bajo la barra de estado; nada de hojas
    con un hueco encima.
  - **Portal sin carteles** (2-11-2026): sin el título «El edificio del puerto» ni «Tu puerta… Toca una puerta para
    entrar» (queda solo para lectores de pantalla), y sin la tarjeta «Tu buzón»: el correo (sellos, regalos y firmas)
    es un **buzón dibujado junto al portal** del que asoma una carta con el número; al tocarlo, una nota de papel.
  - **Cuenta del fundador** (2-11-2026): la cuenta de Francisco tiene muchos más tickets y los místicos para probar,
    con el script `supabase/scripts/cuenta_fundador.sql` (a mano, solo su cuenta). Es la única excepción a «los
    tickets solo se ganan leyendo»; no se extiende a nadie más sin que lo pida.
  - **Regalo a la pareja de Francisco** (3-11-2026, lo pidió él: le ayuda a probar en iPhone): 200 tickets y un
    compañero legendario, el dragoncillo de escamas rojas, una sola vez. Se dio a mano en el SQL Editor con un script
    fuera del repositorio (el correo nunca va a git). Es una excepción puntual: no se repite ni se amplía a nadie más
    sin que Francisco lo pida.
    El 2-12-2026, también a petición suya, dos piezas de miniatura (para probar la 1.192): +180 Plumas y dos veces
    `piso_miniatura_avanzar`, a mano en el SQL Editor; pasó de 1 a 3 piezas. Igual de puntual.
  - **Compensación a Patri** (Francisco, 3-12-2026: «no es mi pareja la que tiene error el alias de la persona es PATRI creo
    [...] para que cuando puedas le des 200 monedas y alguna pieza de miniatura»): por lo que le pasó al pagar en el almacén,
    +200 Libocoins y dos piezas de miniatura (+180 Plumas y dos veces `piso_miniatura_avanzar`), una sola vez, con un script
    fuera del repositorio que Francisco pega en el SQL Editor (el correo nunca va a git). Excepción puntual: no se repite ni se
    amplía sin que lo pida. **Aplicada el 3-12-2026** (Claude la pegó con el SHA-256 comprobado y Francisco pulsó «Run» una vez):
    Patri quedó con 239 Libocoins, 20 Plumas y 3 piezas.
  - **Vista «dentro de la habitación» por defecto** (1-11-2026):
    - el piso, a pantalla completa, con la balda (o los sellos) abajo;
    - se puede cambiar a la vista de ficha y queda recordado en el dispositivo.
  - **Sets de sagas en la balda** (1.64, §64): pestaña «Sagas» con un set cada vez (`SETS` en `catalog.js`). Cada
    mueble nuevo del catálogo necesita su fila en `piso_catalogo` con una migración nueva (la prueba de paridad lo
    exige); la de las sagas es `20261102120000_edificio_sagas.sql` y la aplica Francisco.
  - **Economía de muebles** (aprobada el 1-11-2026, «Sí a todo»; plan y fases en `docs/qa/economia-muebles.md`):
    - inventario con copias;
    - tickets, una moneda aparte de las Cajas de figuras, que solo se ganan leyendo (nunca con dinero);
    - tienda, rarezas que se animan al tocarlas y sorteo con probabilidades visibles y pity;
    - sagas que se desbloquean al terminar su libro;
    - primero regalar y cambiar entre vecinos, y el mercado abierto solo después.
    - Lo colocado hoy pasa a ser de cada uno. Inventario y tickets, en el servidor.
    - Se hace por fases, con capturas entre una y otra. Hasta que cada fase esté hecha sigue valiendo «catálogo gratis».
  - **Librería en miniatura, por piezas** (Francisco, 29-11-2026: le pasó la foto de un kit de miniatura de tienda con plantas,
    «es una miniatura lo que quiero que recrees» y, entre mueble especial o montarla por piezas, «Sí, por piezas»; plan en
    `docs/qa/miniatura-libreria.md`). Un adorno de «encima» (`miniaturaLibreria.js`) que se monta en 6 piezas. Se puede
    colocar a medio montar y se ve tal como va (también a quien te visita). Es «especial»: no se compra, no sale en sobres,
    no se regala ni se recicla. Es un contador aparte, sin tocar las reglas de recompensas, piezas, cajas y pity de las
    figuras. Del kit, solo el género (tiendecita con arcos de abanico, columnas, hiedra, macetas, silla y pizarra): nunca su
    nombre, sus placas, su buzón, su gato ni su decorado.
    **Las piezas salen de las misiones del día, con Plumas** (Francisco, 29-11-2026: «Y si lo ligamos a las misiones para que
    se incentive el uso de todas las funciones de la app y que esos puntos usen esta moneda que te paso. Que haciendo todas
    misiones puedas tener una pieza cada 3 dias»; eligió las cuatro recomendadas; sustituye a «una pieza por cada día en que
    apuntas lectura»): **las misiones del día se rehacen por toda la app** (tres al día; **una de ellas siempre es apuntar una
    lectura** y las otras dos rotan entre el café, el hotel, la Comunidad, el tablón y tu piso); **cada misión da 10 Plumas** y
    **una pieza cuesta 90** (las tres del día, una pieza cada 3 días). **El premio de hoy se queda**: hechas las tres, la prenda
    (o los 5 Libocoins con el armario completo), y además las Plumas. **Las Plumas** son la moneda de Olmo, para las piezas de
    todas las miniaturas (también las que vengan); su moneda es el dibujo que pasó él (`../libotown-marca/olmocoin.webp`,
    recortado de su material, nunca redibujado); nunca se compran con dinero ni pasan entre cuentas. **Desde el 3-12-2026**
    (Francisco) **se pueden cambiar Libocoins por Plumas, con tope** (nunca Plumas por Libocoins); ver «Más miniaturas, en cola».
  - **Más miniaturas, en cola** (Francisco, 29-11-2026: «vamos con las otras miniaturas que te dije»; eligió las cuatro
    recomendadas): **al acabar una miniatura empieza la siguiente**, con las mismas Plumas (90 por pieza, 6 piezas cada una) y
    las acabadas se quedan. Después de la librería: una **casa victoriana** inspirada en «El tutor» de Robin Schone (fachada de
    ladrillo, mirador iluminado con escritorio, pluma y tintero, farola de gas, verja de hierro e hiedra) y un **barquito
    pirata en una botella** inspirado en el anime tipo One Piece (colores vivos, sombrero de paja colgado del corcho, mapa del
    tesoro y farolillo). Solo guiños y género, con toque cozy: nunca personajes, logos, barcos reconocibles ni escenas. Antes
    de partirlas en piezas, **enseñarle las dos acabadas** (capturas sobre la mesa baja) y esperar su visto bueno.
    **Tras ver la 1.172** (Francisco, 29-11-2026): **el barco «mucho más espectacular»**; **las miniaturas, con un sitio físico en
    tu habitación**: una **vitrina de cristal con baldas iluminadas que enseña sola todas tus miniaturas** (acabadas y la que
    montas) y, al tocarla, se ven de cerca una a una; **la primera vitrina llega gratis** con tu primera miniatura (especial: no se
    vende, no se regala ni se recicla) y **otros modelos de expositor, a la venta con Libocoins en el almacén**. **Decorar, en 3D**:
    «cuando le das a decorar te abre la versión antigua de la app» (la isométrica, con el personaje y las mascotas de antes, y
    confunde): Decorar pasa a ser la misma habitación 3D vista desde arriba, con la balda para arrastrar muebles, y la isométrica
    deja de salir en tu piso (sustituye a «la parte B se queda» en lo que toca a Decorar). **Hecho en la 1.173.0** (SPEC §173): el
    editor de siempre (`piso.js`) sobre la escena 3D desde arriba (`decorar3d.js`, `decorEscena.js`); la isométrica solo queda
    como respaldo de Decorar en un dispositivo sin 3D. Tras verla: «Quiero que se aprecien mejor los muebles y sea más dinámico y
    fácil de usar»; **hecho en la 1.174.0** (SPEC §174): más cerca, la cámara se gira, se inclina y se acerca con el dedo, acompaña
    al mueble elegido, y lo que se coloca cae con rebote y deja su huella. **Las misiones, con apartado propio y
    reconocible**: **don Celestino, como Libo, es quien te da las misiones**; sus imágenes y animaciones se
    recortan de su material, nunca se inventan ni se redibujan. **Sus imágenes ya están** (Francisco, 30-11-2026, pegadas otra vez en el chat: «guardalas tu»): `../libotown-marca/celestino.webp` (de cuerpo entero, con un libro verde; fondo casi blanco) y `../libotown-marca/celestino-poses.webp` (la hoja de poses, 1536 × 1024, con 22; **el cuadriculado del fondo va pintado en la imagen**, no es transparencia: al recortar, quitarlo desde los bordes hasta el contorno oscuro de cada pose, sin retocar el dibujo). Fuera de git, como las de Libo y Olmo. Las imágenes que Francisco pega en el chat sí se pueden guardar: llegan como archivo en la carpeta temporal de la sesión (`images/`) o en el historial de la conversación. **Plan aprobado** (Francisco, 30-11-2026, «Sí, así»): 1) sus 22 poses recortadas con un script (como las de Libo y Olmo) y elegidas según el momento (con café por la mañana, saluda al abrir, lee si quedan misiones, se alegra al hacer una, salta con las tres, duerme de noche; con movimiento reducido no cambia solo); 2) **«Los encargos de don Celestino»**, su apartado: una hoja de papel con él al lado, las tres misiones del día como encargos con su sello de «hecho» y «Ir» a donde se hacen, y abajo las Plumas con la moneda de Olmo y lo que falta para la pieza; se abre desde «Lo de hoy» de Libo y desde el Menú de tu piso; 3) **los avisos de las misiones los da él** con su pose (Libo sigue con las piezas y las cajas); 4) **su modelo 3D del taller del café, igual que el dibujo** (visera verde, gafas, barba blanca, chaleco verde, pajarita roja, mandil marrón). Sin servidor, cifras ni migración. **Hecho en la 1.179.0** (SPEC §179): `scripts/celestino-poses.mjs`, `src/features/celestino/` (la hoja `EncargosCelestino.jsx` y el aviso `AvisoCelestino.jsx`) y `celestinoKit` en `cafe3d.js`; la hoja «Hoy en tu piso» del edificio se queda allí. **Tras ver la 1.179** (Francisco, 30-11-2026): «me gustaria que don celestino apareciera fuera como libo», es decir, a la vista en la pantalla como Libo en su esquina y no solo dentro de una hoja; eligió las dos recomendadas: **en tu piso, en la esquina de abajo a la izquierda** (frente a Libo; se mece, su pose según la hora y un papelito con los encargos que quedan; tocándole, sus encargos; solo en tu piso) y **los avisos desde su esquina** (se alegra o salta con un bocadillo, como Libo; donde no está, sigue el papelito de arriba). Hecho en la 1.179.0 (`CelestinoRincon.jsx`). **Al verlo** (Francisco, 30-11-2026): «Me gusta el concepto, pero siento que así pierde importancia libo, y, se satura un poco la vista»: **Libo sigue siendo el protagonista** y la pantalla no se llena de personajes fijos; se le proponen opciones antes de cambiarlo. Eligió **«Que se asome»**: Libo es el único fijo; don Celestino no está siempre, **se asoma por el borde izquierdo** (su pose «asoma», tras su poste) solo cuando tiene algo que decir —al entrar en tu piso con encargos pendientes, una vez al día, y al hacer uno—, unos segundos con su bocadillo, y se va; tocándole mientras está, sus encargos; el resto del tiempo se llega a él desde «Lo de hoy» de Libo y el Menú. Hecho en la 1.179.0 (`CelestinoRincon.jsx`, sin la esquina fija).
    **Otro sitio, «De visita»** (Francisco, 30-11-2026: «Don celestino me gusta pero todavía le buscaría otro lugar en la pantalla
    para que tenerlo sea divertido pero ni sature ni quede poco orgánico»; de tres maquetas eligió la A): en vez de asomarse tras
    un poste por el borde, **entra andando por el suelo de tu piso desde la izquierda** (su pose «camina»), se para, saluda o se
    alegra con su bocadillo y **se va andando de espaldas** por donde vino. Mismos momentos (al entrar con encargos, una vez al día,
    y al hacer uno), tocándole mientras está, sus encargos; Libo sigue siendo el único fijo. Descartadas: tras la barra de abajo y
    tras el cartel «Al edificio».
    **Las piezas, en una caja de cartón** (Francisco, 29-11-2026, tras ver las vitrinas: «la notificación de libo [...] se ve muy
    plana y sin alma. Me gustaría que todo el proceso de las miniaturas sea más artesanal, que puedas abrir una caja de cartón con
    la pieza dentro y se coloque en el expositor o donde la tengas»): cada pieza llega en su caja, que espera junto a tu puerta; Libo
    avisa con un albarán, no con un bocadillo plano; la caja se abre a mano (cada paso con su gesto, su objeto y su sonido) y la
    pieza vuela a su sitio (la miniatura colocada, tu vitrina o, si no tiene sitio, la balda de Decorar). No volver a montar la pieza
    sin caja ni a un aviso de solo texto. **La caja, física en 3D** (Francisco, al ver la primera versión: «Pero la caja querría que
    se viese físicamente en 3D no como una imagen plana»): es un objeto de la escena en el suelo de tu piso, se abre ahí mismo en
    3D (`caja3d.js`) y la pieza vuela en 3D hasta su sitio. No volver a dibujarla ni a abrirla en un lienzo o una imagen plana.
    **Cada miniatura, en un solo expositor** (Francisco, 2-12-2026, «Cada una en uno», tras la maqueta de `qa-report/caja-propuesta/`
    y la caja que en el iPhone de su pareja quedaba dentro de un mueble): con dos o más expositores, la hoja de la pieza pregunta
    «¿Dónde la enseñas?» y las seis piezas de esa miniatura van a ese; los demás expositores ya no la enseñan. Sustituye a «cada
    expositor enseña solo todas tus miniaturas» (1.172). Lo que no tiene expositor elegido va al primero. Al llegar, **la vista de
    la pieza en su balda se queda** hasta «Seguir» (con «Verla de cerca»), no 1,5 s. La caja nunca puede quedar dentro de un
    mueble ni tapada (`sitioDeLaCaja`, `despejar`).
    **La caja, también para lo comprado y lo regalado** (Francisco, 2-12-2026: «Me gusta mucho lo de la caja [...] Donde más
    podríamos introducir eso»; eligió «Almacén y regalo» y aprobó la maqueta de `qa-report/caja-mas-propuesta/`, «Sí, las dos»):
    lo que compras en el almacén llega a tu piso en una caja de cartón por pedido, junto a la puerta, con el aviso de Libo y su
    albarán; se abre a mano igual y sale cada mueble con «Colocarlo ahora» o a la balda (ya es tuyo al pagar: la caja es cómo
    lo recibes). El regalo de un vecino deja de ser un dibujo plano: es una caja 3D envuelta en papel verde con cinta dorada,
    se abre a mano (el lazo, el papel) y sale el mueble con de quién es, «Colocarlo ahora» o «Gracias».
    **Encargos para después de la caja del almacén y del regalo** (Francisco, 3-12-2026, mientras se hacía la 1.193; detalle en
    «Pendiente» de `docs/ESTADO.md`): 1) **«las animaciones de hacer todo con la caja siguen sin verse»** (en el móvil de su
    pareja): investigarlo y arreglarlo; 2) **una miniatura mucho más grande que las demás, inspirada en «El viaje de Chihiro»**
    (como siempre, solo el género y el ambiente: nunca personajes, nombres, logotipos ni decorados reconocibles; enseñarla en
    dibujo antes de partirla en piezas; **en dibujo desde el 3-12-2026**: la casa de baños de los farolillos, 2 × 2, y al verla
    Francisco pidió «que el dragón estuviese cayendo desde el cielo y se viese muy grande, sumado a lo que has hecho»: un dragón
    oriental de diseño propio, escamas añil y crin ámbar, nunca el blanco de la película, que baja de una nube sobre la chimenea;
    `src/features/edificio/miniaturaBanos.js`, aún fuera del catálogo y de la cola). Después: «Me gustaría que fuese más alta y
    espectacular, tanto que tuviese su propio expositor con luces y que sea parte de una colección especial que cueste más
    tickets»; rehecha más alta (roca con cascada, cinco plantas, el dragón en espiral) y con **su pabellón con luces**
    (`pabellonBanos.js`). Al preguntarle cómo se paga: «**Con plumas pero que esta traiga su pabellón incluido y que por lo mismo
    cueste más de conseguir, además añade el selector de miniatura para elegir cual quieres conseguir**». O sea: se sigue
    pagando con Plumas (nunca Libocoins), el pabellón viene con ella (no se vende aparte) y sus piezas cuestan más que las de las
    demás; y **se elige qué miniatura montar** (ya no solo la cola fija). Maqueta aprobada (`qa-report/selector-miniaturas-propuesta/`,
    «Si»): **150 Plumas por pieza** de la casa de baños y **el pabellón llega con su primera pieza**; las demás, 90. En el mismo
    mensaje: «añade una manera para que de manera limitada puedas cambiar libocoins por plumas para incentivar en el futuro las
    opciones de pago que den libocoins» (**sustituye a «las Plumas nunca se cambian por Libocoins»**: ahora sí, de Libocoins a
    Plumas, con tope; nunca al revés ni entre cuentas; cifras elegidas: **2 Libocoins por Pluma, de 10 en 10, hasta 30 Plumas a la
    semana**) y «añade una opción de preview de como quedaría la miniatura en tu hogar»
    (verla acabada en tu piso antes de elegirla, sin que se guarde nada). **Hecho en la 1.195.0** (SPEC §195, sin commit; migración
    `20270110120000_miniaturas_elegir.sql`, la aplica él).
    **Antes de continuar con la 1.195** (Francisco, 3-12-2026, tras ver sus evidencias): «Me gustaría que hicieras otra del mismo
    tamaño ambientada en Mistborn que sea kelsier y el gobernador peleando en grande espectacular y que sea especial también. Y otra
    inspirada en la arena de los juegos del hambre en llamas (te paso foto por si te sirve de referencia) con algo más que imagines.
    Y como las miniaturas ocupan más espacio quiero que pensemos en el sistema de ampliación de habitaciones para que tenga algo de
    progresión y me pueda ayudar como incentivo para el futuro relacionado con la parte de pago que acelere el progreso». O sea:
    **dos miniaturas especiales más, del tamaño de la casa de baños** (una de Mistborn, un duelo grande y espectacular; otra de la
    arena tropical de «En llamas», la isla con radios sobre el agua y la selva, más lo que se imagine), con la regla de siempre
    (solo género y ambiente: nunca personajes reconocibles, nombres, logotipos ni decorados; se le proponen en dibujo antes de
    partirlas); y **ampliar la habitación con progresión** (hoy fija, 9 × 9 y 40 muebles, también en el servidor), pensada para que
    algún día un pago **acelere** (no compre lo que no se puede ganar). Lo de pagar con dinero choca con «los Libocoins solo se ganan
    leyendo» y «las Plumas nunca se compran»: se le pregunta antes de diseñarlo. Primero, propuesta; nada se construye sin su visto bueno.
    **Decidido** (Francisco, 3-12-2026, «Si me parece todo bien», las cuatro recomendadas): 1) Mistborn, **«El duelo en la bruma»**:
    dos figuras anónimas sin rostro peleando en el aire sobre una plaza bajo lluvia de ceniza y sol rojo, con torres negras de
    agujas al fondo (un rebelde con capa de jirones de bruma y monedas en arco con líneas azules; un emperador alto de túnica
    blanca y negra), en **su urna de hierro y cristal ahumado con bruma**; nunca sus caras, su ropa ni la escena del libro.
    2) **«La arena de la laguna»**: laguna redonda con pasarelas de piedra irregulares hacia una isla con provisiones y una
    escultura dorada en concha (no un cuerno ni los radios rectos de la película), anillo de selva en sectores como un reloj,
    cascada, el árbol del rayo, niebla dorada y paracaídas con regalos; su expositor es **la cúpula de paneles hexagonales**.
    Las dos, especiales y del tamaño de la casa de baños (2 × 2); en dibujo antes de partirlas. 3) **La habitación crece por
    obras**: las paredes se corren y caben más muebles, en tres pasos de 10 × 10 a 12 × 12. 4) **Cada obra cuesta Libocoins y
    pide un logro**; el pago futuro venderá Libocoins para llegar antes (cambiará «los Libocoins solo se ganan leyendo» cuando se
    active, no ahora); sin esperas ni cuentas atrás. Cifras, en la maqueta, para su visto bueno.
    **Segunda vuelta** (Francisco, 3-12-2026, al ver láminas y maqueta): «La obra debería ser más cara y tener una interfaz más
    sofisticada sin perder nuestro diseño», «la maqueta de los juegos del hambre me gusta bastante no se si le haría algun cambio
    estetico extra», «la de mistborn es la que no termina de convencerme, sigo viendo demasiado planos a los personajes» y «querría
    que pudiesemos cambiar el sillón desde el que tienes la vista principal por si te compras otro que te guste más en el almacen».
    Respuesta, sin aprobar: figuras **esculpidas** (`src/features/edificio/esculpir.js`: formas redondas con luz, sombra y contraluz
    por cubito, cajas `plano`); en la arena, la caracola y la niebla esculpidas (la caracola, concha en espiral, no cuerno); obras a
    1200, 2800 y 6000 Libocoins (cifras propuestas) en una hoja de plano de obra con pasos y presupuesto; y cualquier butaca del
    almacén vale de sillón (`ROLES` de `esenciales.js`), con la maqueta de «Elige tu sillón». **Aprobado** («Sí, adelante»,
    3-12-2026) y **hecho en la 1.196.0 y la 1.197.0** (SPEC §196 y §197, sin commit; migraciones `20270111120000` y `20270112120000`
    sin aplicar, las aplica él).
    3) **el pago del almacén**: a una lectora («no es mi pareja», era Patri) «le han quitado dinero,
    hubo un fallo en el cálculo»; revisar la cuenta (precio, ofertas, albarán, tope del 60 %) y, si no hay error y fue un despiste, hacer la caja
    del almacén **más intuitiva y ligera** para evitarlos (maqueta aprobada el 3-12-2026, «Sí, constrúyela»: **hecha en la
    1.194.0**, carrito por cuenta y «Antes de pagar, mira esto»; la hoja va abajo, no en medio); 4) **la Lonja**: quitarla o dejarla apuntada para pasarla al 3D más
    adelante (proponerle cuál antes de quitar nada; sin borrar datos). **Decidido** (4-12-2026): «Prefiero quitarla por ahora,
    pero deja anotado por si en el futuro queremos rescatarla». **Cerrada en la 1.198.0** (SPEC §198): `LONJA_ABIERTA = false`
    (`hotel/lonjaCerrada.js`) y la migración `20270113120000_lonja_cerrada.sql` (devuelve los muebles de los puestos abiertos y
    quita los permisos; sin borrar nada). Para rescatarla: la bandera a `true`, los `grant` del final de esa migración y, mejor,
    pasarla al 3D. No volver a mostrarla sin que lo pida.
    **Dos encargos del 4-12-2026** (Francisco, con la foto de una estatua grande de coleccionista sobre una peana de cristal que
    brilla, solo como género: «el tema de las miniaturas me ha gustado mucho y el de las cajas también pero es cierto que acaban
    comiéndose espacio de la casa que no se si con las reformas será suficiente»): 1) «otra que sea más tipo como la foto pero de
    libo con una capa de bruma y ambientada en Mistborn»: **«Libo en la bruma»**, estatua de coleccionista de nuestro Libo (su ropa
    y su libro de siempre) con capa de jirones de bruma, sobre escombros de una ciudad de ceniza, empujando un abanico de monedas
    con líneas azules, en una peana redonda con anillo de luz; de la foto y del libro, solo el género y el ambiente (nunca sus
    personajes, símbolos ni escenas). **En dibujo** (`src/features/edificio/miniaturaLibo.js`, `qa-report/libo-estatua-propuesta/`),
    fuera del catálogo y de la cola, esperando su visto bueno antes de partirla en piezas y decidir cómo se consigue. Al verla:
    «libo quiero que se vea más espectacular»; **rehecha** (`qa-report/libo-estatua-propuesta/dibujo-2/`): Libo casi el doble de
    grande, en pleno salto sobre un remolino de bruma esculpido que le sostiene, la capa cayendo hasta la peana, un abanico de
    monedas desde la pata y un estallido de líneas azules desde el pecho; tan alta como la urna del duelo. Luego: «lo haría un poquito más espectacular con un detallado
    más acabado, que aproveche…» (el mensaje se cortó ahí); **tercera pasada** (`dibujo-3/`): solapas, botones, bolsillos, broches
    de la capa, cordones, mechones y rubor; el libro con cantoneras y cinta; y en la peana una ciudad de ceniza en ruinas
    alrededor del cráter (unas 61 000 cajas, 1,5 s al esculpir). Después: «Lo único que cambiaría ahora sería el libro que no
    me convence»; **el libro, rehecho** (`dibujo-4/`): ya no es una caja recta, sino abierto en su pata izquierda y vuelto
    hacia quien mira, como si lo enseñara (esculpido con `losa`, una caja girada), con renglones en una página y su corazón de
    píxel en la otra, la luz cálida que le sube a la cara, chispas y hojas sueltas que se lleva la bruma. Francisco: «Sí me
    convence»: **partida en seis piezas en la 1.199.0** (SPEC §199), como el duelo y la arena (150 Plumas, la última del selector). 2) «Pensar en
    otro tipo de reforma más motivante como la cafetería, que añada habitaciones o escaleras a otros pisos»: propuesta **«La casa
    crece»** (`qa-report/casa-crece-propuesta/`): **la galería de las miniaturas** (una sala nueva tras un arco donde van solas las
    miniaturas y especiales, sin ocupar tu habitación), **el altillo** (escalera de madera y media planta encima) y **la azotea**
    (la escalera sigue hasta arriba; plantas que crecen con lo que lees), metidas entre las tres obras como los niveles del café,
    cada una con Libocoins y un logro (cifras propuestas). Francisco: «**Me gustan las reformas**» (las tres de la maqueta, con
    sus cifras: galería 1500 Libocoins y 2 miniaturas acabadas, altillo 3500 y 10 libros terminados, azotea 7000 y 25 libros).
    Después pidió «añade al plan de reforma una terracita»: **la terracita** (`qa-report/casa-crece-propuesta/terracita/`), delante
    del cuarto tras una puerta de cristal con toldo a rayas: baldosas de barro, barandilla de forja con jardineras, mesa con dos
    sillas, plantas, farol y guirnalda de luces; va la primera de las nuevas, entre la primera obra y la galería (1000 Libocoins
    y 5 libros terminados, propuesto).
    Luego: «Lo que no me gusta de los libros terminados es que la gente podría engañar y terminarlos solo para las reformas»:
    **las reformas no piden libros terminados** (ni nada que se marque a mano de golpe); propuesto cambiarlo por días con los
    encargos de don Celestino hechos (el servidor cuenta uno por día y solo acepta hoy ± 1), esperando su respuesta.
    Antes de construir, proponerle cómo se guardan y se recorren las salas nuevas (hoy el piso es una sola habitación) y
    hacerlas por bloques con evidencias, empezando por la galería. **A construir** (Francisco, 4-12-2026: «Vamos con la 2, y cuando
    esten preparadas ponme a mi cuenta todas las reformas»): propuesta en `docs/qa/casa-crece.md`. Cuando estén hechas, **su cuenta
    recibe todas las reformas** (las tres obras y las cuatro nuevas, con la estatua de la segunda obra) con un script fuera del
    repositorio que él pega en el SQL Editor (su correo nunca va a git). Excepción puntual, como la cuenta del fundador: no se
    amplía a nadie más sin que lo pida. **Elegida la propuesta A, «Toda la casa a la vista»**: las salas en la misma escena 3D,
    pegadas al cuarto (galería tras el arco, terracita delante, altillo encima), se va andando de una a otra y las visitas ven la
    casa entera; no hacerlas como escenas aparte. **El requisito, miniaturas acabadas** (no libros terminados ni días): además de
    sus Libocoins, la terracita pide 1, la galería 2, el altillo 4 y la azotea 6 (las obras siguen con 1, 3 y 5).
    **La terracita y la galería, hechas en la 1.204.0** (SPEC §204; migración `20270117120000_casa_crece.sql`, la aplica él):
    `layout.salas` (solo la pone el servidor, `piso_reforma()`), muebles de suelo con `uid` único en toda la casa, y en Decorar
    una pestaña por sala. Siguen el altillo y la azotea. **Retocadas en la 1.205.0** (SPEC §205; Francisco, 4-12-2026, con capturas):
    la galería de **9 × 9 y 30 muebles** (pidió «7 × 12, 30 muebles»; crece hacia fuera desde el arco para no salirse por delante
    de un cuarto de 10 u 11 ni chocar con las vistas; migración `20270118120000_galeria_grande.sql`, la aplica él), verde también
    del lado del arco; «A la galería» en las herramientas de una miniatura de suelo o un expositor; las pestañas de Decorar,
    **abajo, encima de la balda** (no arriba: «es incomodo con los menus arriba»); las vistas de la terracita con vida (fases y
    nubes que pasan). Las portadas de Google en la escena 3D van por `/api/portada` (Google no deja usarlas de textura).
    **La galería es un museo desde la 1.206.0** (SPEC §206; eligió «Peanas fijas que se llenan solas»): un sitio fijo por
    miniatura (`SITIOS_GALERIA`, `galeriaMuseo.js`, los mismos en `piso_sala_paso_tapado`), con peana o columna, placa y cordones;
    nada de suelo encima y las especiales no van sueltas. Con salas, **acceso rápido** a cada habitación (también de visita): una
    plaquita colgada arriba a la derecha con un dibujo por sitio, sin letras (no volver a una fila de botones con nombre: «ocupan
    mucho espacio quiero que se vean más organicos y sutiles»). La terracita tiene **tres capas de fondo** (`CAPAS_VISTA`). **El sofá vuelve** como sillón.
    **Encargo del 5-12-2026** (Francisco, con capturas; tres entregas: 1.207, 1.208 y 1.209, cada una con sus evidencias):
    1) **Las ventanas, a la vista** (su pareja: «que los muebles como esos de las plantas no tapen las ventanas»; eligió «No dejar
    ponerlos»): en Decorar, un mueble de suelo más alto que el alféizar no se puede poner pegado a la pared delante de una ventana
    (aviso al intentarlo); lo ya colocado se queda hasta que se mueva y ningún piso deja de cargar (`ventanaLibre.js`, regla de la
    `guard`, no de `validateRoom`). 2) **El café que no se queda colgado al guardar** (a su pareja: «No se ha podido guardar»):
    reintentar con la sesión renovada y mensajes claros si falla la red. 3) **La hucha de las obras** («no veo la opción de las
    reformas»; eligió «Hucha en tu cuarto»): una hucha de cerámica en tu cuarto; al tocarla se acerca en 3D, se le echan monedas
    poco a poco (caen con su tintineo, se agita y se llena) y debajo dice la siguiente obra o reforma y cuánto falta; llena, se
    rompe con gracia y la obra queda lista. 4) **Un calendario de visitas y más formas de ganar Libocoins**, dejando sitio a la
    suscripción futura (eligió «28 visitas, sin racha»): cada día que entras suma una casilla, sin tener que ser seguidos y sin
    perder nada por saltarte uno; Libocoins casi cada día, algo mejor cada 7, y en la visita 28 **una miniatura de una película
    icónica**, elegida **«Bosque bajo la lluvia»**: una parada de autobús en el bosque, de noche y con lluvia, con un gran espíritu
    peludo esperando bajo un paraguas. Del ambiente de Totoro, solo el género y la atmósfera: nunca sus personajes, logotipos ni
    escenas copiadas; el espíritu es de diseño propio.
    **La hucha, hecha en la 1.208.0** (SPEC §208; migración `20270120120000_hucha.sql`, la aplica él): el cerdito encima
    de tu estantería (`huchaForma.js`), **de cristal** (Francisco, 5-12-2026: «podría ser de cristal, para que se vean las monedas llenarlo y ver así el progreso más fácilmente»: el montón de Libocoins sube dentro y se ve entero; no volver a la cerámica con ojo de buey), con **un indicador atractivo colgado encima** (Francisco, el mismo día: la tarjetita crema «afeaba la escena» y después «quiero que tengan indicadores atractivos encima cada uno»: la plaquita de madera con filete de oro, la moneda que gira, la meta, su tubo y el %, de un hilo dorado; no volver a una tarjeta crema lisa); **las monedas de dentro, sueltas** (el montón macizo con rayas «se ve muy raro, no natural»: una a una, inclinadas y apiladas) y **la hoja de cerca a juego con el indicador** (madera oscura con filete de oro, medallones, el tubo con la moneda en la punta y los montones de oro; la crema de antes «no me gusta estéticamente»); **todo pasa en la escena de tu cuarto, como la caja** (Francisco, al ver la versión con hoja aparte: «No querría que se viese en 3d en la habitación, con sus mecanicas integradas en 3d como la caja y demás, y, que veas el progreso facilmente como un milestone»; no volver a una hoja con su propio lienzo): la cámara se acerca (`cerdoHucha.js`, `HuchaEscena.jsx`), tocarla echa 10, llena se rompe a tres golpecitos y el camino de obras se ve como hitos; lo echado no se saca y se rompe solo llena; en Obras, lo de
    la hucha cuenta. La escalera de obras y reformas vive en `edificio/obras.js` (la misma que `piso_hucha_meta` del servidor).
    **El calendario, hecho en la 1.209.0** (SPEC §209; migración `20270121120000_calendario_visitas.sql`, la aplica él): colgado por
    dentro de la puerta de tu piso, con su indicador colgado encima (el sello de lacre con la huella de Libo y una cinta verde, «¡Hoy! +20» cuando toca; marcado, en papel con las visitas; no la tarjetita crema de antes) y, de cerca, **como el login diario de un juego** (Francisco, 5-12-2026: «podría parecerse más al de un login diario de un gacha para que sea más adictivo»: la fila de premios de la semana con las cobradas selladas, la de hoy de oro y la séptima un cofre, el botón de oro «¡Recoger!» y el gran premio de la 28 con sus cuatro semanas; no volver a los hitos sueltos), en la propia escena como la hucha (`calendarioPuerta.js`,
    `CalendarioEscena.jsx`); tocar la casilla de hoy la marca con el sello de la pata de Libo. **Es la quinta excepción a «los
    Libocoins solo se ganan leyendo»** (al elegir «28 visitas, sin racha»); las cifras de §209, **aprobadas** (Francisco, 5-12-2026, «apruebo las cifras»).
    «Bosque bajo la lluvia» (`miniaturaBosque.js`) es especial y solo se gana en la visita 28 de la primera vuelta: llega envuelta
    junto a la puerta y Libo la anuncia. **Más Libocoins leyendo**: +10 el día que apuntas lectura y +40 por libro terminado, hasta 3
    a la semana (lo cobra el servidor, `piso_ganados`); el hueco que queda es para que la suscripción futura acelere.
    **La botica del palacio** (Francisco, 6-12-2026: «una miniatura inspirada en lo más iconico de el anime de los diarios de la
    boticaria»; eligió las tres recomendadas): **la botica de un palacio oriental** (pabellón de columnas rojas y tejado verde de
    esquinas alzadas, la pared de cajoncitos de hierbas, tarros de porcelana, el mostrador lacado con recetas y sobres de papel, la
    balanza de latón, el ciruelo en flor, el secadero de bambú, farolillos), **especial y con su propio expositor** como la casa de
    baños (su vitrina de palacio: base lacada, fondo de seda con montes y luna, tejado verde con campanillas y un farol colgado;
    6 piezas a **150 Plumas**) y **Libo de aprendiz** (mandil de lino, moliendo hierbas en un mortero; en la mesa, una taza con una
    aguja de plata). Del anime, solo el género y el ambiente: nunca sus personajes, nombres, emblemas, ropa reconocible ni escenas.
    Aprobado el dibujo («Sí, pártela»): **partida en seis piezas en la 1.216.0** (SPEC §216), como la estatua de Libo, con su sitio en la galería.
    **Una economía que reconforte** (Francisco, 7-12-2026: «Que se sienta reconfortante y no frustrante las recompensas que se
    puedan conseguir en el día a día», con más paredes, colecciones y variantes de estantería y mesita; propuesta en
    `docs/qa/economia-reconfortante.md`). Eligió **empezar por lo diario** y aprobó, el mismo día: **el encargo de leer da 20
    Plumas** (los otros dos siguen con 10; sustituye a «cada misión da 10 Plumas» solo para ese); **«la hucha engorda»**: cada
    lunes, 1 de cada 20 Libocoins que haya dentro, como mucho 40 a la semana (**séptima excepción** a «los Libocoins solo se ganan
    leyendo»); y **regalos a mitad de camino en la hucha** (una pared nueva en la mitad de cada obra o reforma), que se hacen con el
    bloque de las paredes. Lo demás del bloque 1 no cambia cifras: el tique del día en «Lo de hoy», encargos que siempre se pueden
    hacer (y pedir otro una vez al día) y las misiones semanales a la vista en la hoja de don Celestino. **Hecho y publicado en la
    1.217.0** (SPEC §217; migración aplicada). **Las paredes, decididas** (Francisco, 7-12-2026, «Sí, las paredes»): **revestimiento
    × color** (eliges el revestimiento y lo tiñe uno de los colores): liso gratis; papel de rayas 60, de ramitos 90, friso de madera
    a media altura 120, ladrillo visto 150 y zócalo de azulejo hidráulico 150 Libocoins; dos colores nuevos, terracota y verde
    botella, a 30 cada uno. Se compra una vez y se queda. **Se compran en el almacén** (un muestrario de papel pintado en el almacén
    del Gran Hotel); en Decorar solo se eligen las que ya tienes (**desde la 1.242**, Francisco, 10-12-2026, «A»: **también se compran en «Pintura» de Decorar**, con su precio y la misma compra del almacén; los regalos de la hucha siguen sin venderse). **Los regalos a mitad de camino de la hucha son cinco paredes**,
    una por paso de la escalera: papel de mapas antiguos, paneles de biblioteca de madera oscura con molduras, papel de estrellas de
    noche, terciopelo con cenefa dorada y un mural del puerto al atardecer pintado a mano; no se venden. **Quien ya pasó la mitad de
    un paso** (también la cuenta de Francisco) **los recibe al entrar en su piso**, envueltos junto a la puerta. Primero, todas en
    dibujo en un cuarto, para elegir; luego el almacén y Decorar, con su migración. **Hecho, aprobado y publicado en la 1.218.0**
    (SPEC §218; migración `20270128120000_paredes.sql` aplicada). Siguen las variantes de estantería y mesita y las colecciones.
    **Las variantes de la mesita y de la estantería, aprobadas** («Sí, constrúyelas», 7-12-2026; `variantesLectura.js`, y la pareja
    de anime y la de fantasía en `variantesMundos.js`, C3 de `economia-reconfortante.md`): las
    doce, hechas en la 1.219.0 (SPEC §219; aprobada y publicada; migración `20270129120000_variantes_lectura.sql` aplicada). Ocho se venden en el
    almacén y **nunca se rebajan ni salen en sobres** (`sinRebajas`); cuatro son regalo de las obras (`HITOS_LECTURA`) y no se venden. La mesita se
    cambia en Esenciales pero **no es obligatoria** (`MESITA`, fuera de `ROLES`). Tu
    estantería es `mainShelf(room)` y tu mesita `readingTable(room)`: no preguntar por `id === 'estanteria'`. El interior de las baldas no se
    toca en ninguna variante (los libros, la balda de cerca y la hucha cuentan con esas medidas).
    **Varios paquetes, una caja más grande** (Francisco, 7-12-2026, para más adelante: «hacer que cuando tengas varios paquetes la caja
    que te espera sea más grande y puedas abrirlos mas rapido»): aprobado («Sí, constrúyela») y hecho en la 1.220.0 (SPEC §220): con dos o más, una sola caja
    grande que se abre una vez y «Guardarlo todo»; la miniatura única va siempre aparte, con su fiesta entera. No volver a abrirlos uno a uno con todos los gestos.
    **Las colecciones nuevas (C2), decididas** (Francisco, 7-12-2026): las dos primeras, **«El rincón de la abuela»** (mecedora de rejilla,
    costurero, radio de válvulas, aparador con puntillas y reloj de cuco; rehace la mecedora y la radio retiradas) y **«El estudio del
    escritor»** (secreter de persiana, máquina de escribir, lámpara de banquero verde, corcho de ideas y papelera de mimbre); **en dos
    habitaciones nuevas al fondo del ala nueva del almacén** (se alarga el ala, con su arco y su placa como las de ahora); **a 40 y 80**
    (el doble, como toda habitación especial) y nunca rebajados. Montadas en la 1.222.0 (SPEC §222): la mecedora y la radio pasan de sus
    talleres de antes al de la abuela; en las habitaciones del ala, «ver de cerca» no deja que la cámara salga por un tabique.
    **Los suelos nuevos, decididos** (Francisco, 8-12-2026: «suelos nuevos para acompañar las paredes nuevas que hicimos»; las cuatro
    recomendadas): **maderas** (parquet en espiga, tarima de nogal y tablas encaladas) y **baldosas** (mosaico hidráulico, barro
    hexagonal y terrazo); sin mármol ni moqueta. **Solo en el almacén**, en el mismo muestrario de las paredes (sin regalos de la hucha
    ni del calendario); se compran una vez y **traen dos o tres tonos** que se eligen en Decorar; **a precio de pared** (de 60 a 150
    Libocoins). Los tres de siempre siguen gratis. Primero, todos en dibujo en un cuarto, para elegir (`edificio/suelos.js`). Dibujo aprobado
    («Sí, sigue») y **hecho en la 1.224.0** (SPEC §224; migración `20270201120000_suelos.sql`, la aplica él): el muestrario se llama
    «de paredes y suelos» y el tono se guarda en `sueloTono`.
    **Todas las miniaturas a su cuenta y la galería, museo de noche** (Francisco, 8-12-2026: «quiero que le des a mi cuenta todas
    las miniaturas completas y que al menos una venga en paquete para grabar como se monta una maqueta. Y si es necesario ajusta el
    tamaño de la sala de miniaturas y añade alguna decoración adicional que haga que se vea super cozy y impactante la sala»): su
    cuenta recibe **todas las miniaturas acabadas menos la botica del palacio**, que **llega en paquete** (las Plumas justas para sus
    seis piezas: al llegar, cada pieza espera en su caja y se abre a mano), con un script fuera del repositorio que se pega en el
    SQL Editor (el correo nunca va a git). Excepción puntual, como la cuenta del fundador. **La galería crece** (con peana también
    para «Bosque bajo la lluvia») y se decora como **museo de noche**: focos cálidos sobre cada peana, apliques de latón, cuadros y
    vitrinas en las paredes, bancos de terciopelo, alfombras y plantas grandes.
    **Ver y girar las miniaturas** (Francisco, 8-12-2026: «añadas una opción para que si pulsas la miniatura en cuestión o expositor
    puedas ver la miniatura, poder girar facilmente las miniaturas, ya que hay varias colocadas de manera que no se realzan del
    todo»): en la galería, tocar una miniatura acerca la cámara, arrastrar le da la vuelta y dos botones la **giran en su peana** de
    cuarto en cuarto (la torre del dragón, media vuelta), **guardado en tu piso** (`giros`) y visto igual en las visitas; en la ficha
    del expositor, el dibujo se gira solo para mirarlo. Hecho en la 1.226.0 (SPEC §226; migración `20270203120000_giros_galeria.sql`).
    **El almacén, la cama y el huertecito** (Francisco, 4-12-2026: «mejorases la vista de los objetos cuando los ves en el almacén
    porque a veces se tapan los unos con los otros, añadas una cama y pensemos en un minijuego en 3D de cultivar tus semillas muy
    cozy y artesanal en macetas para tener tu propio huertecito»): **en la ficha del almacén, lo que tapa el mueble se vuelve
    velo** (no volver a dejar que otro expositor tape el que miras); **la cama vuelve de la reforma rehecha** (`cama.js`, mismo id,
    en el Dormitorio azul); hecho en la 1.200.0 (SPEC §200, sin commit; migración `20270115120000_cama_rehecha.sql`, la aplica él).
    **El huertecito** (`docs/qa/huertecito.md`): plantar con un gesto y un objeto por paso, nada que se muera ni rachas.
    **Decidido** (Francisco, 5-12-2026: «quiero que el huertecito tenga otra función, que si la persona cuida sus plantas y hace
    los minijuegos bien cuando las coseche recoja monedas extra diarias como recompensa»; eligió «La terracita», «Riego y sol»,
    «Cosecha diaria» y «Hasta 20 al día»): **en la terracita**, una jardinera de seis macetas a caballo sobre la barandilla (no
    quita casillas de muebles); crece una fase por día regado, **cada riego es un minijuego** (mantener y soltar en la franja
    verde, de 1 a 3) y **sus estrellas son la media**; hecha, da fruto cada día que la riegas y al recogerlo **2, 3 o 4 Libocoins
    según sus estrellas, +1 con sol** (si ese día has leído), **como mucho 20 al día**. Es la **sexta excepción** a «los Libocoins
    solo se ganan leyendo»; las cifras, propuestas, **pendientes de su visto bueno**. Semillas y usos de la cosecha, los
    recomendados (bienvenida, las de cada cosecha y los sobres de don Celestino; la maceta a tu piso, el herbario y regalar un
    ramito). **Bloque 1 hecho en la 1.210.0** (SPEC §210, aprobado el 5-12-2026 con sus cifras; publicado en `944e1bc`; migración `20270122120000_huerto.sql` **aplicada** el 5-12-2026).
    **La planta perfecta** (Francisco, 6-12-2026: «Si consigues una planta perfecta que tenga x porcentaje de salir, te de el doble
    de monedas y la puedas traspasar a tu hogar y te de un efecto durante un día aparte de ser decorativa»; eligió «1 de cada 5
    con 3★» y «Lectura con premio»): al madurar una planta **con 3 estrellas**, el servidor sortea **un 20 %** de que salga
    perfecta; perfecta, **cada cosecha da el doble** (dentro del tope de 20 al día) y **se puede llevar a tu piso** (deja la maceta
    libre) como adorno; **el día que la llevas, apuntar lectura da +20 Libocoins en vez de +10**, y brilla mientras dura.
    **Bloques 2 y 3 del huerto, decididos** (Francisco, 6-12-2026, «Vamos con los bloques 2 y 3 del huerto»; las cuatro
    recomendadas): **a tu piso solo va la planta perfecta** (las normales no: lo especial sigue siendo de la perfecta); **cosechar
    entera** arranca la planta madura y deja la maceta libre, y devuelve **semillas según sus estrellas** (1 o 2★, una; 3★, dos),
    **su lámina del herbario** la primera vez de cada planta y **un ramito**; **don Celestino da un sobre con una semilla cada día
    que haces los tres encargos** (primero, las plantas que aún no has cultivado), y **menta, tomatitos y lavanda salen solo de
    esos sobres**; **el ramito sale al cosechar entera** y se regala **uno al día** a un amigo o vecino: llega envuelto y queda como
    adorno (un jarrito con su ramito). Por bloques con evidencias: 2) las seis plantas, cosechar entera y el herbario; 3) los
    sobres de don Celestino y el ramito (**hecho en la 1.214.0**, SPEC §214: el sobre, si tienes la terracita, primero de lo que no
    está en tu herbario; el ramito, hasta 9 de cada, se regala desde «Un regalo» de la visita **aparte del mueble del día**).
    **Más vida en los menús, del huerto y el herbario** (Francisco, 6-12-2026: «dale más vida a los menús»; eligió «Huerto y
    herbario» con **movimiento** (entradas con rebote, todo quieto con «reducir movimiento»), **ilustración y color** (dibujos de
    píxel, papel y madera con tokens) y **personajes** (Libo asoma con frases de verdad, solo en los momentos buenos; si Libo
    descansa, no sale). En la sala, **el libro que eliges al sentarte pasa a ser el de ahora** y **el reloj se puede quitar**.
    **Otros encargos del 6-12-2026**: la sala de lectura enseña **el libro que lees de verdad** (el último que apuntas o eliges);
    **la sala, al estilo del HUD de tu piso** («Como tu piso»: cápsulas de pergamino y «Apuntar» en miel, otra excepción a las
    esquinas de píxel); **apuntar por página o por %** («Elegir página o %», en «¡Sesión completada!» y en «Registrar lectura»,
    recordado en el dispositivo); y **en la visita a un piso**, que no se solapen la plaquita de accesos y el nombre, y que se
    vean todas sus miniaturas, su hucha y sus plantas (solo mirar).
    **Las miniaturas únicas, premios de las reformas** (Francisco, 4-12-2026: «otra estatua esta vez con Celestino como el maestro
    mutenroshi musculoso y libo como Goku también muy musculoso, que sea una estatua única que solo se pueda conseguir al llegar al
    nivel intermedio de las reformas, las miniaturas únicas serán recompensas como de hitos de reformas»): **una miniatura única no
    se monta con Plumas ni se elige en el selector: se gana al llegar a un hito de las reformas de la casa** (cada hito, la suya).
    La primera, **una estatua de don Celestino, anciano maestro de artes marciales muy musculoso, y Libo, su alumno, también muy
    musculoso**, para el nivel intermedio. Como siempre con referencias, solo el género (maestro y alumno de artes marciales, el
    anime de lucha): nunca sus personajes, su ropa reconocible, sus símbolos, sus técnicas ni sus decorados; son nuestros don
    Celestino y Libo. En dibujo antes de nada; qué hito es «el intermedio», se le propone. **La pose, elegida** (4-12-2026, «La
    C», de cuatro): los dos de cara, lado a lado, sacando bíceps con los dos brazos; muy musculosos y definidos, con el píxel a
    la vista (`miniaturaMaestro.js`, píxel 0,014 y `pliegues` de `esculpir()`). **El hito, la segunda obra** («La segunda obra»;
    1.201, `premio` en `OBRAS` y `piso_obra_premio`): llega envuelta junto a la puerta y Libo la anuncia.
    **El aviso de una miniatura nueva, según su rareza** (Francisco, 4-12-2026, con una maqueta suya: «me gustaría que la
    notificación de que has conseguido una pieza saliese así para las unicas y de manera más sutil pero tambien siguiendo ese
    estilo para las otras, acorde a su rareza»): la maqueta es una tarjeta de marco dorado con la cinta «¡Nueva miniatura!», la
    pieza dentro de una vitrina iluminada con su nombre y la etiqueta «¡Única!», confeti y destellos, el albarán y «Ver en mi
    piso» / «Luego». Las únicas, así de entero; las demás, el mismo estilo con menos fiesta cuanto más corriente. **Hecho en
    la 1.202.0** (SPEC §202, `src/features/libo/AvisoLogro.jsx`): cinco niveles (pieza, nueva, especial, acabada y única); el botón
    de la única dice lo que hace, «¡Ver mi premio!» (abre su caja).
    **La barra de tu habitación y su aspecto** (Francisco, 4-12-2026, con una imagen de su habitación retocada: «quiero que se vea
    más como la imagen de referencia, y me gustaría que los menus de la pagina principal en tu habitación se vean asi»): la barra,
    hecha en la 1.203.0 (marco de madera, el libro con su cinta y su progreso, baldosas con dibujos de píxel a color); la
    referencia está en `qa-report/habitacion-referencia/referencia.webp`. La habitación no se toca (Francisco: «solo cambia el
    menú»). Después: «está mas cerca pero todavía no está con el estilo limpio de la referencia» (pocas líneas y poco contraste
    entre ellas: no volver a contornos claros, costuras llamativas ni un canto de páginas blanco) y «Dale un poco más de vida y
    diseño al registrar lectura, y que la barra de progreso salga más atractiva»: **el canto de las páginas es la barra de
    progreso**, dorado hasta donde vas, con la cinta del marcapáginas colgando de esa página y el tanto por ciento en dorado.
    **Tras ver la 1.174** (Francisco, 29-11-2026, «para cuando esté hecho todo lo que te pedí»; como las misiones esperan a sus
    imágenes, se empiezan ya): **el final de las escaleras del almacén tiene errores**; **en el almacén cuesta moverse por los
    pasillos tocando las zonas con el dedo**: mejorarlo; **al elegir otro color de un mueble no se aplica bien**; y le han pedido
    **poder decorar también las paredes que no se ven** (en Decorar 3D, las dos de delante que se quitan para mirar desde arriba).
    **Hecho en la 1.175.0** (SPEC §175): el color se ve al momento; lo colgado va en las cuatro paredes (la ventana, la puerta y
    el tablón, solo en las del fondo) y Decorar quita la pared que queda delante al girar; en el almacén, un rellano recto al pie
    de las escaleras y los toques que atraviesan las zonas llevan por el pasillo. Migración `20270107120000_paredes_de_delante.sql`
    (aplicada el 29-11-2026, «Me gusta, migración»).
    **Una sala señorial de miniaturas en el almacén** (Francisco, 29-11-2026, tras publicar la 1.175: «donde estan los expositores
    para comprarlos? EStaría muy divertido que hubiese una zona muy señorial que sea donde se ven los expositores y se puedan
    comprar en el almacen y puedas ver todas las miniaturas puestas»). Hasta la 1.175 el aparador y la torre estaban a la venta
    pero sin expositor en el almacén (ni en el Directorio). Aprobado («Sí, así») y **hecho en la 1.176.0** (SPEC §176; publicada el 29-11-2026, «Me gusta, publicar»): el
    Gabinete de las Miniaturas, pasada la puerta en arco de la placita, con la vitrina grande en el centro, los tres expositores
    con las tres miniaturas acabadas (el aparador y la torre se compran; la vitrina de cristal, de regalo, no) y su sección del
    Directorio. En el mismo mensaje: «tampoco veo lo que hablamos de las misiones y las monedas con el nuevo avatar de don
    celestino»; sus imágenes (el personaje y la hoja de 22 poses:
    leyendo, saludando, con café, con el gato, durmiendo…) están guardadas en `../libotown-marca/` desde el 30-11-2026.
    **Dos miniaturas más** (Francisco, 29-11-2026, en el mismo mensaje): «una inspirada en alas de sangre que sea espectacular
    pero sin perder ese toque cozy y otra que sea el bar iconico de como conoci a vuestra madre». Como siempre con referencias,
    solo el género y el ambiente (dragones y academia de jinetes; el bar de barrio de Nueva York de una comedia de amigos), sin
    nombres, logotipos, escudos ni decorados reconocibles. Van a la cola de miniaturas detrás del barco (con su migración).
    **Plan aprobado** («Sí, así», 29-11-2026): la de dragones, la torre de piedra de una academia de jinetes con un dragón
    grande dormido enroscado alrededor (alas medio plegadas, la cola rodeando la base), un estudio con chimenea y libros arriba
    y una ventana encendida; en la última pieza, el brillo de brasas en el pecho del dragón. La del bar, un bar de barrio de
    Nueva York en un semisótano: escaleras de bajada con barandilla, ladrillo visto, la barra de madera, el reservado de cuero
    rojo con la mesa del grupo, cuadros y la luz cálida del letrero (con un nombre inventado). Antes de montar las seis piezas
    de cada una, se le enseñan en dibujo. **Tras verlas en dibujo** (Francisco: «quiero que la del dragon sea mucho más
    espectacular e incluso de mas tamaño, y la del bar que tenga algo más de dimension»): la torre del dragón pasa a ocupar dos
    celdas (2 × 1) y el bar gana paredes altas, vigas, lámparas colgadas y un entresuelo. **Montaje aprobado** («Sí, móntalas»):
    van en la cola detrás del barco (30 piezas en total), con sitio en los tres expositores y en la urna del Gabinete; migración
    `20270108120000_miniaturas_dragon_bar.sql` (la aplica él). Hecho en la 1.177.0.
    **Moverse con el dedo y tu habitación libre** (Francisco, 30-11-2026, para después de la 1.177: «quiero que hagas la navegación
    en el almacen y todos los sitios más comoda para el dedo, que donde toques vayas porque hay zonas donde es muy complicado
    moverse, y, que en tu habitación se pueda girar toda la camara y andar por la habitación libremente si quieres ver otras zonas
    de la mimsa»): en el almacén y en todas las escenas 3D por las que se anda, **tocar un punto lleva ahí** (sin zonas donde cueste
    moverse); y en tu habitación, **la cámara gira entera y se puede andar libremente** por ella para ver otras zonas, además del
    sillón de siempre. **Hecho en la 1.178.0** (SPEC §178): `andarLibre.js` en el almacén, el casino y la sala de lectura (el café
    ya iba así); en tu habitación, la vuelta entera, andar tocando el suelo y «Volver al sillón». **Desde la 1.230.0** (Francisco,
    8-12-2026, «que elimines la opción de volver al sillón») ya no hay botón «Volver al sillón» de pie: se vuelve tocando el
    sillón o con «Tu cuarto» en los atajos, que además llevan **deprisa** (el triple y como mucho 1,6 s de camino; `ATAJO_VEL`).
  - **Sobres de la tienda** (1.67, «tipo gacha», decisión de Francisco del 1-11-2026): sobres de 1 y de 5 (el de 5
    con al menos un poco común), probabilidades visibles, pity y sorteo en el servidor. Animaciones con emoción pero
    honestas: sin falsos «casi», sin cuentas atrás, sin presión para seguir abriendo; con movimiento reducido, directo
    al resultado. Las misiones semanales pagan en tickets.
    **Sobres por tipo y temporada** (mismo día): cada sobre trae un grupo de muebles y hay sobres más caros con más
    probabilidad de lo mejor (`piso_sobre` en la migración y `SOBRES` en `economy.js`, siempre iguales). Aspecto de
    sobre de cartas, colgados en una pared.
  - **Tienda por dentro: el antiguo videoclub** (1-11-2026): mezcla de la idea de una tienda de sobres de un juego de
    cartas (pared de sobres, uno marcado, bocadillo con precio) con el videoclub de «Aquí no hay quien viva», en
    nuestro pixel art y con perspectiva. Tiene dependienta propia. Solo guiños y género: nunca arte, logos, decorado ni
    personajes (ni su parecido) de esas obras.
    **Desde la 1.68** (maquetas de Francisco, «muy plano» la versión 2D):
    - la tienda y su mostrador de cerca se dibujan con el mismo motor isométrico que los pisos (`shopRoom.js`), con
      profundidad, sombras y luz de tarde;
    - Sobres, Muebles y Reciclar son objetos de la escena (expositor, rincón del sillón, caja de reciclaje) con un
      letrero y su contorno encendido;
    - no volver a una fila de pestañas grandes que le quite protagonismo a la tienda.
  - **El café-librería del bajo** (encargo de Francisco del 11-11-2026; plan en `docs/qa/cafe-libreria.md`, por bloques con
    capturas): la tienda del bajo deja la venta de muebles (ya está el almacén del hotel) y **desaparecen los sobres/gacha y el
    reciclaje de su vista** (sin borrar inventario, tickets ni datos). En su lugar, un **minijuego importante de la app**: tu
    propio café-librería cozy en 3D, con el motor y el estilo de las salas del hotel, que se decora a tu gusto y sube de nivel de
    forma adictiva pero orgánica (sin castigos, rachas que se pierdan, energía ni cuentas atrás). Clientes que piden libros de tu
    biblioteca real; tu lectura mueve el café. Decisiones de Francisco: **moneda propia del café** (solo sirve ahí, nunca se
    compra con dinero); **cada nivel da una recompensa de tickets** y **cada día se ganan unos tickets extra según el nivel**
    para animar a jugar (**cuarta excepción** a «los tickets solo se ganan leyendo»; las cifras, con tope, las aprueba él y las
    cuenta el servidor); **subir de nivel desbloquea muebles nuevos y funciones** para mejorar el local.
    **Plan aprobado** (Francisco, 11-11-2026, «Sí, las recomendadas»; detalle en `cafe-libreria.md` §10): tickets **10 / 20 / 40 /
    60 / 100 al subir** (230 en total) y **1 / 2 / 3 / 4 / 5 al día según el nivel, tope 5 al día**, al atender al primer cliente;
    **la dependienta se queda como camarera**; **cinco niveles** (Rincón, Café, Librería, Altillo, Terraza y escaparate) **con
    tres hitos dentro** de cada uno; **los muebles del café solo se colocan en el café**; **nombre del café de una lista cerrada**
    (sin texto libre); **reciclar desaparece** con la tienda; con menos de 3 leídos, **el café presta los de «Leyendo» y «Quiero
    leer»**; la moneda se llama **granos** (nunca se compra, no se cambia por tickets ni pasa entre cuentas).
    **Revisión del bloque 3** (Francisco, 12-11-2026): **el café pesa más que el libro**. Cada bebida se prepara en **la barra
    en 3D, artesanal y cozy**, según lo que pide cada cliente, y **se le lleva a su mesa**. La receta tiene **cuatro
    elecciones en el nivel 1**: bebida (café o té), grano u hoja (suave o intenso), leche (sin, entera o avena) y un toque
    (nada, canela o miel); el bloque 4 desbloqueará más. **El libro es un extra**: se elige entre **pocas fichas atractivas**,
    no de la estantería entera. **Fallar se puntúa con estrellas** (de 1 a 3 según lo acertado): paga menos, pero nunca cero
    ni quita nada, y se ve qué se falló. **Un cliente excéntrico al día**, claramente distinto a los demás, con un pedido raro
    y más difícil de interpretar: con 3 estrellas paga **el triple** (unos 15 granos y 40 de reputación) y deja **una reseña
    dorada** en la pizarra.
    **Preparar el café, divertido y adictivo** (Francisco, 12-11-2026, literal: «quiero que el proceso de hacer el cafe sea
    divertido y adictivo, y que cada paso se sienta unico, tanto por los movimientos que haga el usuario como por los objetos
    que tenga que ver»): **cada paso de la barra tiene su propio gesto y su propio objeto** (p. ej., moler girando la manivela,
    apisonar, tirar de la palanca y mantener, cremar la leche inclinando la jarra, servir con pulso), nunca elecciones parecidas
    entre sí. Con las reglas de efectos de siempre: respuestas discretas, sonido propio sintetizado, silencio, volumen y
    movimiento reducido; sin trucos de presión ni falsos «casi»; todo con el dedo a 390 px. Si un cambio tocara la economía,
    las recetas o el servidor, consultarlo antes con él.
    **Refinado antes de los siguientes bloques** (Francisco, 12-11-2026):
    - **Exclamaciones** («para que la gente no se líe a causa del pixel art»): una «!» de píxel ámbar que salta **solo sobre lo
      siguiente que hay que tocar** (el cliente, la cafetera, el tarro, la manivela…), en los **niveles 1 y 2**; después, solo si
      alguien se queda parado. En Ajustes, «Ayudas visuales» para tenerlas siempre o nunca.
    - **Libros comprados en cajas** (idea de Francisco tomada del género de Tiny Bookshop; solo la mecánica, nunca su arte):
      lo que lees **desbloquea el título** en la distribuidora del café; con **granos** se compran **cajas por género** (o de
      un título concreto, más caras) con ejemplares de libros leídos; la caja llega al café, se abre y **se arrastran los lomos a
      las baldas**. **Solo se recomienda lo que está en la balda**, y cada ejemplar que se lleva un cliente paga granos de más.
      **Caja de bienvenida gratis** al abrir el café; sin ejemplares, «Solo el café» (cobra el café y solo pierde el punto del
      libro). **Cifras aprobadas** (Francisco, 12-11-2026, «Sí, esas cifras»; `docs/qa/cafe-libreria.md` §11): caja de
      género, 5 ejemplares por 10 granos; de un título, 3 por 9; +2 granos por ejemplar que se lleva el cliente (solo si
      encaja; si no, vuelve a la balda); bienvenida de 8 una vez; 12 huecos en el nivel 1. Se hace antes del bloque 4.
      **Los libros, cozy y acogedores** (Francisco, 12-11-2026): lomos distintos por título, juntos en una balda cálida, la
      caja con papel de seda, Pilar comentando y sonidos suaves de papel y madera; no volver a un panel frío de huecos.
      **Bloque 4, decisiones de Francisco (12-11-2026)**: se parte en **4a** (subir de nivel con recorrido de cámara,
      tickets de nivel y diarios, hitos, niveles 2–3: ventanal, vitrina, estanterías altas y chimenea) y **4b** (altillo,
      terraza y escaparate en la fachada). **Una receta nueva por nivel**, cada una con su gesto y su objeto: nivel 2
      chocolate caliente (bebida; remover en el cazo con el molinillo), nivel 3 nata montada (toque; batir girando), nivel 4
      vainilla (toque; rascar la vaina), nivel 5 bebidas con hielo (agitar la coctelera). **Tres hitos por nivel** (cada
      tercio de la barra, una vez, los cuenta el servidor): 1.º un mueble nuevo del café a la venta (nivel 2 de 40 a 90 granos,
      nivel 3 de 80 a 160), 2.º lo nuevo de la carta, 3.º 15 granos. **Huecos de balda por nivel: 12 / 18 / 30 / 36 / 42.**
      **El local crece con los niveles** (Francisco, 12-11-2026): en los **niveles 1 a 5** se va haciendo más grande la planta de la
      calle; en los **niveles 6, 7 y 8**, un **sótano** (bodega y tostadero) que crece en cada uno; **pasado el 8**, una **segunda
      planta** que también crece. **Cada planta tiene su cuadrícula de Decorar** y en ella se sientan clientes. **El espacio tiene
      que servir para jugar mejor, no solo para decorar** (más sitio, más rendimiento). Sustituye al «altillo en el nivel 4» del
      bloque 4b. Las cifras de los niveles 6 en adelante (umbrales, tickets y lo que rinde cada planta) las aprueba él.
      **Bloque 4b, cifras aprobadas** (Francisco, 12-11-2026, «Sí, esas cifras»): **nivel 4, el ala lateral** (se abre la pared
      de la derecha: cuadrícula 9 × 9), **vainilla** (rascar la vaina deslizando el cuchillo) y muebles de 120 a 200 granos (mesa
      larga, biombo de librería, lámpara de bankers; hito, piano vertical de adorno); **nivel 5, terraza y escaparate** (tres
      filas en la acera con toldo y farolillos, escaparate con tres de tus leídos **visible desde la fachada** y placa con el
      nombre del café), **bebidas con hielo** (agitar la coctelera de lado a lado) y muebles de 150 a 250 granos (mesa de hierro,
      silla de terraza, macetero largo; hito, farol de forja). **Clientes al día 6 en el nivel 4 y 7 en el 5, solo con al menos
      tantos asientos colocados** (si faltan, vienen menos, sin castigo y con un aviso amable de Pilar; nunca menos que en los
      niveles 1 a 3); el **tope diario de reputación** sube en proporción. Tickets, huecos e hitos, sin cambios.
      **El sótano, cifras aprobadas** (Francisco, 13-11-2026, «Sí, esas cifras»; `docs/qa/cafe-libreria.md` §14): **nivel 6, la
      bodega** (desde 10.000 de reputación), **7, el tostadero** (15.000) y **8, la sala de catas** (21.000; sus hitos hasta
      27.000); tickets al subir **80 / 90 / 100** (el tope de 5 al día no cambia); **hasta 8 / 9 / 10 clientes** con asientos (los
      del sótano cuentan); **48 / 54 / 60 huecos**; muebles de 200–300, 250–350 y 300–400 granos; 3.er hito de 20, 20 y 25 granos.
      **El tostadero**: un saco al día (no se acumula más de uno, sin plazo), recogido tirando de la trampilla del tambor; 5 tazas de
      «tueste de la casa» por saco, a +3 granos y +4 de reputación. **Chai con especias** (nivel 8, bebida; mortero, cuatro golpes)
      y **café brûlée** (nivel 8, toque; soplete en zigzag). Los niveles 1 a 5 y sus hitos no cambian. Por bloques con capturas:
      6a bodega, 6b tostadero, 6c sala de catas; migración en cada uno (la aplica él).
      **Mejoras de la casa y del café**: se le recomendó mantenerlas separadas con los puentes que ya hay (12-11-2026); sin
      decisión suya todavía.
    **Tras probar la 1.125 en producción** (Francisco, 13-11-2026, «esta genial»), por orden de importancia:
    - **El sonido del café, lo primero**: la música del café tiene que sentirse **cozy**, y **cada acción tiene que tener un
      sonido** que case con lo que se hace, atractivo y orgánico (andar, los clientes, servir, cobrar, decorar, la trampilla…,
      no solo la barra). Sonidos y música propios y sintetizados, con las reglas de efectos de siempre.
    - **Las indicaciones de la barra, más orgánicas**: hoy ocupan mucho; no deben tapar las herramientas.
    - **Sin hablar de lo de antes**: la app la usan, por ahora, solo Francisco y su pareja; los diálogos no mencionan los
      sobres, la reforma ni lo que había antes en el bajo.
    - **Portadas reales** de los libros en el juego: quiere saber si se puede o si pesaría demasiado (se le contesta antes de
      hacerlo). **Hechas en la 1.126** («Sí, haz las portadas en las fichas y el escaparate»; «mejóralas un poco»): en las
      fichas, la imagen; en el escaparate, la portada pixelada a 36 × 54 (con 10 × 15 no se reconocía).
    - **Jornadas de prueba para su cuenta** (Francisco, 13-11-2026: «Quiero que mi cuenta pueda jugar todo lo que quiera para
      probar yo todas las funciones del juego y ver cosas cambiar o no»): las cuentas de `cafe_probadores` (solo la suya, con
      `supabase/scripts/cafe_probador.sql`, a mano) juegan un día de prueba propio y, con todos atendidos, «Otra jornada» trae
      clientes nuevos; lo ganado (granos, reputación, niveles y sus tickets) cuenta igual y no se borra nada. Para el resto no
      cambia nada. No se extiende a nadie más sin que lo pida. **Ampliado a la cuenta de su pareja** (Francisco, 13-11-2026,
      al aplicar la migración: las dos cuentas, añadidas en el SQL Editor; los correos nunca van a git). **Subidas al nivel 3**
      (Francisco, 15-11-2026, «para probar los cambios rapido»): las dos cuentas de prueba, una vez, con
      `supabase/scripts/cafe_subir_nivel3.sql`, cobrando como al subir jugando (+40 tickets y +15 granos cada una). Es una
      excepción puntual: no se repite, no se sube a otros niveles ni se amplía a nadie más sin que lo pida.
    - **Pilar prepara lo que ya dominas** (Francisco, 14-11-2026, «Vale lo de pilar»; para que preparar no se haga
      repetitivo; detalle en `cafe-libreria.md` §15): cada bebida se domina con 12 servidas de 2 estrellas o más; entonces, tras
      elegir tú la receta, «Que lo prepare Pilar» hace los gestos en 3D (unos 3 s; con movimiento reducido, directo). Siempre se
      puede hacer a mano; el excéntrico y lo recién desbloqueado, a mano; paga lo mismo; el contador, en el servidor. Del resto
      de ideas (pedidos de grupo, días distintos, arte latte, habituales con ficha, pistas, maridaje, tertulia) **no le
      convencieron**: no hacerlas. **Se implementa junto con lo de los libros**, cuando esté preparado («vamos a preparar antes
      lo demás y lo hacemos en conjunto»).
    - **Los libros, igual de importantes que el café** (Francisco, 14-11-2026, «Si, me parece bien»; cifras en
      `cafe-libreria.md` §15.5): los clientes **solo piden lo que hay en la balda**, en tres partes (género, corto o largo, y
      para regalar / leer aquí / llevar), sin «tu favorito», «el autor que más lees» ni «el último que terminaste»; **una sola
      lista de categorías** (los diez géneros de la distribuidora, una sección de la estantería con placa por género, solo las
      que tienen ejemplares); estrellas con 4 aciertos de la bebida y 3 del libro (3★ con los 7, 2★ con 4–6); el ejemplar que
      se lleva paga **+4 granos**; **el reparto** repone cada mañana lo vendido ayer (hasta 10, a 2 granos, nunca a deber).
      Con las recetas en manos de Pilar, **el libro lo hace siempre el jugador**, así que Francisco pide **especial mimo**:
      «que quiero que le pongas especial mimo de detalle, sonido, atractivo visual y mecanicas para que sea lo más divertido,
      cozy y cuidado posible asi como hiciste con la preparación del café pero hasta con más esmero». Cada paso del libro, su
      gesto, su objeto y su sonido, por encima del nivel de la barra. **Pilar y los libros, hechos juntos en la 1.130.0** (§130,
      migración `20261218120000_cafe_libreria.sql`; interpretaciones por confirmar en `cafe-libreria.md` §15.6).
      **El ritmo del café** (Francisco, 13-12-2026, «Sí, adelante»; SPEC §247): cada paso, de 2 a 3 s; **la Zona Dorada** (soltar
      dentro, a la primera, +2 granos, hasta 2 por cliente; fallar no pierde nada); los ✓ de la comanda, nunca con el cliente peculiar
      (dirían sus acertijos); el cobro por pasos, que un toque salta; y **«Buena mano · x1.5»** en la base de la taza desde el tercer
      cliente seguido de 3 estrellas. Es **su excepción a «sin rachas que se pierdan»**, solo aquí: se apaga, pero nunca quita granos.
      **Con aspecto de videojuego** (Francisco, el mismo día: «quiero que tenga más aspecto de videojuego, y tenga más atractivo»;
      SPEC §247.6): el medidor, grande y sobre el mostrador como en su maqueta (no una barrita dentro del cuadro); la comanda, las
      etapas y las opciones, con iconos de píxel propios; y el cobro, una pantalla de victoria.
      **«Mejoras del local»** (Francisco, el mismo día, «Sí, constrúyelo como lo propones»; SPEC §248): cuatro piezas de la barra (tetera,
      espumador, sello y molinillo), tres niveles con granos y para siempre, que se ven en 3D. «Buena mano» no multiplica lo que suman;
      nunca se compran con un cliente delante; «Próximo desbloqueo» dice solo lo que abre de verdad cada nivel.
      **El cierre de caja y el lector que vuelve** (Francisco, el mismo día, «Sí, constrúyela»; SPEC §249): el ticket del turno con +15 granos una vez
      por turno, y uno de cada cuatro clientes de libro vuelve por uno de tus leídos (+4 con 3★); lo decide y lo paga el servidor. Los adornos de
      la barra llegan con el nivel del café y nunca tapan una herramienta.
      **Más cerca, más cozy y Pilar a mano** (Francisco, 14-11-2026, «me gustan como están pero querría que la camara esté un
      poco más cerca y que los sonidos sean más cozy»; «que cuando pilar prepara el café ella se haga más organico y no tan
      robotico»; 1.131, §131): la cámara del libro, más cerca (sección y tabla); los sonidos de la librería, de madera y notas
      suaves por una sala cálida propia (`calido` en `cafeSfx.js`), sin chasquidos brillantes; Pilar con el ritmo de una mano
      (nunca dos tazas iguales, el sonido con el movimiento), **sus manos** en cada herramienta (puño y un palmo de manga
      mostaza; no un brazo entero, que tapaba la barra) y la cámara siguiendo sus manos gesto a gesto, sin perder lo que hace.
    **Encargo del 14-11-2026, tras la 1.131** (plan en `cafe-libreria.md` §16; por bloques con capturas: 1) fuera la pizarra
    y el influencer, 2) taller, primera tanda, 3) taller, segunda tanda y encargo del amigo). Decisiones de Francisco del
    mismo día (las cuatro recomendadas):
    - **Un influencer antes de subir de nivel**: un «cliente extra», **fijo y diseñado para cada nivel** (siete personajes
      originales, nunca parecidos a influencers reales), que llega al llenar la barra; **el nivel sube al despedirle, salga como
      salga**. Siempre a mano (no lo prepara Pilar) y paga como el excéntrico. **El límite de tiempo es un reloj de arena de
      latón en la barra** (unos 2 min 30 s, sin números ni alarmas; con movimiento reducido, quieto; lo mide el servidor con
      margen). Si se acaba, paga como un cliente normal y el nivel sube igual: solo se pierde lo especial. **A tiempo y con 3★,
      «el vídeo se hace viral»**: al día siguiente, **3 clientes más** que vienen por su vídeo, y **una foto enmarcada y
      firmada** en la pared del café (una por influencer, colección de siete).
    - **El taller de restauración, desde el nivel 3 (Librería)**: «el taller de la trastienda», cuarto propio en 3D con don
      Celestino. Clientes que traen libros en mal estado; como mucho **uno al día, más otro de un amigo**, sin caducar ni reloj.
      Mecánicas **lo más artesanales y placenteras posible**, cada daño con su gesto, su objeto y su sonido. Dan **reputación y
      granos extra**, sin tickets, y tienen **identidad propia**. Pilar no restaura. **Cifras aprobadas** (Francisco, 14-11-2026,
      «Sí, esas cifras del taller»; §16.3): el encargo de un cliente, **6 / 9 / 12 granos y 15 / 22 / 30 de reputación** (1★ /
      2★ / 3★); el de un amigo, la mitad (**3 / 5 / 6 granos y 8 / 11 / 15**); aparte del tope diario de reputación. La
      interpretación del encargo del amigo (§16.4) la **aprobó el 8-12-2026** («Sí, así», con la segunda tanda en dos
      entregas; §16.8): **3a** (coser el cuadernillo, el desgarro y las esquinas rotas, cada uno con su herramienta, gesto y
      sonido y cortos; **hasta 6 daños desde el nivel 7**; **12 hallazgos** fijos, uno de cada tres encargos más o menos, sin
      repetir hasta tenerlos todos, los sortea el servidor, solo de adorno, en **la caja de los hallazgos**; y **el libro del
      taller** con cada restauración) y **3b** (el encargo del amigo: un amigo mutuo que también tenga el taller te manda uno de
      sus leídos con «Mandar un libro a…»; como mucho uno al día enviado y uno recibido, y nadie te manda otro mientras haya
      uno esperando en tu banco; no caduca; quien restaura gana la mitad y quien lo manda, nada; al terminar vuelve a su dueño
      con aviso en su ordenador y su buzón, la ficha «antes / después» y tu nombre, y una franja dorada «restaurado por …» en
      ese lomo de su café; sin texto libre). Cada entrega con su migración (la aplica él), vídeo y capturas a 360 y 390.
      **La 3a, hecha en la 1.228.0** (SPEC §228; migración `20270204120000_cafe_taller_segunda.sql`), **aprobada y publicada** el
      8-12-2026 («Sí, apruébala»; migración aplicada; evidencias en `qa-report/v1228/`). **La 3b, hecha en la 1.229.0** (SPEC §229; **aprobada y publicada** el 8-12-2026;
      migración `20270205120000_cafe_taller_amigo.sql`): el libro del amigo va al banco antes que el del cliente (salvo el primero
      de don Celestino) y no trae hallazgo; la vuelta, con la carta «Ha vuelto un libro» al entrar en tu café, el buzón y el aviso
      del ordenador.
      **Tras ver la 1.133** (Francisco, 14-11-2026, «me gusta pero…»): **los gestos, más cortos** («algunas acciones tardan
      demasiado, como quitar el polvo»); el taller con **sus propios sonidos** y **su propia música**, como el café; **don
      Celestino, mucho más único** (no una figura de cliente con mandil); y **el menú del taller con más alma** que el del café
      (identidad propia de banco de encuadernador, no la franja del café con otro color). Los vídeos de Playwright no graban
      sonido: para enseñarle sonidos y música, mandarlos aparte o mezclados en el vídeo.
    - **Rework de dónde salen los libros** (Francisco, 16-11-2026: «lo que no me convence es el tema de comprar libros y que
      dependan exclusivamente de tu biblioteca, porque la gente que lea poco no tendrá muchas opciones y si no tienes dinero
      pierdes esa parte del juego»; la mecánica de sacar y preparar el libro le gusta y no se toca). Decisiones del mismo día:
      **catálogo propio del café** (libros reales por género, igual para todos) **más tus leídos**, que se distinguen y pagan
      algo más; y **reparto diario gratis** cada mañana para que la balda nunca se quede vacía, con la compra de cajas con
      granos solo como extra (elegir género o título). Cifras en `cafe-libreria.md` §17, las aprueba él.
    - **La estantería, llena y apetecible; visitas y ranking de cafés** (Francisco, 16-11-2026, tras ver la 1.139 en el móvil:
      «sigue viendose algo vacía»). Decisiones del mismo día: **repartir y vestir la estantería** (cada género, su tramo a lo
      ancho de la pared; en los huecos, libros de cara con portada, pilas tumbadas, plantas y tarros; lo que está en cajas, a la
      vista abajo). **Visitar cafés** de los vecinos del edificio y de quien sigues (como los pisos: comunidad activa, sin
      bloqueo), **solo pasear y mirar** en 3D, en solo lectura. **Ranking** del edificio, con otra pestaña para quien sigues,
      en tres tablas: **nivel y reputación**, **granos ganados en total** (desde la migración, sin restar lo gastado) y
      **reputación de la semana**. Sin sellos de visita, placas de ranking ni guardar libros ajenos de momento. Los granos
      siguen sin pasar entre cuentas.
      **Tras ver la 1.141** (Francisco, 16-11-2026: «a los lados libros que no se pueden pulsar y pueden confundir»; «en los
      ranking no se ve bien la reputación»): **en la estantería, solo libros de verdad** (sin pilas de adorno; el libro de cara,
      dentro de su sección y pulsable como un lomo; los huecos, con objetos que no son libros) y la reputación del ranking, bien
      legible. **El cuaderno de Pilar**: tareas a cambio de granos como **mejoras para siempre** (se pagan una vez, con grados,
      nunca caducan): **colocar la caja** del reparto ella sola, **la hucha de propinas** (unos granos al día mientras no estás,
      con tope, sin perder nada) y **la pizarra de la acera** (un cliente más al día). **Cifras aprobadas** («Sí, esas cifras»):
      colocar la caja, 60 granos (nivel 1, de una vez); la hucha, desde el nivel 2, 120 / 250 / 450 granos para 3 / 6 / 10
      granos al día, guardando hasta 7 días; la pizarra, desde el nivel 3, 150 / 350 granos para 1 / 2 clientes más al día (y
      el tope diario de reputación sube en proporción). Lo cuenta el servidor; nada toca los tickets.
      **Tras ver la 1.142** (Francisco, 16-11-2026: «que los beneficios de los encargos sean mucho más atractivos [...] como
      objetivos a la larga y que su interfaz sea un poco más atractiva»; cifras «Generosos»): la hucha da **8 / 15 / 25** granos
      al día (mismos precios, guarda 7 días); la pizarra, **3 grados**: +1 / +2 / +3 clientes por 150 / 350 / **700** (el 3.º
      desde el nivel 5); la caja, un **2.º grado «Pilar pide a la distribuidora»**: +3 libros en cada reparto de la mañana
      (**300** granos, desde el nivel 4). El cuaderno, más vistoso y con lo que te ha dado cada tarea.
    - **La pizarra se quita del todo** («no me termina de convencer»): sin botón ni panel; la nota del habitual y la reseña
      dorada se ven en su bocadillo al despedirse, y Pilar no la menciona. Sin borrar datos del servidor.
    - **El obrador: vender comida** (encargo de Francisco del 17-11-2026: «una nueva mecanica que se desbloquearía a un nivel que
      tu consideres necesario. Vender comida, algo como starbucks pero super cozy que de pie a mejora y tenga mecanicas adictivas y
      que inciten a seguir jugando»; plan en `cafe-libreria.md` §18, por bloques con capturas a 360 y 390 y vídeo con sonido). De
      la cadena del ejemplo, solo el género: ni su nombre, marca, tamaños, nombres de vasos ni logos. **Aprobado** (17-11-2026, las
      cuatro recomendadas): se abre en el **nivel 4** (tras la pared del ala lateral aparece el horno de la antigua tahona con su
      recetario); **las cifras de §18.6 y §18.9** (piezas de 2 a 5 granos; horno 250 / 600; vitrina 150 / 350 / 700; maestría por
      receta con 3 / 10 / 25 hornadas de 2★); **la comida solo da granos, nunca reputación ni tickets**; ingredientes gratis; lo
      horneado nunca se estropea ni se quema y el horno no tiene números; **Pilar vende en el mostrador mientras no estás, como la
      hucha** (hasta 7 días); **cada habitual pide su favorito** (+2); **los maridajes, descartados**. Cada receta con dos gestos,
      sus objetos y su sonido. Bloques: 1.143 el obrador abre, 1.144 mejoras y mostrador, 1.145 el recetario crece; una migración
      por bloque (la aplica él).
      **Máximo dos cosas por cliente** (Francisco, 17-11-2026, tras ver la 1.143: «se volvería muy pesado el proceso, el maximo lo
      pondría en dos»; eligió «Dos máx., 1 de cada 3»): desde el nivel 4, cada cliente pide **bebida y libro** o **bebida y comida**,
      nunca las tres. **Uno de cada tres** pide comida (lo decide el servidor) y ese no pide libro; sus estrellas salen solo de la
      bebida (4 aciertos, 3★; 2 o 3, 2★; si no, 1★). Las pinzas siguen siendo del jugador, en el mismo viaje que la taza (barra,
      vitrina y mesa). **Pilar no sirve la comida** (Francisco: «perdería la gracia de incluir la nueva mecánica»).
      **El horno avisa al terminar** (Francisco, 25-11-2026: «una notificación cuando se terminen, o un indicador visual claro»;
      1.145.1, §145.7): mientras hay algo dentro, el horno del HUD (sin números) y, al terminar, la campanilla y una nota de papel
      estés donde estés del café, que nunca tapa la comanda ni las herramientas. No quitarlo.
    - **Olmo, el personaje de suscriptor** (Francisco, 26-11-2026: «Empieza con el personaje de suscriptor que sustituye a
      Pilar, y más allá de las funciones, haz mucho hincapié en que sea muy característico y atractivo para el público, y que en
      la cafetería también tenga una especie de guía como libo en los menús y botones»). Decisiones del mismo día (las cuatro
      recomendadas):
      - **Olmo**, un búho librero, grande y redondo, con gafas de alambre, chaleco de punto mostaza y bufanda de cuadros; sabio
        y tranquilo. Con la suscripción ocupa el sitio de Pilar en el café (hace lo que hace ella).
      - **Guía del café en menús y botones para todos**, cada uno con la suya: con la suscripción guía Olmo y sin ella, Pilar
        con su retrato.
      - **Vista previa** para las cuentas de `cafe_probadores` (Francisco y su pareja): ven a Olmo y su guía como si fueran
        suscriptoras, sin precios de suscriptor. La da el servidor (migración nueva, la aplica él).
      - **Lo diseña Claude en 3D**, original, con el motor de la casa (como el mapache del casino); sus retratos y poses de la
        guía salen del mismo modelo. Nunca parecido a búhos de otras obras.
      - Por bloques con evidencias: 1) Olmo en el café; 2) la guía en menús y botones (1.150.1, SPEC §150.6). En las e2e con
        cuenta simulada, el simulador da la guía del café por vista (`bookshelf:guia-cafe`), como a Libo; las pruebas de la
        guía quitan esa marca.
      - **Sus poses, como las de Libo** (Francisco, 26-11-2026, con su hoja de 24 poses: «Para después añade a olmo con las
        animaciones que te paso igual que a libo»): **después** del encargo de los edificios de amigos. La hoja está en
        `../libotown-marca/olmo-poses.png` (fuera de git). Se recortan de su material con un script como `scripts/libo-poses.mjs`
        (nunca inventarlas) y se eligen según el momento, como `src/features/libo/poses.js`; con movimiento reducido no cambia
        solo. Olmo es un modelo 3D en la barra (`cafe/olmo3d.js`): las poses de la hoja van donde hoy sale su retrato de píxel
        (la guía del café, los avisos, el cuaderno…); cómo encajarlas con el 3D, preguntárselo antes de hacerlo.
        **Decidido** (Francisco, 27-11-2026, «Igualar el 3D al dibujo»): las 22 poses sustituyen al retrato de píxel en todos
        los sitios donde sale, y **el modelo 3D se retoca para ser el mismo Olmo que el de la hoja**: bufanda a rayas roja y
        verde, sin chaleco mostaza y con gafas naranjas. Los gestos del 3D no cambian. Su dibujo manda sobre la descripción de la 1.150. **Hecho en la 1.156.0** (SPEC §156).
  - **Edificios de amigos, sección social y telefonillo** (Francisco, 26-11-2026: «Cada edificio debería tener como vecinos
    únicamente a tus amigos, y que cada grupo de amigos tenga como su propia comunidad de vecinos»; «que en el ordenador haya una
    sección social muy atractiva que deje buscar a amigos y tener funciones relacionadas con la lectura, y que fuera del edificio
    tengas como un telefonillo con funciones así, que Libo también esté relacionado»; plan en `docs/qa/amigos-vecinos.md`, por
    bloques con evidencias). Decisiones del mismo día (las cuatro recomendadas). **Sustituyen al reparto al azar** de la 1.63:
    - **La llave de tu edificio**: cada cuenta nueva estrena su propio edificio; para vivir con amigos, uno da una llave (enlace
      o código, desde el telefonillo o el ordenador) y el otro decide mudarse, con su piso y sus muebles. Nadie entra sin llave.
    - **Los edificios ya mezclados**: se queda quien tenga allí a algún amigo (os seguís los dos); quien no tenga ninguno se muda
      a un edificio propio con su piso y sus muebles intactos (nada se borra). Si luego os hacéis amigos, vuelve con una llave.
    - **La mudanza la pide quien se muda** (Francisco, 14-12-2026, «Sí, constrúyela»; 1.250, SPEC §250): «Vivir en su edificio» desde la
      ficha del amigo o su piso, eligiendo puerta; el amigo acepta de un toque. **Mudarse nunca toca los muebles ni el piso**, y nunca se
      escribe un piso de estreno encima de uno guardado que no se sabe leer. Las llaves quedan para quien aún no es amigo en la app.
    - **El edificio crece por plantas**: al llenarse gana una planta (2 puertas más), hasta 5 plantas (10 vecinos); la fachada se
      dibuja más alta.
    - **Lo que ven tus amigos de tu lectura, lo eliges tú**: por defecto, qué lees ahora y los libros que terminas (nunca notas,
      reseñas privadas ni páginas por día); en Ajustes se apaga todo o una parte. Solo amigos, nunca toda la comunidad.
    - **Al final, en otro bloque, borrar las vistas isométricas** (Francisco, 26-11-2026: «borra las vistas isometricas, ya no
      creo que las usemos más»): cuando esté hecho todo lo anterior. Antes de borrar, enseñarle la lista exacta de vistas y
      archivos (y lo que las sustituye en cada sitio) para que la confirme; sin borrar datos de usuarios.
      **Lista confirmada a medias** (Francisco, 26-11-2026, «Sí, borra la A»; lista en `amigos-vecinos.md`, bloque 5): se borra
      la parte A (la tienda isométrica, el «Plano» del vestíbulo, los dibujos de respaldo sin 3D, las páginas de desarrollo y la
      visita isométrica a un vecino) y **la parte B se queda** hasta que haya 3D (Decorar, tu piso desde la fachada con el
      personaje y sus misiones, el respaldo de la habitación y el mercadillo de la Lonja). **La visita a un vecino es siempre
      en 3D** (eligió «Quitarla igualmente» sabiendo que así ya no se ven su personaje, su compañero legendario ni los «me
      gusta» por mueble): esto sustituye a «los vecinos lo ven al visitar tu piso» y a que el legendario te siga en las
      visitas, hasta que la visita 3D los tenga. **Parte A hecha en la 1.155.0.**
    - **Ideas anotadas para más tarde** (Francisco, 27-11-2026; detalle en «Pendiente» de `docs/ESTADO.md`): el ordenador que
      se queda en negro en el iPhone de una compañera (**hecho y publicado en la 1.159.0**: la red de seguridad
      `src/ui/RedDeSeguridad.jsx` envuelve la app; no quitarla, y un fallo nuevo no debe dejar la pantalla en negro); **los tickets como moneda con identidad** («libocoins o algo por el
      estilo», con la cara de Libo según la moneda que dibujó él, siempre a la vista y con una animación divertida de Libo al
      ganarlos; lo interno no se renombra sin migración aprobada y las reglas de ganarlos no cambian; **plan aprobado** el 27-11-2026, «Sí, así», en `docs/qa/libocoins.md`: se llaman **Libocoins** en todo lo visible, también la web; el saldo, siempre junto a Libo en su esquina; al ganarlos, Libo celebra; por dentro siguen siendo `tickets`, sin migración; la moneda se recorta de su dibujo en `../libotown-marca/`, nunca redibujada; **bloque 1, nombre y moneda, publicado en la 1.160.0**; **bloque 2, el saldo junto a Libo, en la 1.161.0**: Francisco eligió la moneda «Junto a su pata», pegada a Libo y con la cifra de píxel sin caja, no una placa aparte; **bloque 3, Libo lo celebra, publicado en la 1.162.0**: plan completo); la web en su dominio (ya estaba en libotown.es desde la 1.146; Francisco, 28-11-2026: «Dejarla así»);
      y **el menú de Libo más gracioso y limpio, que te cuente qué puedes hacer hoy** (intentos del casino que quedan, muebles
      en oferta de los que quieres, muebles nuevos, clientes nuevos, si alguien te ha dado algo…): proponerle el diseño antes.
      **Primera propuesta vista** (27-11-2026): la tarjeta «Lo de hoy» en tu piso (saludo con gracia, fichas tocables de lo que
      queda hoy, lo hecho en etiquetas, la idea del día al pie). Francisco: «Sí, que pregunte» (**Libo puede preguntar al servidor**
      por el casino y las misiones del día al abrir su tarjeta, con caché; excepción a «sin pedir nada nuevo al servidor» del
      bloque 3) y «no está mal pero todavía puede mejorar, darle más identidad pixel pero sin saturar y que los iconos sean más
      originales»: iconos de píxel propios, nunca de una librería. **Segunda propuesta aprobada** («Sí, constrúyelo»): hecha en
      la 1.158.0 (SPEC §158, `docs/qa/libo-lo-de-hoy.md`). **Publicada** el 27-11-2026.
    - **Comunidad al día, la visita a un vecino y el telefonillo** (Francisco, 28-11-2026, con dos capturas del iPhone de su
      compañera): «a veces» el café se le ve con la escena sola (sin el 3D) y, al tocar Comunidad en el ordenador, se queda la
      pantalla marrón; **arreglar los dos antes de seguir**. Además: **la Comunidad está desfasada**, «necesita que lo adaptemos a
      como está la app ahora mismo, incluido avatares»; **el piso de un vecino**, «hay demasiados menús que afean la experiencia.
      Querría que se viese su piso y que estuviesen las opciones bien integradas y orgánicas de dejar un regalo y un post it»; y
      **el telefonillo debería tener un indicador visual de que es clicable**. Plan y propuesta con capturas antes de rediseñar.
      **Los dos fallos, arreglados y publicados en la 1.162.2** (§162.6). **Plan aprobado en el orden propuesto** (Francisco,
      28-11-2026, «Sí, en ese orden»; `docs/qa/comunidad-visita.md`): 1) el telefonillo con su luz ámbar y su placa de latón,
      2) la visita con la habitación protagonista y el regalo y el post-it en la escena, 3) Comunidad al día con el retrato de
      píxel del personaje como avatar. Por bloques, con evidencias entre uno y otro.
      **Bloque 3, decidido** (Francisco, 28-11-2026, «Sí, así», tras ver la maqueta de Lectores): **la Comunidad deja el cuaderno de
      cuero** (sustituye a «Comunidad en el cuaderno de cuero» de la 1.60) y pasa al papel de píxel sobre madera de «Lo de hoy», con
      la letra del puerto en títulos y pestañas y las tres pestañas de siempre, sin perder funciones. **El avatar de cada lector es el
      busto de su personaje** (`renderActorThumb(…, { frame: 'busto' })`), el mismo en Comunidad, Amigos, la visita y el
      telefonillo; sin personaje, un retrato neutro de Libo. El aspecto del personaje lo puede ver cualquiera de la comunidad
      (migración nueva, la aplica él); el `avatar_id` de antes se queda en el servidor sin borrar. **Hecho y publicado en la
      1.165.0** (y la visita desde Comunidad con la franja fina, en la 1.165.1).
      **El regalo y la nota, opciones de verdad** (Francisco, 30-11-2026: «cuando visitas a otra persona las opciones de post-it y
      regalo tienen que ser opciones reales no ser imágenes pegadas en sus habitaciones. Además querría algo más de mimo en cómo se
      visualizan los menús de dejarle una nota o dibujo para que sea más intuitivo y bonito»; «Sí, así», tras ver la maqueta de
      `qa-report/visita-propuesta/`). **Sustituye a la caja y el post-it en la escena de la 1.164**: abajo, una barra con «Un
      regalo», «Una nota» (o «Firmar», sin el tablón) y «Tablón», que dicen lo que ya has dejado hoy. Cada una abre una hoja de
      papel desde abajo: la nota con dos pestañas, «Escribir» (el post-it, en grande, clavado en un corcho, con su color) y
      «Dibujar» (la hoja clavada, lápices, Deshacer, Borrar y la forma); el regalo, con lo que tienes repetido en tarjetas y el
      elegido ya envuelto antes de dejarlo. Mismas reglas de servidor (uno al día, hasta «raro», texto ≤ 200, permisos).
    - **Regalos que se ven y Comunidad con Amigos dentro** (Francisco, 28-11-2026, tras la 1.165.1: «no veo la opción de dejar
      regalos y que luego se vea el regalo como me enseñaste en la habitación de la otra persona envuelto y que le des y salga el
      objeto»; «me gusta la opción de abrir amigos pero le quita funcionalidades a comunidad. Quiero que traslades lo de amigos a
      comunidad manteniendo el nombre de comunidad y que añadas un buscador de gente con reseñas más valoradas o nivel de
      cafeterías que te salgan y que donde está ahora de los amigos sea para notificaciones de regalos o mensajes»). Plan en
      `docs/qa/comunidad-amigos.md`, por bloques con evidencias:
      - **Regalar tiene que verse**: la opción de dejar un regalo en la visita y, al llegar, **el regalo envuelto en la habitación
        de quien lo recibe**; al tocarlo se desenvuelve y sale el mueble.
      - **Amigos pasa dentro de Comunidad**, que se sigue llamando «Comunidad», sin perder ninguna función de las dos.
      - **Buscador de gente** dentro de Comunidad, que sugiera lectores por sus reseñas más valoradas o por el nivel de su café.
      - **Donde hoy está Amigos** (la tarjeta y la app del ordenador) pasa a ser **el sitio de los avisos**: regalos y mensajes.
      **Decisiones del mismo día** (las cuatro recomendadas): se regala **a amigos y a vecinos** (os seguís los dos o vivís en el
      mismo edificio; mismas reglas: uno al día, hasta «raro», de lo que tengas más de una copia); «más valoradas» = **un «me
      gusta» nuevo en cada reseña pública** (uno por persona; la lista ordena por los recibidos en los últimos 30 días;
      migración); los avisos traen **regalos, post-its, dibujos, recomendaciones, propuestas de leer juntos y llaves** (sigue sin
      haber chat libre); orden: **1) regalos, 2) Amigos dentro de Comunidad, 3) buscador de gente, 4) avisos**. **Hecho y
      publicado** de la 1.166.0 a la 1.169.0 (28-11-2026, con sus dos migraciones aplicadas; SPEC §166 a §169).
    - **Amigos en un sitio y con un verbo** (Francisco, 30-11-2026: «Necesito que la experiencia de la aplicación sea más intuitiva
      desde añadir amigos a utilizar las distintas herramientas que ofrece la app»; propuesta en `docs/qa/app-intuitiva.md`, por
      bloques con maqueta; «Sí, amigos primero» y, tras la maqueta, «Sí, así»): «Amigos» en el Menú de tu rincón (en el hueco de
      «Edificio»), que abre Comunidad en Amigos, también desde el ordenador; arriba, «Añadir un amigo» (alias o código, tu código y
      tu enlace `#amigo=`); el verbo es **«Añadir»** («Seguir» se queda solo en Lectores, para las reseñas de desconocidos);
      «Quiere ser tu amigo» con «Añadir» y «Ahora no», y su aviso; cada amigo con «Visitar su piso», «Invitar a tu edificio» (la
      llave) y «Más cosas juntos». Por dentro sigue siendo seguirse los dos, sin servidor ni migración. **Hecho en la 1.183.0**
      (SPEC §183; el enlace lo lee `AmigoHandler.jsx`). Siguen, por orden, los
      bloques 2 a 5 de la propuesta.
    - **La primera vez en tu piso** (bloque 2; Francisco, 1-12-2026, «Sí, así» a la maqueta de `docs/qa/app-intuitiva.md` §6):
      **la habitación de estreno trae un escritorio** con el ordenador y el tablón, en la pared que se ve desde el sillón
      (`pisoDeEstreno` en `demo.js`; sin migración, porque desde la 1.89 un escritorio liso se pone siempre, como esencial; a las
      cuentas que ya existen no les cambia nada); **Libo enseña la
      habitación** (tu libro en la mesa, el ordenador y el tablón, la estantería y «Al edificio»); **«Arrastra para mirar
      alrededor»** solo la primera vez; y **los libros de ejemplo, avisados** en la estantería, con «Empezar con los míos», que
      **quita los de ejemplo** (solo los `source: 'sample'` y lo que se apuntó de ellos, nunca nada tuyo) y lleva a añadir o importar.
      **Hecho en la 1.184.0** (SPEC §184; `PrimeraVez.jsx`, `domain/ejemplos.js`).
    - **Bloques 3 a 5, aparcados** (Francisco, 1-12-2026: «Vamos a dejar aparcados el resto de bloques por ahora para intentar
      lo siguiente»): antes va el **Libotown Design System**.
    - **Bloque 3, un nombre y un sitio para cada cosa** (retomado el 2-12-2026; `docs/qa/app-intuitiva.md` §7): «todo bien» a la
      maqueta (Menú solo con sitios y ajustes, el ordenador en una pantalla sin el cajón «Aplicaciones», «Estantería», los encargos
      y las misiones de la semana con su nombre), pero **las herramientas en filas, no** («demasiada información, y muy plana y
      sosa»). **Las herramientas son sus doce fichas ilustradas** y **el botón del mapa, su ficha de Libo con el mapa** (iconos de
      Francisco del 2-12-2026, en `libotown-marca/herramientas-ordenador.webp` y `libo-mapa-icono.webp`; se recortan con
      `scripts/iconos-herramientas.mjs`, nunca se redibujan). Sustituye a Libo suelto en su tabla de la 1.188. Después (cuarta
      vuelta) mandó otro Libo con el mapa y la brújula, sin ficha (`libo-mapa-busto.webp`), para probarlo en el botón; y las
      doce herramientas **no pueden salir todas juntas** («que no sature de información»): se reparten (§7, cuarta vuelta).
      **Elegido** (quinta vuelta): el botón del mapa es ese Libo sin ficha («el mapa me gusta ya así»), y las herramientas van en
      **una tarjeta con pestañas** (Lectura, Progreso, Libros) y una fila de cuatro, **cada pestaña del color de sus iconos**
      (azul, dorado, rosa). **Sesiones, solo en la pestaña Lectura** (fuera de los objetos de arriba). Construido en la 1.189.0
      (SPEC §189): no volver a poner el cajón «Aplicaciones» ni a repetir en el Menú lo que está en la barra o en el ordenador.
    - **Bloque 4, Libo, «¿Cómo hago…?»** (Francisco, 2-12-2026, «Sí, constrúyelo» a la maqueta de `docs/qa/app-intuitiva.md` §8):
      en «Lo de hoy», la lista en la misma tarjeta (no otra capa encima), cada fila con el dibujo del botón al que lleva y dónde
      está; al elegir, lo de tu piso se señala ahí mismo (con «Otra cosa») y lo de otro sitio te lleva y se señala al llegar, siempre
      con «La próxima vez: …». Solo cosas de verdad. Hecho en la 1.190.0 (SPEC §190, `SenalLibo.jsx`). Sigue el bloque 5.
    - **Bloque 5, el edificio, legible** (Francisco, 2-12-2026, «Construye la A» a la maqueta de `docs/qa/app-intuitiva.md` §9):
      el telefonillo y el buzón una vez y media más grandes **con su nombre**, plaquitas de latón «Telefonillo» (con el auricular)
      y «Buzón» en el zócalo, a la misma altura (no bajo el telefonillo: tapaba la puerta); tocarlas abre lo suyo. Esto sustituye a
      «la plaquita solo con el auricular» de la 1.163. El aviso del café, «Se traspasa · Puede ser tuyo». **Volver dice el sitio
      al que vuelves y un sitio se llama siempre igual**: al portal, «Al edificio» (del café, del hotel y del piso de un vecino);
      de una sala del hotel, «Al Gran Hotel». Hecho en la 1.191.0 (SPEC §191).
  - **Libotown Design System** (Francisco, 1-12-2026, con su especificación y una imagen de referencia, guardadas en
    `docs/qa/design-system/`): **la variedad vive en el 3D; la consistencia, en la interfaz**. Unos tokens comunes (colores,
    bordes de 2 px, sombras duras, dos familias de letra, nada informativo por debajo de 12 px, escala de capas y zonas seguras) y
    seis piezas (`Button`, `SceneBackButton`, `CurrencyPill`, `ModalShell`, `FilterBar`/`FilterChip`, `ToastNotification`)
    que usan todas las escenas; **sin estilos sueltos por escena** (fuera las barras azul marino del hotel, el casino y el almacén y
    las cabeceras oscuras de Comunidad). Por fases: 1) tokens y piezas, con `docs/DESIGN_SYSTEM.md`; 2) volver y divisas en todas
    las escenas; 3) Mi Escritorio, Biblioteca, Ficha, Comunidad y Regalos/Notas. **Antes de escribir código, proponer los
    archivos; y enseñarle cada cambio según se hace** («muéstrame los cambios que vayas haciendo para ver si apruebo la
    dirección»): nada avanza de fase sin su visto bueno a lo enseñado. **Decisiones del 1-12-2026** («Sí, así» a la propuesta y su
    maqueta): **esquinas de píxel en escalón**, nunca redondeadas (solo la cápsula de las divisas es redonda; desde el 5-12-2026,
    también el HUD de tu piso, ver «Controles del piso»); **terracota
    `#B04E38`** (la `#C65A42` de la especificación no llega a 4,5 con blanco); **PuertoPixel** para títulos, cabeceras y cifras y
    **Lora** para el texto y los botones (las demás letras se retiran al migrar cada pantalla; Caveat solo para lo escrito a mano
    dentro del mundo); arriba a la derecha, **la divisa del sitio** (donde está Libo, los Libocoins siguen junto a él); y **versión
    de noche**. **Regla: interfaz nueva, solo con los tokens de `src/theme/tokens.css` y las piezas de `src/components/ui/`**, sin
    estilos sueltos por escena (`docs/DESIGN_SYSTEM.md`). **Fase 1 hecha en la 1.185.0** (SPEC §185; escaparate `/?piloto=ui`); **Fase 2 hecha en la 1.186.0** (SPEC §186: volver
    y las divisas en el HUD de las escenas; lo que una escena ancla arriba, desde `--hud-alto`). **Fase 3, aprobada la maqueta**
    (Francisco, 1-12-2026, «Sí, así»; `qa-report/design-system/fase3/`): Comunidad con la cabecera verde «Comunidad» (avatar, Libo
    y la × cuadrada; fuera «ENTRE LECTORES») y sus pestañas como `FilterBar`; **la ficha del libro deja el cuaderno de anillas**
    y Comunidad su envoltorio de cuaderno: cabecera verde con el título del libro, que también se queda en la página, y
    Ficha / Diario / Lectores como filtros; **la Biblioteca sigue siendo escena** (la estantería de madera), con «A tu piso» y los
    filtros en una sola fila; **el ordenador sigue siendo escena**, «Salir» pasa a «A tu piso» y cada app abre con la cabecera
    verde; **el regalo y la nota de la visita**, hoja desde abajo con la cabecera del sistema, «Escribir» / «Dibujar» como filtros
    y el botón final del sistema; y **«Plano» y «Levantarse»** del casino y la sala de lectura, `Button`. El Atrás del móvil cierra
    solo lo último abierto, nunca dos cosas de golpe. **Fase 3 hecha en la 1.187.0** (SPEC §187) y **aprobada** («Sí, la apruebo», 1-12-2026), con el reparto de las pestañas
    (las de Comunidad caben a 360 px) y **el borde por el que una fila de filtros sigue, desvanecido**. **Publicadas las tres
    fases** el 1-12-2026 («Sí, publicar»).
    **El acabado artesanal** (Francisco, 7-12-2026, «Rediseño visual artesanal de 4 pantallas», con sus maquetas; aprobadas una a
    una; SPEC §221): «Lo de hoy», el mapa, el corcho en la pared y su editor van con marco de caoba, esquinas de latón y remaches,
    cabecera esmeralda con el título en oro, pergamino biselado y el botón principal en miel, con los tokens `--arte-*`
    (`tokens.css`), los adornos de `Artesanal.jsx` y los dibujos de píxel por `IconoPixel`. Es otra excepción a las esquinas en
    escalón, solo en esas pantallas. **El corcho tiene grano** («El corcho sigue muy plano»): no volver a un corcho liso. Un rediseño
    así es solo de aspecto: no toca estado, navegación, guardado ni eventos.
  - **Mapa de Libotown, viaje rápido** (Francisco, 1-12-2026, con su especificación y una imagen de referencia en
    `docs/qa/mapa/`): un botón «Mapa» en el HUD junto a volver que abre un diálogo (`ModalShell`) con el barrio y seis sitios (tu
    piso, el café, el Gran Hotel, el casino, el almacén y los vecinos) para ir directamente a cualquiera, con un fundido rápido,
    el sitio actual marcado y un punto terracota donde hay algo pendiente. Con los tokens y las piezas del Design System. **Antes
    de escribir código, revisar el gestor de escenas y proponerle los archivos** (sin fugas de memoria en los lienzos 3D).
    **Propuesta aprobada** (Francisco, 1-12-2026, «Sí, adelante», las cinco recomendadas): 1) **volver tras un salto es como si
    hubieras ido andando** (p. ej., casino → la calle del hotel → la calle → tu piso), y el Atrás del móvil igual: el salto rehace el
    historial con el camino de siempre (`saltar` en `navigation.js`) sin montar las escenas de en medio; 2) **el dibujo del mapa,
    provisional y de píxel**, con los dos edificios en corte como su referencia y sin textos dentro, hasta que él pase el
    definitivo; 3) **lo que no cuadra con la app manda la app**: el café, en el bajo de tu edificio y con el nombre que elegiste
    (no hay faro); el casino, en el sótano del hotel; sin «Azotea»; sin la sala de lectura (no está entre sus seis); 4) se llama
    **«Mapa de Libotown»** (el hotel ya tiene un «Directorio»); 5) **el botón «Mapa» solo se ve cuando se ve volver** (nunca a
    mitad de un gesto o con cambios sin guardar). Los puntos de aviso, solo de cosas de verdad que ya sabe la app (como Libo).
    **Hecho en la 1.188.0** (SPEC §188), pendiente de que vea las evidencias (`qa-report/mapa/`) y lo apruebe.
    **Cambios pedidos al verlo** (1-12-2026): 1) **el botón es Libo en pequeño con el mapa** (su dibujo,
    `libotown-marca/libo-mapa.webp`, sin el damero: `scripts/libo-mapa.mjs`), no un botón crema con la palabra «Mapa»; 2) fuera
    el cuadradito del icono que salía al lado de volver (él creía que era del Plano: era el botón compacto); 3) **el mapa, mucho
    más atractivo**: «se ve demasiado plano y simple». **Hecho** (SPEC §188.1): Libo como botón, sin el compacto, y el plano
    rehecho con `scripts/mapa-plano.mjs` (`public/assets/mapa/`); **aprobado** («Sí, lo apruebo») y **publicado** el 1-12-2026 (commit `825a0b2` en `main`).
    **El plano definitivo, su arte** (Francisco, 8-12-2026, con su dibujo sin carteles y su maqueta con ellos; «Sí, adelante» a los
    archivos): el fondo del mapa es su ilustración de Libotown de noche, recortada sin redibujar por `scripts/mapa-libotown.mjs` desde
    `../libotown-marca/mapa-libotown.webp` (fuera de git); su maqueta con carteles (`docs/qa/mapa/maqueta-1227.webp`) es solo para
    comparar, nunca fondo. El cartel elegido, un 5 % más grande y en miel con aro ámbar. La lógica del mapa no se toca. Hecho en la
    1.227.0 (SPEC §227).
    - **Después, borrar la versión antigua de la app** (Francisco, 26-11-2026: «quiero que se borre la versión antigua de la
      aplicación porque sigue saliendo cuando la gente se mete en la web para instalar la app»). Antes de borrar nada,
      investigar qué sale exactamente y enseñarle qué se quitaría para que lo confirme; sin borrar datos de usuarios.
      **Investigado y decidido** (27-11-2026): la versión antigua es la habitación ilustrada de la 1.86, a la que se llega con
      «Volver a la experiencia anterior» (pantalla sin cuenta y Menú del piso) y que se queda elegida en el dispositivo. Francisco:
      «Bórrala, pero déjala aparte en otra carpeta aquí por si acaso la necesitamos en el futuro para algo». Se borra de la app
      entera (código, dibujos y guía antigua) y **se guarda una copia fuera del build** en una carpeta aparte del repositorio,
      sin que se cargue ni se publique. Antes de borrar, enseñarle la lista exacta de archivos y lo que sustituye a cada cosa. Esto
      sustituye a «la habitación ilustrada se queda como está» (bloque 4 de Libo) y a «se conserva una opción para volver a la
      experiencia anterior» (7-11-2026). Sin borrar datos de usuarios (libros, lecturas, diario y decoración siguen igual).
      **Bloque 1 hecho en la 1.157.0** (lista confirmada: «Sí, adelante»): guardada en `archivo/habitacion-ilustrada/` (con
      `LEEME.md`; nada del archivo se importa desde `src/`). **Bloque 2 hecho** (las e2e entran por `e2e-community/entrada.js`:
      «Al edificio» y la navegación de la app, nunca la habitación). **Publicado** el 27-11-2026 («Sí, publícalo»).
  - **Carteles de la fachada** (Francisco, 12-11-2026, con maqueta; 1.124, `placas.js`): placas de madera de nogal,
    esmalte y latón mate con contorno de píxel (esquinas escalonadas) y sombra dura pequeña, **sin pastillas,
    degradados brillantes, resplandores ni desenfoque**, y legibles sin parecer que dan luz. Vivienda libre en marfil, la
    tuya en verde con llave, la de un vecino con su nombre real (nunca «Libre» ni un estado inventado); el café, rótulo
    colgante con «Se traspasa» en una tablilla de papel solo cuando toca; el hotel, placa azul con flecha y campanilla.
    Texto real siempre aparte del marco; nombres largos con puntos suspensivos y enteros en la etiqueta accesible; nunca
    letra ilegible para que quepa.
  - **Más vida en el edificio** (encargo del 1-11-2026, por bloques con capturas entre uno y otro: 1) más muebles,
    2) personaje, 3) misiones diarias, 4) vecinos). Decisiones de Francisco:
    - **Personaje propio y personalizable** en tu piso: tocas el suelo o un mueble y va andando hasta allí. En sillas,
      sillones y camas se sienta o se tumba; si no lo tocas, pasea solo de vez en cuando.
    - Su aspecto se guarda en el servidor y **los vecinos lo ven** al visitar tu piso (migración nueva, la aplica
      Francisco).
    - **Misiones diarias de la habitación**: dan **ropa y colores del personaje**. **Desde la 1.79** (decisión de
      Francisco del 3-11-2026): cuando ya tienes **toda la ropa** que se gana con ellas, las tres del día dan **5
      tickets** en su lugar (lo cuenta el servidor). Es la segunda excepción a «los tickets solo se ganan leyendo»,
      junto a la cuenta del fundador; no se extiende a más sin que lo pida. **Tercera excepción** (Francisco, 4-11-2026): el
      cambio de la lata del casino, 50 garbanzos por 5 tickets, hasta 10 tickets a la semana.
    - **Vecinos**, sin texto libre: regalar copias de muebles, libro de visitas con sellos de frase cerrada y «me
      gusta» por mueble. Visitar con tu personaje queda fuera por ahora.
  - **Sonidos cozy propios del edificio** (1-11-2026): sintetizados, por material y por acción (§6 del plan).
  - **Sintonía de «Aquí no hay quien viva»**: a Francisco le encantaría en versión chiptune cozy. Sin licencia no se usa
    ni se recrea esa melodía (tampoco de oído). En la app, solo un tema original con guiño.
  - **Melodía «Dos balcones»** (2-11-2026): Francisco pasó un audio (WhatsApp, título ID3 «Dos balcones») para usarlo
    **más adelante** como música del edificio. La generó él con ChatGPT y descartó la sintonía de la serie (confirmado
    el 2-11-2026): se puede usar. **Desde la 1.73 suena en el edificio** (`public/media/edificio/dos-balcones.mp3`,
    `edificio/music.js`): en bucle, bajita, solo con el sonido activado y callada mientras suena la radio. **Retirada del edificio en la Fase 1** (8-11-2026, Francisco la identificó como la «pista antigua» que no le gusta): el edificio sigue la música elegida en Sonido y no arranca ninguna por su cuenta; `dos-balcones.mp3` y `music.js` se conservan. Y **sonidos de acciones estilo Stardew Valley**, muy satisfactorios: solo el estilo, sonidos
    propios sintetizados (nunca muestras del juego).
  - **pixelfx** (2-11-2026, «adelante»): se puede usar https://github.com/patch-gg/pixelfx (MIT) para los efectos de
    muebles y diseños de aquí en adelante. Copiar solo el núcleo y los efectos que se usen, con su `LICENSE` y su
    `NOTICE.md`; **nunca su fuente «Patch Pixel»** (no es MIT).
  - **No usar `material-diseno/barrio-v2/`** (2-11-2026): Francisco pidió no usarla y borrarla (a la Papelera; el
    primer intento falló porque Windows tenía un archivo abierto).
  - **Rareza «místicos»** (2-11-2026, plan en `docs/qa/misticos.md`): dragones y otros seres con movimiento, de
    **diseño espectacular** y, si se puede, **con guiños a sagas** (originales que evocan, nunca personajes, nombres
    propios, logos ni diseños oficiales). Salen con **una probabilidad muy baja** en los sobres (Francisco lo eligió
    frente a un sobre propio o a premios por leer). Dentro de los místicos, **los más raros te siguen a todas partes**
    (tu piso, las visitas, el hotel). **Cifras aprobadas** («Sí, esas cifras», 2-11-2026): solo en el sobre «Edición
    coleccionista», **1 %** místico y, de esos, **1 de cada 4 legendario** (0,25 %); se resta de «raro», el resto de
    probabilidades y el pity actual no cambian; **sin pity propio**. Diseños de la primera tanda en `dev/misticos.html`.
    **No son moneda**: no se compran, no se reciclan ni se regalan. Solo un legendario te acompaña a la vez.
  - **El Gran Hotel del Puerto** (2-11-2026, plan en `docs/qa/gran-hotel.md`): más espectacular y, como la fachada del
    edificio, **que se pueda interactuar desde la propia fachada**. **Se llega en una limusina negra de lujo**
    (2-11-2026): para ir al hotel hay que coger la limusina (en nuestro pixel art, original). **Se coge delante del portal
    del edificio**, aparcada en el muelle con su chófer (aprobado «Sí, a la limusina», 2-11-2026; 1.74, §74.4). **Desde la 1.123
    va a la izquierda del portal**, delante de la librería (Francisco, 12-11-2026: que no tape el café ni su terraza),
    y **coche y chófer se ven en la vista inicial sin girar** (el chófer, delante del coche, del lado del muelle).
    **Salas del hotel** (2-11-2026, `gran-hotel.md` §9): cada sala es la versión física de una función de la app y se
    navega con **un ascensor de latón**, no con menús. La Lonja (intercambio de muebles; nunca místicos ni sagas), la
    suite de la semana (**quitada de la app desde la 1.81**: a Francisco no le convencía la sala de exposición de
    muebles, 4-11-2026; no se borran sus datos y quien tiene la placa la conserva) y **el casino del sótano**: minijuego
    «Las 21 páginas», **sin apostar** (partida diaria gratis, nunca se pierde nada, sin falsos «casi»), **abierto todos
    los días, leas o no** (desde la 1.81, decisión de Francisco del 4-11-2026: «da mucho conflicto con las lecturas»);
    las fichas nunca se compran y se canjean por sobres, ropa de casino y la mascota «el conejo de la chistera» (ocupa el sitio del legendario).
    Orden: vestíbulo con ascensor, suite, casino, sala de lectura y quiosco, Lonja, vitrinas y mirador.
    **El casino en 3D** (encargo de Francisco del 10-11-2026; plan en `docs/qa/casino-3d.md`, por bloques con capturas):
    sala más grande e impactante con el motor del almacén, «Las 21 páginas» en una mesa 3D, **una ruleta de premios una
    vez por semana** (decide el servidor, probabilidades a la vista, sin falsos «casi»; **se gira solo a solas, aunque
    los amigos que visitan la ven**), el tercer juego **«Las tres chisteras»** (seguir al conejo bajo las chisteras, de
    habilidad) y **una vitrina de premios** en la sala. Premios (aprobados el 10-11-2026, «Vale»): blackjack como hoy;
    ruleta con fichas, garbanzos, prenda y mueble trofeo exclusivos, sus fichas **fuera** del tope de 150; chisteras con
    pocas fichas al día **dentro** del tope; copas de hitos solo decorativas; **sin tickets nuevos ni sobres** (siguen
    cerrados). Lo ganado va al inventario para usarlo **y además** queda expuesto en la vitrina, que **ven los amigos**
    al visitar; Francisco quiere que la vitrina sea **lo más inmersiva posible**. **Los premios raros, apetecibles** (10-11-2026): la casilla más rara de la ruleta es una **mascota de casino que te acompaña**, el mapache crupier, con **modelo 3D de verdad** (volúmenes, no el dibujo de píxeles de pie; `mapache3d.js`), y te sigue. **La vitrina enseña todos los premios del casino** (aprobado el 10-11-2026, con 3-4 más de los propuestos; lista en `casino-3d.md` §4): lo ganado iluminado y lo que falta tapado con un paño y cómo se gana.
    **La mesa para dos del casino** (3-11-2026, «Fichas y garbanzos», «Os seguís los dos», «En diferido»): con un
    amigo (**seguimiento mutuo**) se juega contra el mismo crupier, cada uno cuando quiere; esas manos son de las 3 del
    día y dan **2 fichas de compañía** más a cada uno (el tope semanal de 150 sigue). **Única excepción a «sin
    apostar»**: entre los dos se pueden apostar **fichas, una vez al día por pareja y hasta 10**, y **garbanzos** (una
    empiezas con 100, +20 cada día que juegas, hasta 50 por mano; nunca se compran). Gana la apuesta quien
    acaba más cerca de 21 sin pasarse; empate, se devuelve. Solo con un amigo y aceptándolo los dos; nunca con
    desconocidos del hotel, nunca más de lo que se tiene. No se amplía sin que Francisco lo pida. **El aviso llega
    estés donde estés del edificio** (4-11-2026): una nota con «Ir al casino» y el buzón; quien invita guarda una de sus
    manos para esa mesa. **Mesas de garbanzos** (4-11-2026): tras la mesa del día se sigue apostando solo garbanzos, sin
    gastar manos ni ganar fichas, hasta 6 al día por persona y una abierta por pareja. **La lata de los garbanzos**, plegada
    al pie de la caja: premios humildes y el cambio con tickets, con tope semanal. Las fichas siguen sin convertirse en tickets.
  - **La sala de lectura del hotel** (4-11-2026, «Librería y compañía»): se ve a quien lee con su personaje, un libro y su
    compañero, nunca con iconos. Tiene que dejar huella: **librería común** (quien termina un libro leyendo ahí puede dejar
    su lomo, con su nombre; lo decide cada vez y puede retirarlo) y **saludo** cerrado entre quienes leen a la vez, sin texto
    libre. Al acabar te dice con quién has leído. No da tickets ni recompensas.
    **La sala en 3D** (encargo de Francisco del 11-11-2026; plan en `docs/qa/sala-lectura-3d.md`, por bloques con capturas):
    biblioteca de noche en 3D con el motor del casino. Decisiones de Francisco (11-11-2026): **a solas, tu sillón con tu libro**
    en la mesita (sin cuaderno de la sala, sin «Abrir el libro» ni mesa por libro de momento); **cita de lectura con un amigo**
    (seguimiento mutuo, aviso en el edificio, reloj común del servidor, «habéis leído juntos»; «haz lo que veas mejor»); **placa
    del sofá por pareja, sin rachas** (horas y libros juntos, solo adorno de la sala); y **una selección de gestos cerrados**
    para comunicarse con la otra persona, sin texto libre.
    **Aspecto de la sala** (11-11-2026): gran biblioteca mágica de triple altura y luz cálida («cozy»); la sala manda en la pantalla y la sesión va en una franja baja, nunca media pantalla; letreros discretos; la duración de la sesión la elige quien lee.
  - **Salas ampliadas y de varias plantas** (4-11-2026, idea de Francisco, con maquetas de un salón ampliado y de un piso de
    tres plantas): **toda la sala se ve a la vez, sin transiciones**. Varias plantas = un solo dibujo en corte, unas sobre otras
    con su escalera. A prueba en la Lonja (`hotel/lonjaArt.js`); los pisos de los vecinos, más adelante.
  - **La Lonja** (4-11-2026; **cerrada por ahora desde la 1.198.0**, ver el encargo 4 del 3-12-2026): el panel, con la soltura del casino («el mejor menú») **pero sin ser igual**: cara propia de
    mercado (clases `lj-`: toldo, pizarra, etiquetas de estraza). **Fuera las mascotas**, además de místicos y sagas. Tiene que
    dar libertad sin que se pueda explotar la economía: reglas en `20261114120000_hotel_lonja.sql`. Su minijuego lleva escena dibujada, no botones sueltos, y sus sellos nunca son tickets: desde la 1.86 es «La estiba» (`hotel/estibaArt.js`), que sustituye a la pesada de Remedios.
    **La Lonja pasa a ser un gran almacén de muebles en 3D** (encargo de Francisco del 9-11-2026): se recorre como la
    recepción 3D (mismo lenguaje de píxel), con pasillos, expositores, ambientes montados, carrito con planos, directorio y
    caja con cajero. Minijuego diario opcional «Sella el albarán» (0/3/6/10 % de descuento, uno al día por cuenta, reinicio en
    el servidor, alternativa sin reflejos). Compra atómica en el servidor, con la moneda y el catálogo de siempre. Se visita
    con un amigo (seguimiento mutuo), cada uno con su carrito, monedas y descuento. El mercadillo de la Lonja de antes
    (puestos, tablón «Se busca», «La estiba» y su pared de premios) **se conserva** como acceso secundario dentro del almacén.
    **El albarán se juega en el propio mostrador 3D** (9-11-2026): la cámara baja a la cinta, sin abrir nada encima.
    **Ampliación pedida el 9-11-2026** (por bloques con capturas): el carrito se ve delante de ti con los paquetes de lo
    que llevas; el albarán de la caja, más pequeño y orgánico; **ofertas** (cada día unos muebles al azar con descuento y
    cada semana alguno con un gran descuento, decididas por el servidor); **colecciones por zonas temáticas como en una
    tienda de muebles con habitaciones montadas** (una zona contigua de pequeñas habitaciones; la primera, de
    superhéroes, con su rincón especial, y un par de habitaciones normales alrededor para que no quede vacía); y algo
    para la ropa. Superhéroes: género y guiños originales, nunca personajes, emblemas, logos ni diseños oficiales.
    **Decisiones de Francisco (9-11-2026)**: ofertas, **4 muebles al día con −20 %** y **1 a la semana (desde el lunes) con
    −50 %**, al azar y decididas por el servidor; se suman al albarán con el descuento total limitado al 60 %. Solo en el
    almacén: la tienda y el resto de precios no cambian. Ropa: **un probador con espejo** para cambiarte la ropa que ya
    tienes (no vende ropa ni toca misiones ni casino). Superhéroes: **muebles nuevos a la venta** (5-6 originales con
    modelo 3D a la altura de la casa; migración nueva, la aplica Francisco).
    **Segunda ampliación** (encargo de Francisco del 10-11-2026, por bloques con capturas): al entrar, **escaleras mecánicas a una
    planta de abajo**, con el recorrido visible al bajar y subir; abajo, **la planta de ropa**, como una tienda de ropa, dividida por
    zonas, con una **cesta** para llevar lo que te gusta y **probadores** (los de arriba se mueven allí). **Antes de bajar, si llevas
    muebles en el carrito, hay que pasar por caja.** La zona de habitaciones, **más grande**, con más habitaciones **cerradas por
    ahora** hasta que lleguen muebles. Decisiones de Francisco (10-11-2026): **ropa nueva propia de la planta, a la venta con
    tickets**; la de misiones, casino y estiba se ve colgada pero **sigue sin venderse** (dice cómo se gana). Los muebles de las
    **habitaciones especiales** (hoy «Capa y Antifaz») cuestan **el doble** (común 40, poco común 80), en el almacén y en la tienda
    del bajo, y **nunca se rebajan**: ni ofertas del día o de la semana ni descuento del albarán. **Las habitaciones cerradas**
    (10-11-2026): nada industrial (no persianas metálicas), con cortina de terciopelo y caballete; la sala no es un pasillo plano
    (placita con bancos y arco del «ala nueva») y **las habitaciones con muebles van antes** que las cerradas.
    **El almacén en el ordenador** (encargo de Francisco del 15-11-2026; plan en `docs/qa/almacen-ordenador.md`, por bloques con
    capturas; aprobado «Sí, las recomendadas»): en el ordenador del piso, una tarjeta «En el almacén» en el escritorio y la
    pantalla «Almacén» (lo que sigues, ofertas de hoy, nuevo y todo el almacén). **Avisa** en esa tarjeta y con una «!» roja
    pequeña **sobre el monitor del piso**, solo para lo tuyo (un mueble que sigues rebajado hoy, un mueble nuevo sin ver); se va
    al verlo; sin sonidos de aviso, notificaciones, cuentas atrás ni las ofertas de mañana. **Nuevo** = lo que entra a la venta
    en el almacén (nuevo o un retirado que vuelve rehecho), 30 días desde que llega, con la «!» hasta verlo; lo que ya había
    cuenta como visto. **Los deseados**, lista propia y privada **en el servidor** (migración nueva, la aplica él), aparte de
    «Se busca»; los de las habitaciones especiales no se siguen (nunca se rebajan). **Tocar un mueble** abre el almacén
    **directamente** (sin limusina ni paseo), delante de él con su ficha abierta, y «Al ordenador» vuelve.
    **Las colecciones del ala nueva y la colección premium** (encargo de Francisco del 26-11-2026; 1.149, SPEC §149): las cuatro
    habitaciones del ala nueva, abiertas con sus sets (Lumbre y Lana, Cristal y Helecho, Buhardilla de Octubre, al doble como toda
    habitación especial, y **Medianoche, la colección premium**). **Modelo premium, el menos agresivo**: la ve todo el mundo, se
    compra con tickets a precios muy altos, **nunca se rebaja ni sale en sobres**, y con la futura suscripción será mucho más
    barata; la ficha lo dice sin presión (sin botones, cuentas atrás ni avisos). **Cifras aprobadas** (26-11-2026, aceptó la tabla
    propuesta): chéster 600, biblioteca 550, vidriera 400, globo 350 y candelabro 300 (2.200 en total), y con la suscripción el
    40 % (880). **Un solo punto dice si alguien es suscriptor**: `esSuscriptor()` en `src/domain/suscripcion.js` y
    `piso_es_suscriptor()` en el servidor; hoy siempre no. La suscripción se enchufa cambiando solo esos dos, nunca el catálogo.
    **Lo premium no se regala** (Francisco, 8-12-2026), lo compraras al precio que fuera (`piso_regalar` y `giftable`).
    **El pase de socio** (idea de Francisco, 4-12-2026: «un pase libopremium o algo así» con Libocoins cada día, Olmo y rebajas en
    lo premium; «Proponla para el futuro tenerlo apuntado»): propuesta en `docs/qa/pase-socio.md`, **sin decidir ni construir**.
    Antes de nada: nombre, contenido, cifras y precio, el canal de pago (web o Google Play Billing) y lo legal.
    **Decidido como LiboPremium y LiboPremium+** (Francisco, 8-12-2026; todo en `docs/qa/libopremium.md`): 2,99 y 5,99 €/mes; el
    casino sigue gratis para todos (solo una «mesa de socio»); + incluye también el mueble de bienvenida; 500 Libocoins en vez de 200
    (no 700); la serie de socio nueva (las únicas siguen siendo de sus hitos). **Fase 1: solo lo ven las cuentas de
    `socio_probadores`, sin precios ni pagos** (la suya, la de su pareja y la de Patri; los correos nunca van a git ni a la memoria,
    solo al guion aparte que pega en el SQL Editor). La ficha y el aviso, hechos en la 1.231.0 (SPEC §231) con los dibujos
    recortados de sus maquetas (`scripts/libopremium-arte.mjs`). En la 1.232.0 (SPEC §232) se prueba un plan de verdad desde la
    ficha (`socio_estado`; `piso_es_suscriptor()` ya dice que sí con plan) y **el aviso es solo la corona** con halo, destellos y
    monedas, sin texto ni ×, que se va mientras pruebas un plan. En la 1.233.0 (SPEC §233), los Libocoins de cada plan (el mes al
    activarlo y cada 30 días, al subir solo la diferencia; el día, la primera vez que entras; apuntado en `socio_cobros`, que no se
    borra al dejarlo) y la mesa de socio del casino (solo de aspecto). En la 1.234.0 (SPEC §234), **Libo va vestido de socio** con un
    plan, con las dos hojas de poses que dibujó Francisco (chaqueta verde y corona; con +, de rey con capa; `scripts/libo-corona.mjs`
    y `poseUrl(pose, plan)`; con +, además, destellos). En la 1.235.0 (SPEC §235), **el regalo de bienvenida**: con un plan, un mueble
    de los 3 + 3 desde el expositor (llega envuelto a la puerta) y, con +, una miniatura entera de **«Librería, victoriana, barco»**
    (la que ya tengas acabada, «Ya la tienes»); una vez por cuenta (`socio_regalos`), y **«Volver a empezar la prueba»** deja elegir
    otra vez, **lo recibido se queda** (Francisco: «Se quedan»). **Bloque 5, decidido** (Francisco, 8-12-2026, «Sí, el bloque 5»,
    las tres recomendadas): los avatares exclusivos de LiboPremium+ son **retratos de gala** sacados de sus dibujos (Libo con corona,
    Libo de rey, Olmo y don Celestino de gala; nada redibujado) en lugar del busto del personaje; **cuatro marcos de píxel** nuestros
    (latón, esmeralda, burdeos y estrellas) alrededor del avatar, que ven los demás; **se eligen en la ficha y desde tu perfil de la
    Comunidad**, y **al dejar el plan se vuelve al busto de siempre pero la elección se guarda** para cuando vuelvas. Solo de aspecto.
    **Sus recursos** (Francisco, 8-12-2026, al ver la 1.236: «Te paso recursos para que utilices para marcos y avatares»; originales
    fuera de git en `libotown-marca/marcos-fantasia.webp`, `avatares-fantasia.webp` y la maqueta `libopremium-plus-identidad.webp`):
    eligió **«Tus 8 marcos; 12 retratos»** (sus 8 marcos de fantasía y anime sustituyen a los 4 de colores; los retratos son los 4 de
    gala más sus 8 avatares de fantasía) y **«Solo la identidad»**: la sección pasa a ser **«Tu identidad de socio»** con el
    **pasaporte de socio** (tu retrato a la izquierda, retrato y marco a la derecha) como en su maqueta; el resto de la ficha, igual por
    ahora. Se recortan de su material con un script, nunca se redibujan.
    **La serie de socio, «El puente de los jinetes»** (Francisco, 11-12-2026: «Hazla más espectacular y escenografíca, y que los
    dragones se vean más imponentes» y, al ver la segunda pasada, «Sí, pártela»): seis piezas que **solo llegan con LiboPremium+**,
    **la primera al unirte y otra por cada mes de socio**; lo montado se queda al dejarlo y sigue al volver. No se monta con Plumas,
    no se elige ni sale en el selector (`SOCIO`/`TODAS` en `miniatura.js`, no `MINIATURAS`) y no cuenta en el total de piezas de
    la cola. Su sitio de la galería es (1, 5). Hecha en la 1.244.0 (SPEC §244; migración `20270212120000_socio_serie.sql`).
    **La ficha de +, vista de socio** (Francisco, 11-12-2026, «Sí, constrúyela», el resto de su maqueta): quien ya tiene + ve en su
    pestaña tres ventajas desbloqueadas (dibujos recortados de su maqueta), «Tu identidad de socio» y la **«Sala de socios»**, una
    balda con **lo que ser socio le ha dado de verdad** (mueble y miniatura de bienvenida y el puente con sus piezas), no los adornos
    de la maqueta. Mientras no haya pagos, nada de fechas de renovar ni «sin coste». Sin + sigue la ficha de venta (SPEC §245).
    **Los 8 retratos de personaje** (Francisco, 11-12-2026, «Mira así quiero que cambies los avatares», con su hoja): sustituyen a sus 8
    avatares de fantasía de la 1.236, en los mismos huecos e ids (sin migración); los 4 de gala se quedan. Recortados de
    `libotown-marca/avatares-socio-nuevos.png` con `scripts/retratos-socio-nuevos.mjs`, nunca redibujados (SPEC §246).
    **Un dibujo que cambia bajo `/assets/` lleva un nombre de archivo nuevo** (1.246.1: van con caché `immutable` de un año y, con el
    mismo nombre, el móvil seguía enseñando los retratos antiguos).
  - **Identidad de los muebles** (4-11-2026, aprobado por Francisco; por bloques con capturas). Motivo: nadie compraría en la
    Lonja un sofá que la tienda vende igual.
    - **Acabados**: algunas copias salen con un acabado propio (cambio de colores y efecto discreto sobre el mismo dibujo;
      empezar con tres o cuatro, unos más raros que otros). Solo comunes, poco comunes y raros; nunca místicos, mascotas ni
      sagas. En sobres, **1 de cada 20 copias**: se sortea primero el mueble, como siempre, y después el acabado, sin tocar
      rarezas ni pity, y la probabilidad se ve en el sobre. **La tienda vende siempre liso.** Con sellos se consigue uno
      concreto, sin azar y caro. La copia conserva el acabado al venderla o regalarla. Lo ya poseído sigue liso.
    - **Tiene que notarse**: una copia con acabado se ve claramente distinta a las demás, y el sobre que la trae se abre con
      **otro brillo, más llamativo**. Solo cuando de verdad la trae: nada de falsos «casi» (§ «Sobres de la tienda»).
    - **Colecciones de taller**: los muebles son de talleres con nombre; completar uno da una placa en el piso y un premio.
    - **Tablón «Se busca»** en la Lonja: marcas el mueble que quieres, sin texto libre.
    - **Catálogo rotatorio** de la tienda: idea aplazada, no hacerla sin que la pida.
  - **Reestructuración de muebles** (Francisco, 9-11-2026, «que cada mueble se sienta bien»; por bloques con capturas):
    - **Fuera todos los muebles de saga** y los que no tengan un modelo 3D a la altura de los de la casa. Se quedan los de la
      casa (sillón, lámpara de pie, estantería, mesa, escritorio, mesa baja, ventana) y lo de pared con dibujo (cuadro, espejo,
      mapa, balda, reloj, tapiz, guirnalda, neón y placas). Se retiran sin borrar (`RETIRADOS` en `retirados.js`): quien los
      tiene los conserva y vuelven cuando se rehagan al nivel de la casa. Galería para comparar: `e2e-community/muebles-galeria.spec.js`.
    - **Sobres cerrados por reforma** (decisión de Francisco del 9-11-2026): sin los muebles retirados apenas quedaba qué
      sortear. El servidor ya no abre sobres (también el de la caja del casino) y lo retirado no se compra, ni se cambia en el
      casino o la lata, ni se regala ni se pone en la Lonja (`20261123120000_muebles_reforma.sql`, la aplica Francisco); la
      tienda lo dice (`SOBRES_CERRADOS` en `economy.js`). Se reabren cuando haya muebles rehechos que sortear.
    - **Muebles divididos por zona de la casa** (no por tipo): rincón de lectura, salón, dormitorio, estudio, y paredes y suelo.
    - **Las cuatro paredes del piso 3D, del mismo color**: el elegido en Decorar, con la misma luz; solo cambia su sombra natural.
  - **«La estiba»** (4-11-2026, aprobada): sustituye a la pesada de Remedios, que a Francisco no le resultaba intuitiva ni veía
    sus recompensas. Encajar bultos con forma de mueble en la bodega de un barco; una bodega al día, igual para todos, y el
    servidor comprueba la carga. Los premios, siempre a la vista en una **pared de premios** en la Lonja, nunca plegados: sellos
    por nivel de carga, canjeables por toldos, ropa de estibador, una mascota gaviota y acabados. Los sellos ganados se
    conservan y **nunca crea tickets**.
  - **Encargo del 3-11-2026** (antes de seguir con el plan del rascacielos; por bloques con capturas):
    - **Sin «dejar una frase»** (los sellos de frase al vecino): sobra junto al libro de visitas. Se quita de la app;
      no se borran los datos.
    - **Regalos**: **un mueble al día**, solo de rareza **hasta «raro»** (común, poco común y raro) y solo si tienes
      **más de una copia** de ese mueble. Lo comprueba el servidor (migración nueva, la aplica Francisco).
    - El aviso del correo se va al leerlo y no se queda fijo al salir y entrar de una habitación.
    - En el vestíbulo, los menús con **menos protagonismo** que la escena.
    - Más impacto en los sobres y las recompensas (colores y efectos), siempre honestos (§ «Sobres de la tienda»).
    - Más efectos en el edificio; **una tanda de ropa** con **un conjunto aparte con efectos**; **una tanda de muebles
      de todas las rarezas**, con una mascota.
    - **El personaje va andando de verdad** a donde le mandas (p. ej., a la limusina o a la puerta de una tienda) antes
      de cambiar de sitio; con movimiento reducido, directo.
    - **Más difícil mover un mueble sin querer**. Desde la 1.81 (4-11-2026, «cuesta mucho moverlos»): el seguro es
      elegirlo. Elegido con un toque se arrastra sin esperar; sin elegir, basta una pulsación corta.
    - **Al entrar en tu piso, la habitación es la protagonista**: sin la balda abierta; los menús que ya hay, detrás de
      **iconos claros** en la pantalla.
  - **Aprobado el paso a la app** («Sí, prepárala», 1-11-2026): 1.63, SPEC §63. La migración
    `20261101120000_edificio_puerto.sql` la aplica Francisco; sin ella, la tablet hace lo de siempre.
- **Versión privada y paso a producción del piso en primera persona** (7-11-2026, decisión de Francisco):
  - La habitación en primera persona será la pantalla inicial y su puerta llevará al edificio.
  - Mientras dure la transición se conserva una opción para volver a la experiencia anterior, sin reiniciar ni sustituir bibliotecas, lecturas ni decoración.
  - Los datos de demostración, siempre separados de las cuentas reales; en producción no se cargan.
  - Se integra en `main` solo después de que Francisco lo compruebe en Android y en Safari de iPhone con la preview.
  - ~~No ampliar todavía el contenido del rascacielos.~~ **Levantado el 9-11-2026** (Francisco: «ahora me gustaría que
    empezáramos con el rascacielos»): al llegar al Gran Hotel se entra en la recepción recreada en 3D, con el mismo
    motor que la habitación en primera persona y botones con el diseño de la recepción. Se planea primero y se hace por
    bloques, con capturas entre uno y otro.
  - **Publicado en la 1.87.0** (7-11-2026). La experiencia anterior va como en la 1.86: **Rincón 01 está apagado** (`RINCON_01` en `bookcaseLayout.js`) hasta que Francisco lo apruebe.
- **Hacia la Play Store** (Francisco, 20-11-2026): se prepara la app para publicarla en Google Play; plan y decisiones
  pendientes en `docs/qa/play-store.md` (empaquetado como TWA de `libotown.es`, borrar la cuenta, páginas legales,
  moderación, errores, Android). Por bloques con evidencias; las páginas legales no se redactan con datos inventados.
  Decisiones del mismo día (plan §7): responsable, él; **edad mínima 16** (casilla al crear la cuenta, sin fecha de
  nacimiento); al borrar una cuenta, **lo que dejó a otros queda como «Lector anónimo»** (no se borra); **modera él**;
  cuenta de desarrollador **personal** (prueba cerrada obligatoria); paquete `es.libotown.app`; planes de pago, por confirmar.
  El correo de contacto será uno de `libotown.es` que creará él. La migración del borrado, **aplicada** el 25-11-2026 (sin publicar la app todavía).
- **La web de Libotown** (Francisco, 26-11-2026: «he pensado que podríamos hacer ya la pagina web de la app, y que podriamos
  inspirarnos en la sección de libotown de mi portfolio»; eligió «En la raíz»): en `libotown.es`, **quien llega nuevo ve la web**
  y **quien ya usa la app** (con cuenta en ese navegador o con la app instalada) **entra directo**, como hasta ahora. La app **no
  se muda** a otra dirección (se perdería lo guardado en el dispositivo, como los EPUB, y la app instalada). Páginas estáticas en
  `public/web/` (sin librerías, como las legales), con el estilo de la sección de Libotown del portfolio (`../portfolio-web/`) y
  capturas de perfiles de prueba, nunca de sus cuentas. **Interactiva y espectacular** (Francisco, al ver la primera versión:
  «quiero que sea mucho más interactiva y con más espectacularidad»): portada que se acerca al hotel, historias con el móvil fijo,
  fachada con «!», minijuegos del café y las chisteras, y Libo acompañando; sonido solo tras activarlo. **Más cozy, con la portada tal cual** (Francisco, después: «quiero que se
  sienta más cozy aun, el inicio eso si creo que es perfecto»): luz de lámpara, papel con cinta, letra a mano, guirnaldas, vela y
  ambiente de lluvia y chimenea con el sonido; la portada no se cambia sin que lo pida. **Las historias del teléfono, claras** (Francisco, 26-11-2026: «que la sección que cuando bajas se mueven las imágenes […] sea más intuitiva»; 1.148): «02 / 04», «Baja para ver: …» y una barra por paso con flechas, que se tocan. Para lectores: sin «versiones», agentes de IA ni numeración de
  portfolio, y sin prometer nada que la app no haga. Por bloques con evidencias: 1) la web, 2) el reparto en la raíz y el
  service worker, 3) publicar.
- **Libo, el gato guía** (Francisco, 20-11-2026; plan en `docs/qa/libo.md`): el gato del logo, con su nombre, es el puente
  entre la app y el nombre; te guía poco a poco por todo (por capítulos, cuando tiene sentido, siempre saltable) y te da
  sugerencias. Decisiones del mismo día: **empezar con la mascota actual** (`libotown-marca/libotown-mascota.webp`, recortada,
  con poca animación; las poses vendrán después, de su material: no inventarlas); **vive en una esquina, siempre**, con el
  bocadillo del corazón cuando tiene algo que decir; **sugerencias, una al día como mucho y sin presión**, solo de cosas
  reales y apagables en Ajustes; y **acceso al edificio desde la habitación** (la tablet sigue igual). No es un chat con IA;
  dentro del café y del taller hablan Pilar y don Celestino. **Sus poses** (Francisco, 26-11-2026, con su hoja de 15 poses: «añadelas a lo largo de la app, para que parezca que libo esta vivo y le de más alegría»; 1.147, SPEC §147): se recortan de su material con `scripts/libo-poses.mjs` (nunca inventarlas) y las elige `src/features/libo/poses.js`; con movimiento reducido no cambia solo. **Vivo aunque no le toques** (Francisco, 26-11-2026: «que libo tenga un ligero movimiento incluso cuando no estés tocándolo»; 1.148): se mece y, en calma, de vez en cuando un saltito o mira al otro lado, en la app y en la web; nunca suena ni pide nada. **Bloques 1 a 4 aprobados y publicados** (1.145.1, 25-11-2026; `docs/qa/libo.md` §6): en las
  e2e con cuenta simulada, el simulador da por vistos todos sus capítulos (`bookshelf:libo`, una lista) y por asomado el
  bocadillo del día (`bookshelf:libo-asomo` = `9999-12-31`) para que no tapen la pantalla; las pruebas de Libo lo cambian.
  **Sus avisos y sugerencias solo dicen cosas de verdad** (bloque 3): si un dato no se puede saber sin preguntar al servidor
  o sin adivinar, Libo no lo dice; una sugerencia al día como mucho, el bocadillo asoma solo una vez al día y sin sonido, y
  nunca rachas, cuentas atrás, prisas ni nada de pago. **Libo se aparta de lo que tiene controles propios** (la barra, el obrador,
  el taller y Decorar del café, las salas del hotel, el armario): ahí no sale, para no tapar a Pilar ni la barra.
  **Bloque 4** (Francisco, 22-11-2026: estados vacíos, Atrás de Android y legibilidad; **la habitación ilustrada se queda como
  está**). **Atrás del móvil cierra lo último abierto** dentro de una escena, igual que su botón de volver: toda pantalla, hoja o
  capa nueva dentro de una escena se apunta con `useAtras` (`src/hooks/useAtras.js`); en el café, su botón de volver lleva
  `data-atras` y `Cafe.jsx` añade su condición a `capaAbierta`. Sin botón de volver a la vista (a mitad de un gesto) o con
  cambios sin guardar, Atrás no hace nada. **Toques de 44 px**: un control que se dibuja más pequeño se toca en 44 sin cambiar
  su aspecto; ojo, un `clip-path` (las esquinas de píxel del café) recorta también el toque, y un pseudo-elemento se mide desde
  dentro del borde.
- Las herramientas de prueba (p. ej. simular sellos) van solo con `import.meta.env.DEV`, botón y acción.
- **Biblioteca grande** (1.59, §59): la biblioteca cerrada no monta libros; el escaparate y los lomos solo montan lo
  cercano a la vista (no medir ni buscar libros en el DOM: puede no estar montado). Las portadas se piden una vez por URL
  (`watchCover` en `BookItem.jsx`). Para medir: `node scripts/perf-large-library.mjs` (datos sintéticos, nunca la
  cuenta de Francisco); no dar por resuelto el rendimiento del iPhone sin probarlo en el iPhone.
- **Portadas que faltan** (Francisco, 7-12-2026, «La 1 y 2»; SPEC §223, 1.223.0): «Buscar portada» en la ficha vuelve a buscar en Google
  Books y Open Library (primero la de su edición por ISBN; las de otras ediciones, solo si las eliges, y quedan marcadas: los datos de una
  edición no se completan con los de otra) y, si no hay, **foto** recortada y comprimida en el móvil (600 × 900, unos 70 KB) en el almacén
  público `portadas` de Supabase, cada cuenta en su carpeta y como mucho 500. La búsqueda semanal solo pone sola la de su edición y nunca
  cambia una foto o una elegida. Compartir fotos entre lectores (la tercera opción) quedó fuera: necesitaría poder denunciar una portada
  equivocada.
- **Pruebas acotadas** a lo que se cambia: build + pruebas relevantes. **Nada de `npm run qa:full`** ni auditorías
  globales salvo que lo pida.
- **No afirmar pruebas en iPhone o Safari reales**: aquí solo hay emulación (Chromium y WebKit de Playwright).
- **Fidelidad con maquetas**: comparar capturas al mismo tamaño (390 px; revisar 360, 430 y escritorio) y declarar
  las diferencias que queden. No usar una maqueta como fondo ni recortar botones con texto de ella. Si falta un
  recurso imprescindible, decirlo y pedirlo en vez de improvisarlo.
- **Maquetas como guía, no como relleno**: no inventar funciones, datos, iconos ni adornos para llenar huecos de una
  maqueta; no implementar controles (p. ej. escaneo) solo porque aparezcan en ella. Separar ilustración, recursos,
  contenido dinámico y controles reales.
- **Efectos**: solo respuestas discretas (presión, sonido breve por acción); respetar silencio, volumen y movimiento
  reducido; nada de sonido antes de una interacción.
  **Todo lo que se toca suena** (Francisco, 30-11-2026: «noto falto de sonidos la app, quiero que todo cuando lo toques suene,
  incluso si es un sonido global para no sobrecargar de tantos sonidos diferentes la app»): cada control que se toca da un sonido;
  lo que ya tiene uno propio suena con el suyo y todo lo demás, con **un mismo sonido global** suave (no uno distinto por botón).
  Un toque, un solo sonido. **Libo sin maullido** (29-11-2026): al tocarle, algo cozy que no sea un gato. De las muestras,
  Francisco eligió **«Madera y kalimba»** (30-11-2026): el toque global es de madera (`toque` en `uiSounds.js`, puesto por
  `src/audio/toqueGlobal.js`) y Libo suena con una kalimba de dos notas (`src/features/libo/sonidoLibo.js`). La madera solo suena
  si, desde que bajó el dedo, no ha arrancado ningún otro sonido; un control que no deba llevarla, `data-sin-toque`. **Los efectos
  vienen activados de entrada** (sin ambiente ni música; quien apagó el sonido sigue en silencio). Hecho en la 1.180.0 (SPEC §180).
- **Sonidos de lumina-sfx** (https://github.com/LuminaBench/lumina-sfx; Francisco, 27-11-2026, tras escuchar las muestras de
  `qa-report/lumina-muestras/`: «Ponlos todos menos el de la lluvia, pero vamos a dejar anotado este tema para más adelante»):
  **aprobados los 14 del vídeo** (lista en «Pendiente» de `docs/ESTADO.md`); la lluvia sigue siendo la de hoy. Es una excepción
  a «sonidos propios y sintetizados» solo para esos; para otros, enseñarle muestras antes. **Hecho en la 1.170.0** (SPEC §170;
  Francisco, 28-11-2026: «Sonidos de Lumina»): están en `public/media/sonido/lumina/` y los toca `src/audio/lumina.js`. Al
  rehacerlos o añadir otro: renderizar solo lo elegido a archivos pequeños (nunca meter su motor ni su catálogo en la app), con su `LICENSE`
  y los créditos al lado; sus sonidos no se reparten como paquete. Mismas reglas de efectos de siempre.
- **Al terminar un bloque**: subir la versión en `src/diag.js`, `package.json`, `public/sw.js` (constante `VERSION`)
  y la cabecera de `SPEC.md`; añadir su sección a `SPEC.md`; y anotarlo en `docs/ESTADO.md` (apartado 0).

## 2. Comandos

```bash
npm install
npm run dev -- --port 5190 --strictPort   # servidor de desarrollo (el que usan las capturas)
npm run build                              # siempre al cerrar un cambio
npm test                                   # Vitest (dominio, catálogo, RLS con PGlite)
npx playwright test e2e/v135.spec.js --project=chromium-390x844   # e2e de lo afectado
npx oxlint src                             # lint
```

- Proyectos Playwright (`playwright.config.js`): `chromium-360x800`, `chromium-390x844`, `chromium-412x915`,
  `chromium-430x932`, `chromium-844x390`, `chromium-1440x900`, `webkit-390x844`, `webkit-844x390`,
  `chromium-390x844-reduced`. Levantan su propio servidor (no hace falta tener `npm run dev` abierto).
- Comunidad con Supabase simulado: `playwright.community.config.js` + `e2e-community/`.
- La config del panel del navegador de Claude está en `../.claude/launch.json` (entrada «bookshelf», puerto 5190).
- Producción: https://libotown.es (la dirección de antes, https://bookshelf-wine-iota.vercel.app, redirige a ella desde la
  1.136.1) · repo: https://github.com/francisykza/bookshelf (rama `main`).
  Tras subir, comprobar que `https://libotown.es/sw.js` ya trae la versión nueva (y que la dirección de antes sigue con su 308).

## 3. Mapa del código

| Zona | Dónde |
| --- | --- |
| Arranque, paneles y navegación (History API) | `src/App.jsx`, `src/domain/navigation.js`, `src/hooks/useAppNavigation.js` |
| Estado (reducer + localStorage `bookshelf:v1` + migraciones) | `src/state/useLibrary.jsx`; nube: `src/state/cloudSync.jsx`, `src/services/cloud.js` |
| Reglas puras (sin React) y sus pruebas | `src/domain/*.js`, `src/domain/__tests__/` |
| Habitación (escena, hotspots, capas, reflejos, figuras en baldas) | `src/components/room/`, coordenadas en `src/scene/sceneMap.js` (px de la ilustración 941 × 1672) |
| Biblioteca y libro físico | `src/components/shelf/ShelfView.jsx`, `BookItem.jsx` (`PhysicalBook`) |
| Ficha del libro, diario y reseñas | `src/components/book/` |
| Ordenador (6 apps) | `src/components/panels/LaptopPanel.jsx`, `DiaryApp.jsx`, `ReadingCalendar.jsx`, `src/components/computer/ComputerApps.jsx` |
| Figuras (catálogo, Ático, unboxing, detalle) | `public/figures/catalog.json`, `src/domain/figures.js`, `src/domain/figureCatalog.js`, `src/components/figures/` |
| Comunidad, rincón del lector, club | `src/features/social/`, `src/features/reviews/` |
| Sonido (sintetizado con Web Audio, un evento por acción) | `src/audio/uiSounds.js`, `src/audio/ambientAudio.js` |
| Iconos ilustrados de sección | `src/components/SectionIcon.jsx`, `public/assets/icons/sections/` |
| Prototipo de minijuego (solo desarrollo, fuera del build y de la app) | `src/features/minigames/libreria-puerto/`, `dev/libreria-puerto.html` (y `dev/libreria-puerto-app.html`, vista en el móvil de la app), `docs/qa/libreria-puerto.md` |
| «El edificio del puerto» (pisos con vecinos, en la app desde la 1.63) | `src/features/edificio/` (panel, servicio, reglas, dibujo; usa `raster.js` y `audio.js` de `minigames/libreria-puerto/`), estilos en su `edificio.css` (se carga con el panel), páginas `dev/edificio-puerto.html` y `dev/edificio-puerto-app.html`, `docs/qa/edificio-puerto.md` |

**Estilos**: `src/index.css` importa las hojas en orden y **las últimas mandan**. Las capas recientes (cada una
acotada a su zona) son: `library-143.css` (biblioteca y libro físico), `craft-144.css` (materiales de los controles
de biblioteca y ficha), `figures-145.css` (figuras en baldas, su detalle y la pantalla del portátil) y
`computer.css` (ordenador, todo bajo `.pc`), y desde la 1.46: `room-146.css` (cabecera, «Ambiente», accesos, libro de la
cama, registro y pantalla del portátil), `books-146.css` (acabado del libro físico por edición) y `search-146.css`
(buscador y confirmación del alta); desde la 1.47: `library-147.css` (cabecera compacta y fila textil de la
biblioteca) y `room-147.css` (encabezado, accesos, registro y Ambiente); desde la 1.48: `ui-148.css` (correcciones de integración y
selector de lectura); desde la 1.49: `room-149.css` (lectura sobre el libro pintado, `BedPages.jsx`). Desde la 1.51:
`room-151.css` (controles compactos y correcciones generales) y desde la 1.52 `room-152.css` (contenido del libro
pintado y luz del libro de noche) y desde la 1.53 `diary-153.css` («Mi diario» del libro: Reseña, Notas,
Historial) y desde la 1.54 `imports-154.css` (importación de Goodreads, `src/features/imports/`). Desde la 1.55
`epub-155.css` (vinculación y lector EPUB, `src/features/epub/`: el archivo vive solo en IndexedDB del dispositivo, por
cuenta; la posición del archivo y el progreso registrado son cosas distintas, §54; paginado en `epubLayout.js` y
subrayados en `epubHighlights.js`, §55) y desde la 1.58 `social-visit.css` (visita a un rincón compartido, todo bajo
`.reader-visit`; lógica en `src/features/social/visit.js` y `visitScene.js`, §56) y desde la 1.58.1 `hotfix-1581.css`
(correcciones de la auditoría del vídeo, §57: cabecera de las reseñas) y desde la 1.59 `perf-159.css` (biblioteca grande:
filas virtuales, portadas 2:3 estables, figuras del perfil, visita sin pantalla oscura, registro con teclado, §59) y desde
la 1.60 `social-160.css` (comunidad en el cuaderno: perfil, Mi rincón, Entre lectores) y `room-160.css` (libro de la cama, §60) y desde la 1.61 `social-161.css` (habitación de llegada y «Los libros de X» de la
visita, §61; la vista de libros abiertos usa `select: 'libros'` y `'libros/clave'`) y desde la 1.62 `social-162.css` (comunidad en tres pestañas, sillones con tarjeta anclada y fachada de la visita; el volver de la visita es `.reader-visit__leave`, porque `.reader-visit__back` ya era de «Sus libros») y `radio-162.css` (la radio del rincón: objeto del salón, panel y control compacto del EPUB; reproductor único en `src/features/radio/radioPlayer.js`, §62) y `club-162.css` (dentro de un club: pestañas, conversación y redactor, §62.4). La edición visual
`kindle` está retirada: dibujar siempre con `visualEdition(book)`, nunca con `book.editionType` directamente. **Día y noche son la misma habitación** (decisión de Francisco, §50). **Ojo**: `fix-138.css` aún da `top`/`left` con el área segura a `.lib-hero__back`; en un móvil real
eso desplaza el botón (en emulación el área segura es 0). Las hojas antiguas siguen cargadas: antes de crear una clase nueva,
buscar si ya existe con otro uso.

**Recursos**: los originales de diseño están en `material-diseno/`, `art-inbox/` y `assets-source/` (**no están en
git**; solo existen en el ordenador de Francisco). La app usa derivados optimizados en `public/`. Correspondencias:
`docs/design/ordenador-recursos.md`, `docs/design/materiales-controles.md`, `docs/design/asset-manifest.md`.
Maquetas de referencia: `docs/design/references/`.

## 4. Particularidades de este Windows

- Muchos archivos tienen finales de línea **CRLF**. Un reemplazo hecho con un script que busca texto con `\n` falla
  en silencio: usar la herramienta Edit, o normalizar a `\n`, reemplazar y devolver el CRLF.
- En Git Bash, los heredocs y la escritura directa pueden estropear secuencias con barra invertida (`\n`, `\u…`):
  para parches grandes, escribir un script `.cjs` en la carpeta temporal y ejecutarlo con `node`.
- Un `cat > archivo` sin heredoc se queda esperando la entrada y bloquea la orden: no hacerlo.
- Capturas: Playwright con `isMobile`, `deviceScaleFactor: 2`, y esperar a que las imágenes estén `complete`.
  La app guarda el estado con retraso: para sembrar datos de prueba usar `page.addInitScript` antes de recargar.
- Área segura en Chromium: `Emulation.setSafeAreaInsetsOverride` por CDP (p. ej. `top: 45`, como el móvil de
  Francisco). El CDP **no** emula `display-mode`: para ver la app instalada, activar a mano las reglas de
  `@media (display-mode: …)` (así se reprodujo la franja de la biblioteca, §57.3).
- Atajos `border` y `font` de las hojas antiguas reinician `border-image` y las cifras: por eso algunas reglas de
  `craft-144.css` llevan `!important`.
- Desde la 1.58.2 la única prueba que falla es `e2e/v149` en WebKit (Windows no dibuja bien `matrix3d`, ver
  `docs/ESTADO.md`). Si aparece otra, investigar antes de tocarla: no ocultarlas cambiando
  la prueba sin investigar.
- **OneDrive y Node** (14-11-2026): de repente, Node 24 lista los archivos de la carpeta como enlaces (`readdir` con
  `withFileTypes`; el `lstat` dice que no lo son). Playwright los salta y dice «No tests found», con las dos configuraciones.
  Arreglo sin tocar nada en disco: cargar `scripts/onedrive-dirent.cjs` con
  `NODE_OPTIONS="--require ./scripts/onedrive-dirent.cjs"` delante de `npx playwright test` y de `npm run build`. Vitest
  con la ruta del archivo funciona sin él.
- **Windows no distingue mayúsculas en los nombres**: un componente `Libo.jsx` junto a un módulo `libo.js` hace que
  `import … from './Libo'` cargue el `.js`. No dar a dos archivos de la misma carpeta nombres que solo cambien en mayúsculas.
- **Mientras corre una e2e, no tocar ningún archivo del proyecto**, tampoco los `.md`. El escáner de Tailwind v4 lee
  también `SPEC.md`, `CLAUDE.md` o `docs/`, y al cambiar uno el servidor de Vite de la prueba recarga la página. El 14-11-2026
  una prueba del café falló así a mitad de un cliente: al guardar `SPEC.md`, la página volvió a la habitación. Escribir los
  documentos antes o después de la prueba, o en la carpeta temporal.
