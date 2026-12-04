# La casa crece: las reformas de tu casa

Francisco, 4-12-2026: «Pensar en otro tipo de reforma más motivante como la cafetería, que añada habitaciones o escaleras a otros
pisos». Maqueta en `qa-report/casa-crece-propuesta/` («Me gustan las reformas»; después, «añade al plan de reforma una terracita»).
El 4-12-2026, «Vamos con la 2, y cuando estén preparadas ponme a mi cuenta todas las reformas».

## 1. La escalera de reformas

Las tres obras de la 1.197 (paredes que se corren, de 9 × 9 a 12 × 12) siguen igual. Las cuatro reformas nuevas se meten entre
ellas, como los niveles del café; cada una se hace al momento, con Libocoins y un logro, y se celebra con su obra.

| Paso | Qué | Libocoins | Logro (propuesto) |
| --- | --- | --- | --- |
| 1 | Tu cuarto, 9 × 9 | — | — |
| 2 | Primera obra, 10 × 10 (hecha) | 1200 | 1 miniatura acabada |
| 3 | **La terracita**, delante, tras una puerta de cristal | 1000 | 1 miniatura acabada |
| 4 | **La galería de las miniaturas**, a la derecha, tras un arco | 1500 | 2 miniaturas acabadas |
| 5 | Segunda obra, 11 × 11 (hecha; premio, El maestro y el alumno) | 2800 | 3 miniaturas acabadas |
| 6 | **El altillo**, media planta encima, con su escalera de madera | 3500 | 4 miniaturas acabadas |
| 7 | Tercera obra, 12 × 12 (hecha) | 6000 | 5 miniaturas acabadas |
| 8 | **La azotea**, la escalera sigue hasta arriba | 7000 | 6 miniaturas acabadas |

## 2. Cómo se guardan y se recorren las salas

Hoy el piso es una sola habitación: `layout.items` con `x`, `y` dentro de un cuadrado de lado `tam`, y `piso_valido` en el
servidor comprueba eso.

**Propuesta A, una casa a la vista (elegida por Francisco, 4-12-2026).** Cada mueble lleva su sala (`sala: 'terraza' | 'galeria' | 'altillo' |
'azotea'`; sin ella, el cuarto) y sus casillas cuentan desde la esquina de esa sala. Cada sala tiene su tamaño fijo y su tope de
muebles, y se dibuja pegada al cuarto, como en la maqueta: la galería tras el arco de la pared de la derecha, la terracita
delante, el altillo encima. Al hacer una obra y correrse la pared, la galería y la terracita se corren con ella y lo que tienen
no se mueve. Todo está en la misma escena 3D: desde el sillón se ve la galería por el arco; tocando el arco, la puerta de cristal
o la escalera vas andando allí (como «donde toques vayas»), y la cámara sube por la escalera. Decorar tiene una fila con las
salas que ya tienes. Quien te visita ve la casa entera. El servidor valida cada sala con su tamaño y solo deja muebles en las que
has reformado.

**Propuesta B, cada sala en su escena.** Cada sala es una escena aparte (como las salas del hotel) y se pasa de una a otra por
su puerta, con fundido. Es más ligera para el móvil, pero ya no se ve la casa entera y rompe lo que se pidió para las salas de
varias plantas («toda la sala se ve a la vez, sin transiciones»).

Riesgo de A: más muebles a la vez en la escena, sobre todo las miniaturas de la galería, que son las más pesadas. Se mide en
cada bloque; si hiciera falta, lo de las salas lejanas se dibuja más simple hasta acercarte.

## 3. El requisito de la terracita, el altillo y la azotea

Francisco no quiere libros terminados («la gente podría engañar y terminarlos solo para las reformas»). Elegido (4-12-2026):
**miniaturas acabadas**, como las obras: 1 la terracita, 4 el altillo y 6 la azotea (la galería, 2).

## 4. Por bloques, con evidencias

1. La base de las salas (guardado, servidor y Decorar con salas) y **la galería**.
2. **La terracita**.
3. **El altillo** y su escalera (la casa pasa a tener dos alturas).
4. **La azotea**.

Una migración por bloque (la aplica Francisco). Las cifras de Libocoins, las de la maqueta.

## 5. Todas las reformas para la cuenta de Francisco

Cuando estén hechas, un script fuera del repositorio (su correo nunca va a git) que él pega en el SQL Editor: las tres obras y
las cuatro reformas hechas en su cuenta, con la estatua de la segunda obra si no la tiene. Excepción puntual como la cuenta del
fundador; no se amplía a nadie más sin que lo pida.
