# La app, más intuitiva de punta a punta

Encargo de Francisco del 30-11-2026 («para más tarde», empezado el mismo día): «Necesito que la experiencia de la aplicación sea
más intuitiva desde añadir amigos a utilizar las distintas herramientas que ofrece la app». Primero un repaso de los recorridos y
una propuesta por orden; nada se cambia sin su visto bueno y sin maqueta.

## 1. Cómo se ha mirado

Recorrido de la 1.182.0 a 390 × 844 (Chromium, Supabase simulado, cuenta de prueba), tocando solo lo que se ve, como alguien
nuevo: tu piso, el Menú, el ordenador y sus Aplicaciones, Comunidad (buscar y seguir), el edificio, el telefonillo, el Gran
Hotel, Mi biblioteca y Libo. Capturas en `qa-report/recorrido-intuitivo/` (la lámina `recorrido-390.png` resume seis) y, en
`controles.txt`, los controles a la vista en cada paso. No es un móvil real. Dos cosas de las capturas son del simulador y no de
la app: «Amigos llega pronto» (el simulador no tiene su migración) y las portadas en blanco (sin red).

## 2. Lo que confunde

1. **Tu piso arranca mirando a una pared vacía.** Al entrar se ve la pared y la mesa con el libro; la estantería, el ordenador, el
   tablón y la puerta quedan fuera de la vista y nada dice que se puede girar ni qué se toca. Con una cuenta recién creada, en la
   prueba no salió la bienvenida de Libo (hay que comprobar por qué antes de tocarla). Quien no tiene datos guardados empieza con
   14 libros de ejemplo (`sampleBooks`: Circe, Alas de sangre…) sin que se diga que son de ejemplo.
2. **Lo mismo, con varios nombres y en varios sitios.** «Al edificio» (arriba) y «Edificio» (Menú); «Mi biblioteca» (Menú),
   «Biblioteca» (ordenador) y «Balda» (barra); «Registrar lectura» en la barra, en el Menú y en el ordenador; «Decorar» en la barra
   y en el Menú; «Calendario» y «Mi diario» en el Menú y en el ordenador; «Misiones» (Aplicaciones) y «Los encargos de don
   Celestino» (Menú); añadir un libro es «+» en la biblioteca (que abre «Ficha de biblioteca») y «Añadir un libro» en Aplicaciones.
3. **Añadir un amigo está a cuatro pasos y con tres palabras.** Menú → Ordenador → Comunidad → Lectores → buscar → «Seguir». Nada
   dice que «amigo» es que os sigáis los dos, ni avisa a la otra persona de que la sigues para que te siga. Tu código de amigo
   vive en la pestaña Amigos; la llave del edificio, en el telefonillo («Dar una llave», «Tengo una llave»). Seguir, amigo y
   vecino son tres cosas distintas que la app no explica juntas.
4. **Las herramientas, escondidas.** El ordenador enseña seis apps y doce más tras «Aplicaciones», abajo a la izquierda (Notas,
   Temporizador, Reto anual, Misiones, Citas, Añadir un libro, Importar biblioteca, Pedir recomendación, Mapa de sagas, Avisos,
   Almacén). El Almacén es un sitio del hotel, no una herramienta.
5. **El edificio: lo importante, pequeño.** El telefonillo (35 × 47 px) y el buzón (40 × 50 px) son lo más pequeño de la
   fachada aunque abren cosas clave; el café dice «Se traspasa» sin más. Para volver: «Al edificio» en tu piso y «Al puerto» en el
   hotel.
6. **Libo ayuda poco a encontrar cosas.** «¿Qué hago ahora?» sugiere una sola acción (apuntar la lectura); no hay un «¿Cómo
   hago…?» que te lleve a añadir un amigo, un libro o decorar.

## 3. Propuesta, por orden

Cada bloque, su versión, con maqueta antes y evidencias después. Sin tocar reglas de servidor salvo que se diga.

1. **Amigos, en un sitio y con un verbo.** «Amigos» en el Menú de tu rincón (en el hueco de «Edificio», que ya está arriba), que
   abre Comunidad en Amigos. Arriba, «Añadir un amigo»: buscar por alias o código, o compartir tu código o enlace. El botón dice
   «Añadir» (no «Seguir»); después, «Esperando a que te añada» y, cuando os seguís los dos, «Amigos». A quien te añade le llega un
   aviso («Ana te ha añadido. ¿La añades?») en Avisos y con Libo. En la ficha de cada amigo, «Invitar a tu edificio» (la llave,
   sin códigos que copiar); el telefonillo conserva «Tengo una llave». Por dentro sigue siendo seguirse los dos.
2. **La primera vez en tu piso.** La vista arranca hacia el rincón donde se ven la estantería y el ordenador, con un «Arrastra
   para mirar alrededor» la primera vez; la bienvenida de Libo señala también la estantería, el ordenador, el tablón y la puerta.
   Los libros de ejemplo, avisados: «Son de ejemplo» con «Empezar con los míos» (añadir o importar).
3. **Un nombre y un sitio para cada cosa.** El Menú, solo sitios y ajustes (Ordenador, Mi biblioteca, Amigos, Decorar, Ajustes,
   Sonido, Ver de noche, don Celestino), sin repetir la barra. El ordenador, todas sus herramientas en una pantalla agrupadas
   (Mi lectura, Mi progreso, Mis libros, Avisos), sin la segunda capa de «Aplicaciones»; el Almacén, solo en el hotel; «Misiones»
   abre los encargos de don Celestino. Un solo nombre: «Mi biblioteca»; «Añadir un libro» en vez de «Ficha de biblioteca».
4. **Libo, «¿Cómo hago…?».** Junto a «¿Qué hago ahora?», una lista corta (añadir un amigo, añadir un libro, invitar a tu
   edificio, decorar, temporizador…); al elegir, Libo te lleva y señala el botón, como en su guía.
5. **El edificio, legible.** El telefonillo y el buzón más grandes, con su nombre; el café que se traspasa dice qué es; «Al
   edificio» y «Al puerto» con el mismo criterio.

## 4. Decisiones que necesita

- El orden (recomendado: 1, 2, 3, 4, 5).
- En el bloque 1: si «Seguir» desaparece de la app (todo pasa a «Añadir») o se queda para lectores que no son amigos (seguir sus
  reseñas). Recomendado: «Añadir» para amigos y «Seguir» solo en las reseñas de desconocidos.

**Respuesta de Francisco** (30-11-2026): «Sí, amigos primero». Se empieza por el bloque 1, con maqueta.

## 5. Bloque 1, amigos: la maqueta

Sobre la app real a 360 y 390, en `qa-report/amigos-propuesta/` (láminas `amigos-390x844.png` y `amigos-360x800.png`;
`antes-despues-390.png` compara con lo de hoy, guardado en `antes/`). Lo que cambia:

1. **«Amigos» en el Menú de tu rincón**, en el hueco de «Edificio» (que ya está arriba como «Al edificio»), con el icono de la
   comunidad y el número de quien quiere ser tu amigo. Abre Comunidad en la pestaña Amigos. Desde el ordenador, Comunidad
   también abre en Amigos (hoy abre en Lectores).
2. **Arriba de Amigos, «Añadir un amigo»**: una frase que explica qué es ser amigos («Cuando os añadís los dos, sois amigos:
   veis qué leéis, os regaláis cosas y podéis vivir en el mismo edificio»), el buscador «Su alias o su código», tu código y
   «Compartir mi enlace». Debajo, **«Quiere ser tu amigo»** (quien te sigue y tú no) con «Añadir» y «Ahora no»; luego, lo que te
   ha llegado.
3. **El botón dice «Añadir»**. Tras pulsarlo, «Esperando a que te añada. Le ha llegado un aviso.» con el sello «Añadida/o».
   Cuando os seguís los dos, pasa a «Tus amigos».
4. **La ficha de cada amigo, con dos botones**: «Visitar su piso» e «Invitar a tu edificio» (la llave, sin códigos). Lo demás
   (recomendar un libro, leer el mismo, leer juntos en la sala) va en «Más cosas juntos», que se despliega.
5. **El aviso**: «Dani quiere ser tu amigo.» en Avisos del ordenador (y con Libo), que lleva a Amigos.
6. **El enlace**: «Compartir mi enlace» comparte `libotown.es/#amigo=CÓDIGO`; al abrirlo, una hoja «Ana te invita a ser
   amigos» con «Añadir a Ana» y «Ahora no» (sin cuenta, primero se crea).
7. **Sin amigos todavía**: la tarjeta de añadir y «Aún no tienes amigos aquí. Pásale tu enlace a quien quieras: con un toque,
   os añadís.»

Por dentro sigue siendo seguirse los dos: sin servidor ni migración. «Quiere ser tu amigo» sale de `solicitudes` de
`loadAmigos`; el aviso, del mismo dato en el cliente; el enlace funciona como `#llave=`; «Invitar a tu edificio» es
`darLlaveAmigo`. El telefonillo conserva «Tengo una llave». Pendiente de decidir: si «Seguir» se queda en Lectores para
las reseñas de desconocidos (recomendado) o todo pasa a «Añadir».

**Hecho y publicado en la 1.183.0** (1-12-2026), con «Seguir» solo en Lectores.

## 6. Bloque 2, la primera vez en tu piso: la maqueta

Francisco, 1-12-2026: «Sí, bloque 2». Recorrido de la 1.183.0 como una cuenta recién creada (sin Libo visto, con los libros de
ejemplo y la habitación de estreno, `starterRoom` de `src/features/edificio/demo.js`) y maqueta sobre la app real a 360 y 390
(DOM y estilos inyectados por una prueba temporal ya borrada). Capturas en `qa-report/primera-vez/` (`antes/`, `maqueta/` y las
láminas `lamina-chromium-390x844.png` y `lamina-chromium-360x800.png`).

**Lo que se ve hoy:**

- La habitación de estreno no tiene escritorio: **ni el ordenador ni el tablón salen en la escena** (los dos van montados en un
  escritorio, `ordenadorDe`); solo se llega a ellos por el Menú. Desde el sillón se ve una pared vacía con la mesa baja y el
  libro; la estantería y la puerta quedan detrás, a la derecha, y muy de lado (girar hacia ellas enseña su costado).
- La cuenta nueva empieza **«leyendo» Circe**, que es de ejemplo («Registrar lectura · Circe»), con 14 libros de ejemplo en la
  estantería sin que nada lo diga.
- La bienvenida de Libo señala solo botones (Registrar lectura, Balda, Menú, Al edificio). Que no saliera en el recorrido del
  30-11 era del simulador de las pruebas (da a Libo por visto), no de la app: con una cuenta nueva sí sale.

**La propuesta:**

1. **La habitación de estreno trae un escritorio** con el ordenador y el tablón, en la pared que se ve desde el sillón, detrás
   de la mesa con el libro. Así, al entrar, la vista ya enseña lo principal sin girar. A las cuentas que ya existen no les cambia nada.
   (La maqueta decía que necesitaba una migración; al hacerlo se vio que no: desde la 1.89 un escritorio liso se pone sin
   copia en el inventario, como esencial.)
2. **Libo enseña la habitación, no solo los botones**: «Tu libro, en la mesa», «El ordenador y tu tablón», «Tu estantería» (la
   cámara va a ella, como con «Balda») y «Al edificio». Cuatro pasos, con Atrás y Saltar como hoy; con movimiento reducido, sin
   viaje de cámara.
3. **Después, «Arrastra para mirar alrededor»** (y «Toca el suelo para ir andando») en una nota pequeña sobre el suelo, solo la
   primera vez y hasta el primer arrastre.
4. **Los libros de ejemplo, avisados**: en la estantería (mientras queden), «Son libros de ejemplo» con «Empezar con los míos» y
   «Dejarlos por ahora»; Libo lo dice en sus pasos. «Empezar con los míos» abre una hoja: quita los libros de ejemplo (los de
   `source: 'sample'`) y lo que se apuntó de ellos, sin tocar nada tuyo, y lleva a «Añadir mi primer libro» o «Traer mi
   biblioteca» (Goodreads). «Dejarlos por ahora» esconde la nota en ese dispositivo.

**Decisiones que necesita:** si la habitación de estreno trae el escritorio (recomendado) o se
queda como está y Libo señala el ordenador en el Menú; y si «Empezar con los míos» quita los de ejemplo (recomendado) o solo
lleva a añadir libros y los deja.

**Elegido** (1-12-2026, «Sí, así»): las dos recomendadas. **Hecho en la 1.184.0** (SPEC §184), sin migración.

## 7. Bloque 3, un nombre y un sitio para cada cosa: la maqueta

Francisco, 2-12-2026: «continua» (los bloques 3 a 5 se aparcaron por el Design System y el mapa, ya publicados). Recorrido de la
1.188.0 y maqueta sobre la app real a 360 y 390 (DOM cambiado solo en la página de una prueba temporal,
`e2e-community/tmp-bloque3-maqueta.spec.js`, que se borra al decidir). Capturas en `qa-report/bloque3-propuesta/` (`antes-*/`,
`maqueta-*/` y las láminas `lamina-1-menu-*.png` y `lamina-2-ordenador-*.png`).

**Lo que se ve hoy:**

- **El Menú de tu rincón repite**: Decorar (ya está en la barra), Registrar lectura (en la barra y en el ordenador), Calendario y
  Mi diario (en el ordenador). Con todo, a 390 px hay que desplazarlo para llegar a «Ver de noche».
- **El ordenador tiene dos capas**: seis apps en el escritorio y otras doce tras el botón «Aplicaciones» de abajo, que no se ve
  a la primera. En el cajón se repiten Avisos (ya es la tarjeta del escritorio) y la cuenta («Cuenta y copias» abre lo mismo que
  Ajustes), y está el Almacén, que es un sitio del hotel.
- **Nombres distintos para lo mismo**: «Mi biblioteca» (Menú) y «Biblioteca» (ordenador); «Balda» en la barra para tu
  estantería; «Misiones» en el ordenador (las de la semana) frente a «Los encargos de don Celestino» (los del día) en el Menú;
  «Ficha de biblioteca» al añadir un libro, que en el ordenador se llama «Añadir un libro».

**La propuesta:**

1. **El Menú, solo sitios y ajustes, en una sola balda que cabe sin desplazar**: Ordenador y Mi biblioteca; el Tablón; Amigos y
   Sonido; Ajustes y Ver de noche; y al pie, los encargos de don Celestino. Fuera Decorar, Registrar lectura, Calendario y Mi diario
   (siguen en la barra y en el ordenador).
2. **El ordenador, en una sola pantalla**: debajo de las seis apps, «Leyendo ahora» y los avisos, el resto agrupado con la misma
   tarjeta: **Mi lectura** (Notas, Temporizador, Radio), **Mi progreso** (Reto anual, Encargos de don Celestino, Misiones de la
   semana, Citas) y **Mis libros** (Añadir un libro, Importar biblioteca, Pedir recomendación, Mapa de sagas). Sin el botón ni el
   cajón «Aplicaciones». Fuera Avisos (ya es la tarjeta), «Cuenta y copias» (es Ajustes, en el Menú) y el Almacén (se llega por
   el hotel o con el mapa; la tarjeta de ofertas del escritorio y la «!» del monitor se quedan).
3. **Un solo nombre para cada cosa**: «Mi biblioteca» también en el ordenador; «Balda» pasa a **«Estantería»** (la de tu piso;
   la biblioteca es la lista entera); las misiones con su nombre entero (**«Encargos de don Celestino»**, los del día, y
   **«Misiones de la semana»**, las de siempre); y la hoja de añadir un libro se titula **«Añadir un libro»**.

Nada cambia en el servidor ni en las reglas: solo dónde está cada cosa y cómo se llama. **El icono de «Ver de noche» de la
maqueta es el de píxel que ya tiene su cartel**, más sencillo que los dibujos de la balda: o se queda así, o me pasas un dibujo
de la luna como los demás, o «Ver de noche» sigue como cartel ancho al pie.

**Decisiones que necesita:**

- «Balda» → **«Estantería»** (recomendado) o se queda «Balda».
- Las misiones: **«Encargos de don Celestino» y «Misiones de la semana»**, juntas en Mi progreso (recomendado), o un solo
  «Misiones» que abra las dos.
- «Ver de noche»: **en la balda con el icono de píxel** (recomendado, sin esperar a un dibujo), con un dibujo tuyo, o como cartel.

**Respuesta de Francisco** (2-12-2026, al ver las láminas): «todo bien, pero esto no me gusta demasiada información, y muy plana
y sosa» (con una captura de la lista de herramientas, que en la maqueta seguía en filas), «además me gustaría que el icono de libo
con el mapa que pusimos lo hicieras un poco más icono». Se entiende que el resto vale, con las tres recomendadas (Estantería, los
dos nombres de las misiones y Ver de noche en la balda).

**Segunda vuelta** (`maqueta2-*/` y `lamina-3-segunda-vuelta-*.png`):

- **Las herramientas, en fichas**: en vez de once filas con flecha, cada grupo es una tarjeta con sus fichas cuadradas (el icono
  de píxel grande y un nombre corto debajo), con un color por grupo: **Mi lectura** en salvia (Temporizador, Radio, Notas), **Mi
  progreso** en mostaza (Reto anual, Encargos con la cara de don Celestino, Misiones, Citas con su punto si hay sobre) y **Mis
  libros** en terracota clara (Añadir, Importar, Recomendar, Sagas). El nombre entero va en la etiqueta del lector de pantalla.
  Los iconos son los de píxel que ya usa el ordenador (`PortIcon`), a 40 px; Notas, Añadir y Sagas, con los de lápiz, «+» e hilo.
- **Libo con el mapa, más icono**: dentro de una ficha cuadrada de 44 px, del alto de volver, con el borde y la sombra dura de
  píxel. Tres opciones: **A**, ficha de papel; **B**, ficha verde bosque, el color de las cabeceras; **C**, ficha de madera con
  Libo asomando la cabeza por encima.

**Tercera vuelta, con sus iconos** (Francisco, 2-12-2026: «mira te he preparado iconos para que los uses y también otro mapa»;
`maqueta3-*/` y `lamina-4-con-tus-iconos.png`). Sus originales, fuera de git: `libotown-marca/herramientas-ordenador.webp` (doce
fichas, 3 × 4, con el damero pintado) y `libotown-marca/libo-mapa-icono.webp` (Libo con el mapa, en su ficha de latón).
`scripts/iconos-herramientas.mjs` les quita el damero de alrededor y los deja en `public/assets/ordenador/{id}-{64,128,192}.webp`
y `public/assets/libo/libo-mapa-icono-{48,96,144}.webp`; nunca se redibujan.

- **El botón del mapa es su ficha** (48 px, junto a volver, con la sombra dura): sustituye a las opciones A, B y C.
- **Las herramientas son sus doce fichas** (64 px, cuatro por fila, con el nombre debajo): **Mi lectura** (azul): Temporizador
  (el cronómetro), Sesiones (el reloj de arena), Radio y Notas; **Mi progreso** (dorado): Reto anual, Encargos (don Celestino con
  la lista), Misiones (el gato pirata) y Citas (con su punto si hay sobre); **Mis libros** (rosa): Añadir, Importar (la grúa),
  Recomendar (el megáfono) y Sagas (el túnel de libros).
- **Pendiente**: el reloj de arena se entiende como **Sesiones**, que hoy está entre las seis de arriba: o sale de arriba (se
  quedan cinco) o se queda en los dos sitios.

**Cuarta vuelta** (Francisco, 2-12-2026: «prueba con este icono de mapa, y, me gustan como quedan los iconos, pero no se como lo
podríamos integrar para que no sature de información, toda en un solo lugar»; `maqueta4-*/`, `lamina-5-mapa-y-carpetas.png` y
`lamina-6-pestanas-y-en-su-sitio.png`). Su nuevo original, fuera de git: `libotown-marca/libo-mapa-busto.webp` (Libo con el mapa
y la brújula, sin ficha); el mismo script lo recorta en `public/assets/libo/libo-mapa-busto-{48,96,144}.webp`.

- **El botón del mapa**, su Libo con el mapa y la brújula, suelto (48 px, junto a volver, con la sombra dura).
- **Tres maneras de que las doce no salgan juntas**:
  - **A · Carpetas**: una fila con tres carpetas (Mi lectura, Mi progreso, Mis libros), cada una con sus cuatro fichas en pequeño;
    al tocarla se abre encima con las cuatro en grande.
  - **B · Pestañas**: una sola tarjeta «Herramientas» con pestañas (Lectura, Progreso, Libros) y una fila de cuatro.
  - **C · Cada una en su sitio** (la que propongo): las de lectura dentro de «Leyendo ahora», debajo del libro que lees (son para
    ese libro); las de progreso y de libros, en dos carpetas. Con C, Sesiones sale de las seis de arriba (ya está con tu libro).
- **Pendiente de que elija** la manera (y, con ella, dónde queda Sesiones).

**Quinta vuelta: elige las pestañas (B)** (Francisco, 2-12-2026: «esta me gusta, solo cambiando, que si todos los iconos de una
fila son azules que su opción aparezca azul, y así con las tres secciones, y el mapa me gusta ya así»; `maqueta5-*/` y
`lamina-7-pestanas-con-color.png`).

- **El mapa, aprobado**: su Libo con el mapa y la brújula, sin ficha (`libo-mapa-busto-*`).
- **Las herramientas, en una tarjeta con pestañas** (Lectura, Progreso, Libros) y una fila de cuatro; **cada pestaña con el color
  del marco de sus fichas**: activa, llena (Lectura #536b85, Progreso #8f6220, Libros #9c5b52, texto claro, contraste ≥ 5:1); las
  otras, en su tono claro (#dbe3ec, #f3e2bf, #f1d6cf, texto oscuro). Al construirlo van como tokens en `tokens.css` (también en
  el modo noche).
- **Pendiente**: Sesiones (está en la pestaña Lectura y entre las seis de arriba) y su visto bueno para construirlo.

**Construido en la 1.189.0** (Francisco, 2-12-2026: «Sí, constrúyelo», con Sesiones solo en la pestaña Lectura; SPEC §189;
evidencias en `qa-report/v1189-un-sitio/`). La prueba temporal de la maqueta se ha borrado.

## 8. Bloque 4, Libo, «¿Cómo hago…?»: la maqueta

Francisco, 2-12-2026, «continua» tras publicar la 1.189.0. Maqueta sobre la app real a 360 y 390, con las piezas nuevas puestas
encima solo para enseñarlas, en `qa-report/bloque4-propuesta/` (láminas `lamina-1-como-hago.png` y `lamina-2-te-lleva.png`;
capturas en `maqueta-390x844/` y `maqueta-360x800/`).

- **Dónde**: un botón más en «Lo de hoy» de Libo, «¿Cómo hago…?», siempre a la vista (junto a «¿Qué hago ahora?» cuando sale).
  Al tocarlo, **la misma tarjeta** cambia a la lista (pestaña «¿Cómo hago…?», «Dime qué quieres hacer y te llevo.») y «‹ Lo de hoy»
  vuelve. No se abre otra capa encima.
- **Ocho cosas, todas de verdad**: Añadir un amigo, Invitar a tu edificio, Añadir un libro, Traer tu biblioteca (importar),
  Apuntar lo que has leído, Decorar tu piso, Poner el temporizador e Ir a otro sitio (el mapa). Cada fila lleva **el dibujo del
  botón al que te lleva** (sus fichas del ordenador, los objetos del escritorio o su Libo con el mapa) y, debajo, **dónde está**
  («Menú › Amigos», «Abajo, «Decorar»»…).
- **Te lleva y te lo señala**: lo que está en tu piso (Registrar lectura, Decorar, el mapa) no te mueve: Libo lo señala ahí mismo
  con el velo y su tarjeta, como en su guía. Lo que está en otro sitio te lleva (Amigos, el ordenador en su pestaña, Añadir un
  libro, Importar, el telefonillo) y, al llegar, te lo señala. La tarjeta dice qué hacer en una frase y **«La próxima vez: …»**, el
  camino de siempre, para que la segunda vez no haga falta. «Entendido» la cierra; lo señalado se puede tocar directamente.
- **Sin servidor ni migración**; solo en tu piso (donde está «Lo de hoy»).
- **Pendiente de que lo vea**: la lista (si sobra o falta algo) y su visto bueno para construirlo.

**Construido en la 1.190.0** (Francisco, 2-12-2026: «Sí, constrúyelo»; SPEC §190; evidencias en `qa-report/v1190-como-hago/`). La
prueba temporal de la maqueta se ha borrado.

## 9. Bloque 5, el edificio, legible: la maqueta

Francisco, 2-12-2026, «Vale bloque 5» tras publicar la 1.190.0. Maqueta sobre la app real a 360 y 390, con lo nuevo puesto
encima solo para enseñarlo, en `qa-report/bloque5-propuesta/` (láminas `lamina-1-portal-390x844.png`,
`lamina-1-portal-360x800.png` y `lamina-2-volver.png`; el «antes» en `antes-390x844/` y `antes-360x800/`).

- **El telefonillo y el buzón, más grandes**: una vez y media (su propio dibujo del lienzo de la fachada, agrandado sin suavizar,
  no redibujado) y lo que se toca crece igual: el telefonillo pasa de 35 × 47 px a 53 × 71 y el buzón de 40 × 50 a 60 × 75 (a
  390). La luz ámbar del telefonillo sigue en su rejilla. Dos maneras para elegir:
  - **A, con su nombre**: placas de latón en el zócalo, a la misma altura, «Buzón» y «Telefonillo» (esta con su auricular). Bajo
    el telefonillo tapaban la puerta, por eso van en el zócalo.
  - **B, solo más grandes**: sin letrero nuevo; el telefonillo conserva solo su plaquita del auricular, como pidió en la 1.163
    («Telefonillo» escrito «ocupa demasiado»). El nombre sigue en la etiqueta accesible.
- **El café dice qué es**: el aviso de papel pasa de «Se traspasa» a «Se traspasa · Puede ser tuyo» (en dos líneas), que es lo que
  pasa dentro: Pilar te da las llaves y le pones nombre. Igual en A y en B.
- **Volver, con el mismo criterio**: el botón dice el sitio al que vuelves y un sitio se llama siempre igual. Al portal de tu
  edificio se vuelve desde el café («Al portal»), el hotel («Al puerto») y el piso de un vecino («Al portal»), y desde tu piso se
  va con «Al edificio»: todo pasa a **«Al edificio»** (comprobado que «Al puerto» deja en el mismo portal). Desde una sala del
  hotel, «A la calle» pasa a **«Al Gran Hotel»**, como su placa en el portal. «A tu piso» (el portal) y «A tu café» (el café de un
  amigo) no cambian. Al construirlo, también el paso de la guía de Libo en el hotel que dice «Al puerto» (`libo.js`).
- **Sin servidor ni migración.** Nota: en el mapa de Libotown el portal se llama «Vecinos» («El portal de tu edificio»); es el
  nombre del destino, no un volver, y no se toca en este bloque.
- **Pendiente de que lo vea**: A o B, y su visto bueno para construirlo.

**Construido en la 1.191.0** (Francisco, 2-12-2026: «Construye la A»; SPEC §191; evidencias en `qa-report/v1191-edificio-legible/`).
Al construirlo: las plaquitas abren lo suyo al tocarlas (como la del auricular desde la 1.163), con letra de 12 px como los
demás carteles; en la fachada 2D (sin WebGL), donde el aviso del café cuelga hasta el zócalo, la del telefonillo baja a la acera,
bajo el aviso. Las pruebas temporales de la maqueta se han borrado.
