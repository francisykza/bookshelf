# Eliges qué miniatura montas, la casa de baños en su pabellón y el cambio de Libocoins por Plumas (1.195)

Encargo de Francisco (3-12-2026, encargo 2): «una miniatura mucho más grande que las demás, inspirada en "El viaje de Chihiro"».
Como siempre, solo el género y el ambiente: ni personajes, ni nombres, ni logotipos, ni decorados reconocibles. En dibujo, antes
de partirla, fue pidiendo:

- «que el dragón estuviese cayendo desde el cielo y se viese muy grande, sumado a lo que has hecho»;
- «Me gustaría que fuese más alta y espectacular, tanto que tuviese su propio expositor con luces y que sea parte de una
  colección especial que cueste más tickets»;
- «Con plumas pero que esta traiga su pabellón incluido y que por lo mismo cueste más de conseguir, además añade el selector de
  miniatura para elegir cual quieres conseguir»;
- tras aprobar la maqueta del selector («Si», `qa-report/selector-miniaturas-propuesta/`): «añade una manera para que de manera
  limitada puedas cambiar libocoins por plumas para incentivar en el futuro las opciones de pago que den libocoins» (cifras
  elegidas: «2 por 1, 30 a la semana») y «añade una opción de preview de como quedaría la miniatura en tu hogar».

## 1. Cómo se juega

- **Eliges cuál montas.** Las seis miniaturas: la librería, la casa victoriana, el barco en botella, la torre del dragón, el bar
  del sótano y, de la **colección especial**, la casa de baños de los farolillos. Las Plumas van a la que eliges; las piezas que ya
  tienes de las demás no se pierden y puedes cambiar cuando quieras.
- **Sin elegir**, como siempre: la primera sin acabar en el orden de la cola (y la casa de baños, la última). Acabada la elegida,
  las Plumas siguen a la primera sin acabar.
- **Cada pieza, 90 Plumas**; las de la casa de baños, **150**. Con Plumas de sobra (las guardadas con todo acabado, o al elegir una
  más barata) llegan todas las piezas que den de una vez, como mucho una miniatura entera.
- **La casa de baños llega en su pabellón con luces**: cada fase es el pabellón con la casa en esa fase, un mueble de suelo de
  2 × 2. No va en vitrinas ni expositores. Su primera pieza no trae vitrina; la vitrina de cristal sigue llegando con la primera
  pieza de las de vitrina.
- **Libocoins por Plumas**: 2 Libocoins por Pluma, de 10 en 10 (+10, +20 o +30), hasta 30 Plumas por semana (de lunes a domingo,
  la del servidor). Nunca al revés ni entre cuentas. Si llegan a una pieza, llega ya.
- **Ver en tu piso**: la miniatura acabada, en tu piso, sin guardar nada. Donde ya la tengas puesta, la tuya se ve acabada; si
  no, en el primer hueco que le valga (encima de una mesa; la casa de baños, en el suelo, girada para que se vea por su lado
  abierto). La cámara se acerca y lo que tape se aparta un momento. «Volver a elegir» lo deja todo como estaba.

## 2. Las piezas de la casa de baños

`miniaturaBanos.js` (la casa) y `pabellonBanos.js` (su pabellón; el color es el de la laca: roja, negra o madera). La casa, siempre
con sus tejas verdes; el dragón es de diseño propio, de escamas añil y crin ámbar, nunca el blanco de la película.

1. El pabellón, el agua, el risco con su cascada, la escalera y el puente.
2. El jardín (el arce, el pino y las hortensias) y la planta baja, con la entrada, la cortina, el porche y la galería.
3. Las dos plantas de en medio.
4. La planta de arriba, el tejado grande y el torreón.
5. Las calderas, la chimenea con su vapor, la nube y el cuerpo del dragón en espiral.
6. La cabeza del dragón con su crin y la perla, los farolillos por todas partes, la barca y las luces que flotan: acabada.

## 3. Servidor

Migración `supabase/migrations/20270110120000_miniaturas_elegir.sql` (re-ejecutable, **la aplica Francisco**):

- Seis filas de `piso_catalogo` (`casa-banos-miniatura-uno` … `casa-banos-miniatura`): de suelo, 2 × 2, 3 tonos, especiales.
- `piso_cuentas`: `series` (las piezas de cada miniatura, `{"libreria": 6, "bar": 2…}`), `elegida`, `cambio_semana` y
  `cambio_plumas`. Las piezas de antes se sacan del contador `miniatura` (0 a 30, en el orden de la cola): nadie pierde nada. El
  contador sigue con el total (ahora de 0 a 36), para la app de antes.
- `piso_miniatura_montando`, `piso_miniatura_precio` y `piso_miniatura_fase_id` (las mismas reglas que `miniatura.js`);
  `piso_miniatura_una` (una pieza) y `piso_miniatura_avanzar` (la de siempre, ahora todas las que den), cerradas a los clientes.
- `piso_mi_armario` añade `series`, `montando`, `precio` y `cambiadas`; `piso_miniatura_elegir(serie, dia)` y
  `piso_plumas_cambiar(cuantas, dia)` devuelven el armario (con `pieza` e `inventario`, que trae tu saldo).
- `piso_visita` añade `series`, para que tus vitrinas enseñen las de quien te recibe.
- Sin la migración, la app no se rompe: sin `series`, la hoja de los encargos sigue como antes (sin «Cambiar») y la cola es la
  de siempre.

## 4. En la app

- **Los encargos de don Celestino**: encima de tus Plumas, la que montas (su dibujo, su nombre, sus seis piezas) con «Cambiar»;
  las Plumas, «60 de 150 Plumas · para su próxima pieza», con una plumilla por cada 10.
- **«¿Qué miniatura montas?»** (`SelectorMiniaturas.jsx`): Celestino («Elige cuál. Las piezas que ya tienes no se pierden y puedes
  cambiar cuando quieras.»), las seis con su dibujo, «2 de 6 piezas · 90 Plumas por pieza», sus seis rayitas, «Ver en tu piso» y
  «Montar» (o los sellos «Acabada» y «La que montas»); la casa de baños, en su tarjeta dorada con la cinta «Colección especial».
  Abajo, tus Plumas y «Conseguir más»: el cambio, con +10, +20 y +30 (los que no alcanzan, apagados), «Tienes … Libocoins» y el
  botón que dice lo que pasa: «Cambiar 40 Libocoins por 20 Plumas».
- **La caja**: las piezas de la casa de baños llegan en su caja de cartón como las demás; la primera, a la balda de Decorar («Viene
  en su pabellón con luces: lo tienes en tu balda de Decorar para ponerlo en el suelo.»); las demás, a su sitio.
- **Libo**: «Tus 150 Plumas ya son una miniatura nueva: una casa de baños. Y viene en su pabellón con luces.» y, en «Lo de hoy», las
  Plumas de la que montas con su precio.

## 5. Comprobación

- PGlite: `src/features/edificio/__tests__/miniaturas-elegir.rls.test.js` (nueva) y las de antes de las miniaturas, con las piezas
  por miniatura.
- e2e: `e2e-community/v1195-miniaturas-elegir.spec.js` a 390 × 844 y 360 × 800 (Supabase simulado, datos sintéticos), con vídeo.
  Evidencias en `qa-report/v1195-miniaturas-elegir/`. Emulación: no equivale a un móvil real.
