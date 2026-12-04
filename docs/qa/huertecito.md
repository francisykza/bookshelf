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
