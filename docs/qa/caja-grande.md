# Varios paquetes, una caja más grande (aprobada, 1.220.0)

Francisco, 7-12-2026: «hacer que cuando tengas varios paquetes la caja que te espera sea más grande y puedas abrirlos mas rapido»; y, tras
publicar la 1.219.0, «La caja grande». **Aprobada entera** («Sí, constrúyela», 7-12-2026).

## 1. Cómo es hoy (1.219.0)

- `paquetes` en `PisoLabPanel.jsx` junta las piezas de miniatura (`cajas`) y `enPuerta` (premios, paredes de la hucha, regalos de las
  obras, regalos de vecinos y pedidos). Se ve una caja y se abren de una en una.
- Cada una pide los cuatro gestos (cinta, solapas, viruta y sacar) y después su hoja. Con cuatro regalos son dieciséis gestos.
- `AbrirCaja` (pieza) y `AbrirPaquete` (lo demás) están en `CajaMiniatura.jsx`; el 3D, en `caja3d.js` (medidas fijas en `CAJA`).

## 2. Propuesta

1. **Con un paquete, nada cambia.** Con dos o más, junto a la puerta espera **una sola caja grande de reparto**, de cartón. Crece en tres
   tamaños: 2 paquetes, 3 o 4, y 5 o más (con ese tope no tapa la puerta ni se mete en un mueble: pasa por `sitioDeLaCaja`).
2. **Se abre una vez**: la cinta con el cúter y las dos solapas. Sin viruta.
3. **Dentro se ven todos los paquetes a la vez, cada uno con lo suyo**: la pieza de Olmo en papel de seda con lacre, el regalo en papel verde
   con lazo dorado, la pared en su rollo y el pedido en su cajita de cartón.
4. **Un toque por paquete**: se toca el que quieras, sube, se abre solo (un segundo) y sale lo de dentro con su hoja de siempre (colocarlo,
   cambiar tu estantería, ponerla en la vitrina…). «Siguiente» saca otro sin volver a empezar.
5. **«Guardarlo todo»**: saca lo que queda de golpe, va a tu balda de Decorar y una hoja dice qué era cada cosa. Las piezas de miniatura
   se montan donde ya tienes esa miniatura. Las paredes quedan en tus paredes.
6. **Lo único conserva su fiesta**: la miniatura única (premio de obra o la visita 28) no va dentro; espera aparte y se abre con todos
   sus gestos.
7. Si lo dejas a medias, lo no abierto se queda dentro y la caja encoge. Libo da **un solo aviso** con la lista, no uno por paquete.
8. Con movimiento reducido, cada paso es directo. Atrás cierra (`useAtras`). Sin servidor ni migración: se abren con las mismas llamadas.

## 3. Por dónde empezar al construirlo (1.220.0)

- `caja3d.js`: las medidas por parámetro y un modo `varios` (etapas cinta → solapas → `dentro`), con un modelo por clase de paquete.
- `CajaMiniatura.jsx`: un `AbrirVarios` que reutiliza las hojas de `AbrirCaja` y `AbrirPaquete` (hay que separarlas de los gestos).
- `PisoLabPanel.jsx`: lo único, fuera del montón; el aviso de Libo agrupado (hoy `avisando` los da de uno en uno).
- Pruebas: `v1193`, `v1218`, `v1219`, `v1201` y `v1209` cuentan con abrir de uno en uno y habrá que ponerlas al día.

## 4. Decidido

- Así, con «Guardarlo todo».

## 5. La maqueta (7-12-2026)

- `qa-report/caja-grande-propuesta/lamina.png`: los tamaños (la de hoy, 2, 4 y 6 paquetes), la caja abierta con los paquetes asomando y uno
  que sube. Es el cuarto de verdad con modelos de prueba; **nada de esto está en la app**.
- Los modelos están en `e2e-community/_probe-caja-grande.spec.js` (`MODELOS`; solo en este disco, no va en commits): cajas, paquete de seda con
  lacre, regalo verde, rollo de pared y cajita. Sirven de base para `caja3d.js`. Medidas en celdas (ancho × fondo × alto): hoy 0,62 × 0,46 ×
  0,34; con 2, 0,82 × 0,6 × 0,48; con 3 o 4, 1,16 × 0,8 × 0,66; con 5 o más, 1,4 × 0,9 × 0,86.
- **Los paquetes tienen que asomar por encima del borde**: hundidos no se ven desde la altura de la cámara. La etiqueta del frente lleva
  un paquetito dibujado por cada uno que hay dentro.
- Al construirlo: la cabecera de la maqueta lleva la moneda de Olmo de relleno; la caja no es solo suya, así que cambiarla.
