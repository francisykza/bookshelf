# Las miniaturas en cola: la casa victoriana y el barco en botella

Encargo de Francisco (29-11-2026), con la librería en miniatura ya publicada (1.171): «vamos con las otras miniaturas que te
dije». Eligió las cuatro recomendadas: **en cola, con las mismas Plumas**; para «El tutor» de Robin Schone, **una casa
victoriana**; para el anime tipo One Piece, **un barco en botella**; y **verlas acabadas antes de partirlas**. Tras la vista
previa sobre la mesa baja (capturas en el chat): «Sí, pártelas».

De las obras se toman solo guiños y género, con toque cozy: nunca personajes, logos, barcos reconocibles ni escenas.

## 1. Cómo se juega

- **Tres miniaturas en orden**: la librería (1.171), la casa victoriana y el barco en botella. Cada una tiene seis piezas y
  cuesta lo mismo: **90 Plumas por pieza** (las de las misiones del día, §171). Toda la cola, en 18 piezas.
- **Al acabar una empieza la siguiente**: la sexta pieza la acaba y, con las próximas 90 Plumas, llega la caja de la siguiente
  con su primera pieza. **La acabada se queda** donde esté (colocada o en tu balda).
- Las demás piezas montan un paso más la miniatura que llevas, también si está colocada o aparcada.
- **Con las 18** ya no llegan más: las Plumas se siguen ganando y se guardan para lo que venga.
- Las tres son **especiales**: no se compran, no salen en sobres, no se regalan ni se reciclan.

## 2. Las piezas

**La casa victoriana** (`miniaturaVictoriana.js`; el color es el de la puerta y las cortinas: granate, azul o musgo):

1. El zócalo con la acera de losas y la caja del kit.
2. La casa de ladrillo con sus juntas, la cornisa, el tejado de pizarra, la buhardilla y dos chimeneas.
3. La planta baja de estuco, el pórtico, la puerta con su montante y la aldaba.
4. El mirador con el estudio abierto (escritorio, lámpara verde, libros, una carta, el tintero y la pluma), el mirador de arriba
   con cortinas y las ventanas de guillotina; se encienden de tarde.
5. La verja, la farola de gas, la jardinera, dos bojes recortados y la hiedra.
6. El banco con la chistera y un libro, y un paquete en el escalón: acabada, ya sin la caja.

**El barco en botella** (`miniaturaBarco.js`; el color es el de la franja del casco: mostaza, azul o terracota). Rehecho tras
ver la primera versión (Francisco: «el de one piece quiero que se vea mucho más espectacular»):

1. La peana de dos alturas, con la placa de latón y las cunas.
2. La botella, con tres brillos, y el corcho con su lacre.
3. El mar con su franja de luz y la espuma, la ola de proa que se riza y salpica, la estela; y el casco con sus castillos, tres
   ventanas de popa encendidas, la franja con filetes dorados, las portas con cañones y un mascarón dorado de libro abierto.
4. Tres mástiles con tres velas cada uno, a rayas.
5. La cofa, la bandera negra con un libro, los gallardetes, el bauprés con dos foques, los obenques, una guirnalda de farolillos
   que cuelga y dos faroles de popa; se encienden de tarde.
6. El sombrero de paja sobre la botella, el cofre del tesoro con monedas que brillan, el timón, el catalejo, el mapa y una gaviota
   en el corcho: acabado.

## 3. Servidor

Migración `supabase/migrations/20270106120000_miniaturas_cola.sql` (re-ejecutable, **la aplica Francisco**):

- Las doce filas nuevas de `piso_catalogo` (`casa-victoriana-miniatura-uno` … `casa-victoriana-miniatura` y
  `barco-botella-miniatura-uno` … `barco-botella-miniatura`), de «encima», 1 × 1, 3 tonos, especiales.
- `piso_cuentas.miniatura` cuenta todas las piezas, **de 0 a 18**: de la 1 a la 6, la librería; de la 7 a la 12, la casa; de la
  13 a la 18, el barco. Quien tenga 6 tiene la librería acabada y su próxima pieza es la primera de la casa: nadie pierde nada.
- `piso_miniatura_id(n)` da el id de cada pieza de la cola, y `piso_miniatura_avanzar(me)` (con las mismas firmas que en la 1.171,
  cerradas a los clientes) gasta 90 Plumas por pieza hasta la 18. Con la primera de una miniatura nueva no cambia nada de lo que
  ya tienes; con las demás, tu copia y la del piso pasan a la fase siguiente.
- Sin la migración, el servidor de la 1.171 se queda en la librería acabada y guarda las Plumas: la app no se rompe.
- Las vitrinas (§6): sus tres filas; la de cristal con la primera pieza de todas y, una vez, a quien ya tenga piezas;
  `piso_visita` con `miniaturas`; y `piso_talleres` con el aparador y la torre en Ebanistería.

## 4. En la app

- `miniatura.js` sabe de la cola (`COLA`) y de cada serie: una fase por serie (`miniaturasDe`), y el piso recordado se pone al
  día por serie (`miniaturaAlDia` con una lista), sin tocar las acabadas.
- **Libo lo cuenta** con el nombre de cada una y su albarán (desde el §7): «¡Ha llegado un paquete del taller de Olmo! Tus 90
  Plumas ya son una miniatura nueva: una casa victoriana en miniatura.», «… ya son una pieza nueva de tu casa victoriana en
  miniatura.» y «… Trae la última pieza de tu barco en botella.». Al abrir la última caja: «Ya tienes todas las miniaturas.».
- «Lo de hoy» y la hoja «Hoy» siguen contando las Plumas hasta que la cola está entera.

## 5. Pruebas

- Vitest: `miniaturas-cola.rls.test.js` (PGlite con todas las migraciones: la cola de 18 igual en el servidor y en `catalog.js`;
  de la librería acabada a la casa, que se queda; la casa aparcada sube de fase sin tocar la librería; de la casa al barco y la
  sexta del barco; con 18, nada más), `miniatura.rls.test.js` (la de la 1.171, con su último caso al día), `miniatura.test.js` y
  `loDeHoy.test.js`.
- E2E `e2e-community/v1172-miniaturas.spec.js` (Chromium 360 y 390): el recorrido grabado; las seis fases de cada una sobre la
  mesa baja, y de noche las acabadas; los tres expositores de día y de noche y la nota de cerca; y la vitrina que llega con la
  primera pieza y, en una visita, enseña las del vecino. Regresión: `v1171-miniatura` y `v1170-lumina`. Emulación, sin móviles
  reales.

## 6. Las vitrinas

Francisco, 29-11-2026, tras ver la primera entrega: «que las miniaturas tengan un lugar fisico donde poder verse, y que puedas
tener expositores o estantes para poder verlas en tu habitación». Eligió **«Vitrina que las enseña»** y **«Uno gratis, más a la
venta»**.

- **Enseñan solas todas tus miniaturas** (`vitrinaMiniaturas.js`): una por balda iluminada, en el orden de la cola y tal como van
  (a medio montar, se ve a medio montar). Las que aún no has empezado esperan en su peana, tapadas con un paño. No se colocan
  miniaturas a mano: basta con tener el expositor en el piso.
- **Tres modelos**: la **vitrina de cristal** (2 × 1, especial, **gratis con tu primera pieza**, una vez; quien ya tenga piezas la
  recibe con la migración); el **aparador** (3 × 1, las tres en fila sobre una cómoda) y la **torre** (1 × 1, cuatro pisos), poco
  comunes, **a 40 Libocoins en el almacén** (Ebanistería; no salen en sobres). Precio y taller, a confirmar por Francisco.
- **Al tocarla, de cerca** (`VitrinaVista.jsx`): una nota de papel con cada miniatura en grande, su nombre y cómo va («Acabada»,
  «Pieza 2 de 6» o cuándo llega). Flechas, teclas, puntos; Escape y Atrás la cierran.
- **De visita**, enseñan las de quien vive allí (`piso_visita` da sus piezas) y la nota se titula «Las miniaturas de X».
- De noche, la tira de luz de cada balda brilla.

## 7. La caja de cartón de cada pieza

Francisco, 29-11-2026, tras ver las vitrinas: «la notificación de libo [...] se ve muy plana y sin alma. Me gustaría que todo el proceso de las miniaturas sea más artesanal, que puedas abrir una caja de cartón con la pieza dentro y se coloque en el expositor o donde la tengas».

- **Sin migración**: el servidor monta la pieza al llegar, como hasta ahora. Lo que se guarda, en el dispositivo y por cuenta
  (`paquetesMiniatura.js`, `bookshelf:miniatura-cajas:<uid>`), es hasta qué pieza has abierto cada miniatura y qué piezas
  esperan en su caja. Hasta abrirla, tu piso y tus vitrinas enseñan la fase de antes. Lo que llegó en otro dispositivo o antes de
  la 1.172 se da por abierto: nunca aparecen cajas viejas.
- **Libo avisa con un albarán** de papel kraft (de dónde viene, qué pieza trae y su nombre, «Frágil») y «Abrirlo» o «Luego».
- **La caja es un objeto 3D de tu piso** (Francisco, al ver la primera versión plana: «la caja querría que se viese
  físicamente en 3D no como una imagen plana»): una caja de cartón en el suelo junto a tu puerta, sin pisar muebles, hasta que la
  abras (también al volver a abrir la app). Su etiqueta «Un paquete» va encima o, si la puerta queda a tu espalda, en el borde
  con una flecha.
- **Se abre a mano ahí mismo, en 3D**: la cámara baja hasta ella y cada paso pasa en la escena, con su gesto, su objeto y su
  sonido: el cúter por la cinta, las dos solapas, la viruta que vuela y cae al suelo y el paquete de papel de seda, del que sale
  la pieza flotando. Una «!» sobre lo siguiente; un toque hace el paso solo; con movimiento reducido, directo.
- **La pieza vuela en 3D a su sitio**: donde tienes la miniatura, o su balda de tu vitrina, o la balda de Decorar si aún no
  tiene sitio. La cámara la sigue por la habitación, encaja y Libo lo celebra.
- **Pruebas**: Vitest `paquetesMiniatura.test.js`; E2E `v1172-caja.spec.js` (y `v1172-miniaturas` y `v1171-miniatura`, con la
  caja). Emulación, sin móviles reales.

## 8. La torre del dragón y el bar del sótano (1.177)

Francisco, 29-11-2026: «una inspirada en alas de sangre que sea espectacular pero sin perder ese toque cozy y otra que sea el bar
iconico de como conoci a vuestra madre»; plan aprobado («Sí, así»), rehechas tras verlas en dibujo (el dragón más grande, 2 × 1, y
el bar con más volumen) y montadas («Sí, móntalas»).

- Detrás del barco: **la torre del dragón** (piezas 19 a 24) y **el bar del sótano** (25 a 30); `PIEZAS_TOTALES` = 30.
- Pasos: la torre, «El risco y la base», «La torre de piedra», «El estudio, el balcón y la chimenea», «El dragón dormido», «Las
  alas y los cuernos», «Las brasas, los farolillos y el banco»; el bar, «La base y la tarima», «Las paredes de ladrillo y la
  escalera», «La barra y las botellas», «El reservado y la mesa del grupo», «El letrero y las lámparas», «Las pintas, el paraguas
  y la diana».
- Servidor: `20270108120000_miniaturas_dragon_bar.sql` (doce filas de `piso_catalogo`, el límite en 30, `piso_miniatura_id` y
  `piso_miniatura_avanzar`).
- Expositores: la vitrina, tres baldas (librería y casa; barco y bar; la torre sola arriba); el aparador, con un cuerpo alto para
  la torre y el bar; la torre, cinco pisos. El Gabinete, con la urna más larga. Detalle en SPEC §177.
