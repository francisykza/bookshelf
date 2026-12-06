# Tu huertecito · propuesta del minijuego de cultivar

Encargo de Francisco (4-12-2026): «pensemos en un minijuego en 3D de cultivar tus semillas muy cozy y artesanal en macetas para
tener tu propio huertecito».

**Nada de esto está construido ni decidido.** Es la propuesta en dibujo (`qa-report/huertecito-propuesta/`, tres láminas hechas
con el motor de la casa por la sonda `e2e-community/_probe-huerto.js`, que se borra al terminar la propuesta). Las cifras son
propuestas. Antes de construir, Francisco elige en §6.

## 1. Cómo debe sentirse

- **Lento, de tierra y de manos**: como la barra del café, cada paso tiene su gesto, su objeto y su sonido; pero sin reloj y sin
  clientes esperando. Se planta en un minuto y se vuelve al día siguiente a ver cómo ha crecido.
- **Nada se muere**: ninguna planta se marchita, se seca ni se pierde. Si un día no la riegas, espera tal como está.
- **Sin presión**: sin rachas que se pierdan, cuentas atrás, energía ni avisos insistentes. Libo o don Celestino pueden decir,
  como mucho una vez al día y solo si es verdad, «tu albahaca ya tiene hojas nuevas».
- Con las reglas de efectos de siempre: sonido breve por acción, silencio, volumen y movimiento reducido (con movimiento reducido,
  cada gesto se hace con un toque).

## 2. Dónde vive: el banco de macetas (lámina 1)

Un mueble nuevo de tu habitación, **el banco de macetas**: de madera, junto a la ventana, con seis macetas arriba, una baldita con
tarros y rafia, la paleta, el rastrillo y las tijeras colgadas, y abajo el saco de tierra, la regadera de latón y la caja de tus
sobres de semillas. Las plantas se ven crecer en el propio banco, también a quien te visita.

Tocándolo, la cámara se acerca al banco (como al mueble del almacén o a la barra del café) y se juega ahí mismo, en 3D. Cuando se
construyan la terracita o la azotea de «La casa crece», el banco se puede llevar allí; el juego es el mismo.

## 3. Cómo se planta (lámina 3)

| Paso | Objeto | Gesto | Sonido |
|---|---|---|---|
| 1. Llenar de tierra | el saco de arpillera | arrastrar hacia abajo para inclinarlo; la tierra cae a chorro | arpillera y tierra suelta |
| 2. El hoyo | la yema del dedo | mantener pulsado en el centro de la tierra | un hundido blando |
| 3. Sembrar | el sobre de papel | sacudir de lado a lado; caen las semillas una a una | papel y semillas |
| 4. Tapar | la mano | frotar en círculos hasta que la tierra queda lisa | tierra que se alisa |
| 5. Regar | la regadera de latón | inclinar y mantener; el agua oscurece la tierra | agua y gotas |
| 6. Su etiqueta | el palito de madera | tocar para clavarlo, con el dibujo de lo que has sembrado | madera clavada |

Cuidarla cada día es un solo gesto: **regar** (inclinar la regadera). Opcionales, si apetecen: quitar una hoja seca con los dedos
y girar la maceta hacia la ventana. **Cosechar**: las tijeras (cerrar con dos dedos) o recoger tocando el fruto.

## 4. Las seis primeras semillas (lámina 2)

| Planta | Maceta | Fases | Lo que da al acabar | Su detalle |
|---|---|---|---|---|
| Albahaca | barro | 4 riegos | un manojo de hojas | huele al tocarla; flores blancas al final |
| Menta | esmaltada azul | 4 | un manojo de hojas | se descuelga por el borde |
| Fresas | barro | 5 | fresas | flores blancas antes de las fresas |
| Tomatitos | crema | 5 | tomatitos | con su caña y sus lazos de rafia; flores amarillas antes |
| Lavanda | lila | 6 | un ramito | espigas moradas que se mecen |
| Girasol enano | barro | 6 | un girasol y pipas | mira hacia la ventana |

Cada planta pasa por sus fases a la vista: tierra con su etiqueta, brote, plantita, planta joven, en flor y con fruto (la lámina 1
lo enseña con el tomatero).

## 5. Lo que propongo (cifras propuestas)

- **Crece una fase por cada día que la riegas** (un riego por maceta y día, día de Madrid, contado por el servidor). Leer ese día
  no la hace crecer más deprisa, pero le da **un sol**: la cosecha sale más generosa (una fresa o un tomatito más). Así leer ayuda
  sin que dejar de leer castigue.
- **Las semillas**: un sobre de bienvenida con tres (albahaca, fresas y girasol); **cada cosecha devuelve una o dos semillas** de
  lo mismo; y **don Celestino**, de vez en cuando, da un sobre con los encargos del día (una semilla nueva cada pocos días, sin
  azar de pago). Más adelante, si Francisco quiere, sobres en el almacén con Libocoins.
- **La cosecha sirve para**: 1) **llevarte la maceta acabada a tu piso** como adorno (la planta que tú has criado, que ven tus
  visitas); 2) **el herbario**, un cuaderno con una lámina «prensada» de cada cosa que has cultivado, con la fecha; y 3) **regalar
  un ramito** a un amigo o vecino, que lo recibe en su caja de regalo. Darle hierbas y fresas a Pilar para el café, más adelante.
- **Seis macetas en el banco** desde el principio; nada se compra para jugar.
- Nunca: plantas que mueren, plagas, rachas, temporizadores, ni nada que se pague con dinero.

## 6. Lo que tiene que decidir Francisco

1. **Dónde**: el banco de macetas en tu habitación (recomendado) o una escena propia, como el taller del café.
2. **Cómo crece**: una fase por día que la riegas y un sol los días que lees (recomendado), o solo con lo que lees.
3. **Las semillas**: bienvenida, las que devuelve cada cosecha y los sobres de don Celestino (recomendado); o también sobres en el
   almacén con Libocoins desde el principio.
4. **Para qué la cosecha**: la maceta a tu piso, el herbario y regalar un ramito (recomendado); o empezar solo con la maceta.

## 7. Cómo se haría (técnico, cuando se apruebe)

- El banco, un mueble de suelo nuevo (`banco-macetas`, con su fila en `piso_catalogo`); las plantas, formas por fase como las
  miniaturas (`huerto.js`), dibujadas encima de cada maceta según el estado.
- El servidor manda: una tabla `piso_huerto` con RLS (maceta, planta, fase, último riego, soles) y funciones para plantar, regar
  (una vez por maceta y día) y cosechar; las semillas, en el inventario. Migración nueva, probada con PGlite y aplicada por él.
- Por bloques con evidencias: 1) el banco, plantar y regar con las tres semillas de bienvenida; 2) las seis semillas, la cosecha,
  la maceta a tu piso y el herbario; 3) los sobres de don Celestino y regalar un ramito.

## 8. Decidido (Francisco, 5-12-2026) y bloque 1, hecho en la 1.210.0

Francisco: «ve con el huertecito, y además quiero que el huertecito tenga otra función, que si la persona cuida sus plantas y
hace los minijuegos bien cuando las coseche recoja monedas extra diarias como recompensa». Eligió:

- **Dónde: «La terracita»** (no el banco en tu habitación). Para no quitar casillas de muebles, la jardinera va **a caballo sobre
  la barandilla de delante**: una balda de tablas con escuadras de forja y seis macetas de barro, con su cartel colgado encima.
- **Cómo crece: «Riego y sol»**. Una fase por cada día que la riegas (en días distintos); nada se muere ni se seca. Cada riego es
  un minijuego (mantener el dedo; el agua sube; soltar en la franja verde) y vale de 1 a 3: sus **estrellas** son la media.
  El **sol** son los días que lees: ese día, cada cosecha da uno más.
- **Monedas: «Cosecha diaria»**. Hecha, la planta da fruto cada día que la riegas; al recogerlo, **2, 3 o 4 Libocoins** según sus
  estrellas (1, 2 o 3), **+1 con sol**.
- **Cuánto: «Hasta 20 al día»** entre todas las macetas (lo que pasa del tope se recoge igual, sin Libocoins).

Es la **sexta excepción** a «los Libocoins solo se ganan leyendo», pedida por él. Semillas y usos de la cosecha, los recomendados
(§6.3 y §6.4), para los bloques 2 y 3.

**Bloque 1 (1.210.0, SPEC §210)**: la jardinera en la terracita, el sobre de bienvenida (una semilla de **albahaca** (4 riegos),
**fresas** (5) y **girasol enano** (6)), sembrar (se elige la semilla, el sobre se sacude y caen las semillas; después, el primer
riego), regar con su minijuego (la regadera de latón se inclina mientras mantienes; la tierra se oscurece y, si te pasas, rebosa)
y recoger (saltan los frutos y los Libocoins). Lo cuenta el servidor: `20270122120000_huerto.sql` (tabla `piso_huerto` con RLS;
`piso_huerto`, `_plantar`, `_regar`, `_recoger`; días válidos, hoy ± 1); las mismas cifras en `src/features/edificio/huerto.js`.

Quedan: bloque 2 (las seis semillas, cosechar entera, la maceta a tu piso y el herbario) y bloque 3 (los sobres de don Celestino
y regalar un ramito). Sin semillas nuevas, hoy cada maceta se planta una vez.

## 9. La planta perfecta (Francisco, 6-12-2026), hecha en la 1.212.0

«Si consigues una planta perfecta que tenga x porcentaje de salir, te de el doble de monedas y la puedas traspasar a tu hogar y te
de un efecto durante un día aparte de ser decorativa». Eligió **«1 de cada 5 con 3★»** y **«Lectura con premio»**:

- Al madurar con tres estrellas, el servidor sortea un 20 % (`piso_huerto_suerte`). La perfecta lleva aro de latón y chispitas.
- Cada cosecha suya, el doble (dentro del tope de 20 al día).
- «Llevar a tu piso»: deja la maceta libre y llega a Decorar como adorno (`planta-perfecta-<planta>`, especial).
- Ese día, apuntar lectura da 20 en vez de 10 (si ya lo habías cobrado, los 10 que faltan) y tus plantas perfectas brillan.
- De visita, las plantas de tu terracita (y tu hucha) se ven, solo para mirar.

Detalle en SPEC §212; migración `20270123120000_huerto_perfecta_y_visitas.sql` (la aplica Francisco).

## 10. Bloques 2 y 3 (Francisco, 6-12-2026), hechos en la 1.213.0 y la 1.214.0

«Vamos con los bloques 2 y 3 del huerto». Eligió **«Solo la perfecta»**, **«Según estrellas»**, **«Uno al día»** y **«Al
cosechar entera»**.

- **Bloque 2 (1.213.0)**: menta (4 riegos), tomatitos (5) y lavanda (6); «Cosechar entera» (con confirmación) arranca la planta
  madura, deja la maceta libre y devuelve una semilla con 1–2★ y dos con 3★; y **tu herbario**, una lámina por planta cultivada
  hasta el final (cosechada entera o llevada a tu piso por perfecta). A tu piso solo va la perfecta.
- **Bloque 3 (1.214.0)**: don Celestino da **un sobre con una semilla cada día que haces sus tres encargos** (si tienes la
  terracita), primero de las plantas que aún no están en tu herbario, la que menos tienes (menta, tomatitos y lavanda solo salen de
  esos sobres). **El ramito** sale al cosechar entera (hasta 9 de cada); se regala uno al día a un amigo o vecino desde «Un
  regalo» de la visita, aparte del mueble del día; llega envuelto y queda como adorno (un jarrito de loza con su ramito). En el
  herbario, lo que falta dice «Te la trae don Celestino en su sobre, el día que haces sus tres encargos».

Detalle en SPEC §213 y §214; migraciones `20270124120000_huerto_cosecha_herbario.sql` (aplicada) y
`20270125120000_huerto_sobres_ramitos.sql` (la aplica Francisco).
