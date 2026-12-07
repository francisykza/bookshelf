# Una economía que reconforte · propuesta (7-12-2026)

Encargo de Francisco: «Lo siguiente con lo que quiero que nos pongamos es con una restructuración de la economía de la
aplicación: Que se sienta reconfortante y no frustrante las recompensas que se puedan conseguir en el día a día. Añade más tipos
de paredes y colecciones de muebles. También me gustaría encontrar variantes de muebles para la estantería y la mesita donde se
coloca el libro que sean caras o se desbloqueen en ciertos niveles de reforma».

**Solo propuesta: no hay nada construido.** Las cifras son propuestas y las elige él. Lo marcado con ⚖️ cambia una regla de
recompensas, de Plumas o de «los Libocoins solo se ganan leyendo» y necesita su aprobación explícita.

## 1. Cómo está hoy (medido en el código)

### Lo que entra

| De dónde | Cuánto | Dónde está |
|---|---|---|
| Calendario de visitas | 20 / 25 / 30 / 35 al día según la semana; 80 / 100 / 120 los días 7, 14 y 21; 150 el 28. **Unos 40 de media por visita** | `calendario.js` |
| Apuntar lectura | +10 el día que apuntas | `LEYENDO` |
| Terminar un libro | +40, hasta 3 a la semana | `LEYENDO` |
| Las tres misiones del día | 10 Plumas cada una; hechas las tres, una prenda o 5 Libocoins | `dailyMissions.js` |
| Misiones semanales (en el ordenador) | 12 cada una, 5 a la semana (hasta 60) | `domain/missions.js` |
| Café | 1 a 5 al día según el nivel, y 10–100 al subir de nivel | `cafe-libreria.md` §5 |
| Huerto (con la terracita) | 2–4 por cosecha, +1 con sol, hasta 20 al día | `huerto.js` |
| Lata del casino | hasta 10 a la semana | migración del casino |

Un lector **constante** (entra cada día, hace los tres encargos, un libro a la semana) gana **unos 75 Libocoins y 30 Plumas al
día**. Uno **tranquilo** (5 días de 7, solo el encargo de leer) gana **unos 45 Libocoins y 7 Plumas al día**.

### Lo que sale

| A qué | Cuánto |
|---|---|
| Las obras y reformas (por la hucha) | 1.200 · terracita 1.000 · galería 1.500 · 2.800 · 6.000 (12.500 en total), y piden 1, 1, 2, 3 y 5 miniaturas acabadas |
| Una pieza de miniatura | 90 Plumas (150 en las especiales); 6 por miniatura |
| Muebles del almacén | **44 a la venta**: 20 o 40 los de la casa, 40 u 80 los de las habitaciones especiales, 300–600 los cinco premium. **Uno de cada cuesta 4.000** (sin lo premium, 1.800) |
| Libocoins por Plumas | 2 por Pluma, hasta 30 Plumas a la semana |
| Paredes y suelos | 4 colores y 3 suelos, **gratis y todos desde el principio** |

### Cuánto se tarda (simulado con esas cifras, todo a las obras)

| | Primera obra | Terracita | Galería | Segunda obra | Tercera obra |
|---|---|---|---|---|---|
| Constante | día 21 | día 37 | día 58 | día 96 | día 179 |
| Tranquilo | día 49 | día 66 | día 106 | día 182 | día 340 |

### Dónde frustra

1. **Lo diario son números pequeños y sueltos**: +10 aquí, +5 allá, 2–4 en el huerto, cada uno en un sitio. Nadie te dice al final
   del día «hoy has ganado esto».
2. **Al tranquilo le frenan las Plumas, no los Libocoins**: con solo el encargo de leer tarda 54 días en acabar una miniatura;
   a los 27 ya tiene las monedas de la primera obra y no puede hacerla. Es el peor sentimiento: «lo tengo y no me deja».
3. **Encargos que a veces no se pueden hacer o que obligan a gastar**: «Sella el albarán» se hace al pagar en la caja del almacén
   (hay que comprar algo); el café, el casino o las visitas no los tiene todo el mundo a mano. Ese día se pierden 10 Plumas sin culpa.
4. **Las misiones semanales están escondidas** en una app del ordenador: 60 Libocoins a la semana que casi nadie ve.
5. **Entre una obra y la siguiente, un desierto**: de la segunda a la tercera son 83 días (constante) o 158 (tranquilo) mirando
   cómo sube la hucha, sin nada intermedio que celebrar.
6. **Poco en qué gastar a medio precio**: entre los muebles de 20–80 (que se acaban pronto) y la hucha de miles no hay nada.
   37 muebles siguen retirados «en reforma» (alfombras, plantas, lámpara de mesa, cómoda…) y las paredes no se compran ni se ganan.

## 2. La propuesta: tres ritmos

La idea: **algo pequeño cada día, algo que estrenar cada semana y algo grande cada mes**, sin castigos, rachas ni cuentas atrás.
Lo grande (los precios de las obras, que él pidió más caras) no baja: se rellena el camino.

### A · Cada día cuenta

| | Qué | Cifras | Cambia regla |
|---|---|---|---|
| A1 | **El recibo del día**: en «Lo de hoy» de Libo, un tique de papel que va sumando lo ganado hoy (calendario, lectura, encargos, huerto, café) y lo que falta para lo siguiente | sin cifras nuevas | no |
| A2 | **El encargo de leer da 20 Plumas** (los otros dos siguen con 10) | 20 en vez de 10; el día completo, 40 | ⚖️ Plumas |
| A3 | **Encargos que siempre se pueden hacer**: si uno pide algo que no tienes (café sin abrir, comunidad apagada), don Celestino trae otro; y **una vez al día puedes pedirle «otro encargo»**. El del albarán ya no pide comprar: vale también mirar una oferta o seguir un mueble | sin cifras nuevas | no |
| A4 | **El encargo de la semana**, a la vista en la hoja de don Celestino (las cinco misiones semanales que hoy están en el ordenador) | las mismas: 12 cada una | no |

Con A2, el lector tranquilo hace la primera obra **el día 36 en vez del 49** (se acaba el «lo tengo y no me deja»). Al constante
no le cambia el ritmo de las obras (le frenan las monedas) y acaba cada miniatura en unos 12 días en vez de 16.

### B · Siempre hay una meta cerca

| | Qué | Cifras | Cambia regla |
|---|---|---|---|
| B1 | **Hitos a mitad de camino en la hucha**: al llegar a la mitad de cada obra o reforma, la hucha suelta un regalo (una pared nueva, §C1) | 5 regalos por la escalera | ⚖️ recompensa nueva |
| B2 | **La hucha engorda** (opcional): cada lunes, Libo echa 1 de cada 20 Libocoins que haya dentro | 5 %, como mucho 40 a la semana | ⚖️ 7.ª excepción a «solo leyendo» |
| B3 | **Cosas a medio precio**: paredes de 60–250 (§C1) y colecciones nuevas (§C2) | ver abajo | no |

B2 premia ahorrar en la hucha en vez de dejar las monedas sueltas; al constante le adelanta la tercera obra unos 11 días (del 179 al 168). Si no
convence, se quita y lo demás sigue igual.

### C · Lo que te pidió el encargo

**C1. Paredes con revestimiento.** Hoy la pared es solo un color. Propuesta: **revestimiento × color**: eliges el revestimiento y
lo tiñe uno de los colores (los 4 de hoy y dos nuevos, terracota y verde botella). Se compra una vez y vale para todas tus salas.

| Revestimiento | Cómo se consigue |
|---|---|
| Liso (el de hoy) | gratis |
| Papel de rayas | 60 |
| Papel de ramitos (flor pequeña) | 90 |
| Friso de madera a media altura | 120 |
| Ladrillo visto | 150 |
| Zócalo de azulejo hidráulico | 150 |
| Papel de mapas antiguos | hito de la hucha (B1) |
| Paneles de biblioteca, madera oscura con molduras | hito de la hucha (B1) |
| Papel de estrellas, de noche | hito de la hucha (B1) |

Colores nuevos: 30 cada uno. Todo junto, unas 700 monedas: una semana y media del constante, repartida en caprichos pequeños.

**C2. Colecciones nuevas**, cada una con 5 muebles con modelo 3D como los de la casa, en las habitaciones del almacén que hoy
esperan tras su cortina. Precio de habitación especial (40 / 80) y sin rebajas, como las del ala nueva. Opciones (solo el
género, ningún diseño reconocible):

1. **El estudio del escritor**: secreter de persiana, máquina de escribir, lámpara de banquero verde, corcho de ideas en la
   pared, papelera de mimbre con bolas de papel.
2. **Patio de azulejos**: silla de enea, mesa de forja con mosaico, tinaja con geranios, macetas azules colgadas de la pared,
   farol de forja (casa con el zócalo de azulejo).
3. **La casa de té**: biombo de papel, mesa baja con cojines, lámpara de papel de pie, bonsái sobre su peana, tetera de hierro.
4. **El rincón de la abuela**: mecedora de rejilla, costurero, radio de válvulas, aparador con puntillas, reloj de cuco
   (rehace varios de los retirados).

Propongo empezar por **dos** (1 y 2) y dejar las otras para la siguiente tanda.

**C3. Variantes de la estantería y de la mesita del libro.** (Aprobadas el 7-12-2026, con los dibujos a la vista: «Sí, constrúyelas»; y
cuatro más que pidió, de anime y de fantasía: `kotatsu` y `mesa-raices`, 500; `estanteria-santuario` y `libreria-bosque`, 1.000.) Igual que el sillón en la 1.196: cualquier modelo del rol vale, se
cambia desde Decorar y conserva su sitio y lo que tiene encima. La estantería guarda sus baldas por dentro (los libros caben igual);
cambia el mueble que las rodea.

| | Variante | Cómo se consigue |
|---|---|---|
| Mesita | Velador de mármol con pie de forja | 300 |
| Mesita | Mesita de costura con cajón y tapete de ganchillo | 450 |
| Mesita | Baúl de viaje con correas y etiquetas | al hacer **la primera obra** |
| Mesita | Mesa de atril, con el atril inclinado y su cajoncito de lápices | al hacer **la galería** |
| Estantería | Librería de nogal con cornisa y pilastras | 600 |
| Estantería | Estantería de arco con luz en la clave | 900 |
| Estantería | Librería de cristal emplomado | al hacer **la segunda obra** (además de El maestro y el alumno) |
| Estantería | La gran librería, hasta el techo, con su escalerita | al hacer **la tercera obra** |

Las de pago, como lo premium: nunca se rebajan ni salen en sobres. Las de hito llegan envueltas junto a la puerta, como las
miniaturas únicas.

## 3. Lo que no cambia

El calendario y sus cifras, lo que da leer (+10 y +40), el huerto, el café y el casino; los precios de las obras y lo que piden; 90
y 150 Plumas por pieza; el cambio de Libocoins por Plumas; la colección premium y sus precios; los sobres siguen cerrados; pity,
rarezas y figuras, sin tocar. Nada se compra con dinero (el pase de socio sigue apuntado, sin decidir).

## 4. Por bloques, con evidencias

1. **Lo diario** (A1–A4, y B1–B2 si se aprueban). Migración nueva (encargo de leer, cambiar encargo, hitos de la hucha).
2. **Las paredes** (C1): primero en dibujo, todas en un cuarto, para elegir; luego en Decorar. Migración nueva (el servidor solo
   acepta hoy los 4 colores).
3. **Las variantes** (C3): primero en dibujo junto a las de hoy; luego en el almacén y en Decorar. Migración nueva.
4. **Las colecciones** (C2): en dibujo, luego en el almacén. Migración nueva.

Cada migración la aplica él (o con «hazlo tú», por el SQL Editor con SHA-256).

## 5. Lo que tiene que decidir él

1. A2: ¿el encargo de leer da 20 Plumas?
2. B1 y B2: ¿hitos a mitad de la hucha? ¿La hucha engorda (5 %, tope 40)?
3. C1: ¿revestimiento × color? ¿Esos revestimientos y precios?
4. C2: ¿qué dos colecciones primero?
5. C3: ¿esas variantes, precios e hitos?
6. Por dónde empezar (propuesta: el bloque 1, lo diario).
