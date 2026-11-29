# La librería en miniatura, por piezas, con las Plumas de las misiones

Encargo de Francisco (29-11-2026). Pasó la foto de un kit de miniatura de una tienda con plantas: «Podrías intentar recrearlo en
la app, para ver como se vería?», «es una miniatura lo que quiero que recrees». Tras la vista previa en la mesa baja (capturas
en el chat), a la pregunta «¿mueble especial o miniatura que se pueda montar por piezas?» respondió «Sí, por piezas».

Después, con la primera versión hecha (una pieza por día de lectura), cambió cómo se gana: «Y si lo ligamos a las misiones para
que se incentive el uso de todas las funciones de la app y que esos puntos usen esta moneda que te paso. Que haciendo todas
misiones puedas tener una pieza cada 3 dias» (con la imagen de una moneda de plata con Olmo). Eligió las cuatro recomendadas:
una de las tres misiones es siempre leer; misiones nuevas por toda la app; el premio de las tres se queda y además suman
monedas; la moneda se llama **Plumas**.

Del kit se toma solo el género: tiendecita con plantas, columnas blancas, puerta y escaparate con arco de abanico, hiedra,
macetas, una silla y una pizarra. Nunca su nombre, sus placas (horario, «WELCOME», «plant»), su buzón, su gato ni su decorado.

## 1. Cómo se juega

- Un adorno de «encima» (va sobre una mesa, una cómoda o una balda con superficie), de 1 × 1, en tres colores de madera
  pintada: verde, azul y granate.
- **Las misiones del día, por toda la app**: tres al día, iguales para todo el mundo. La primera es siempre **«Apunta una
  lectura»**; las otras dos rotan entre siete: atender a un cliente en tu café, jugar una mano en el casino, sellar el albarán
  del almacén, guardar un cambio en tu tablón, visitar el piso de otro lector, cambiar algo de tu piso y cambiarte de ropa.
  Cada una dice dónde se hace.
- **Cada misión da 10 Plumas** (la moneda de Olmo, `public/assets/libo/plumas-*.webp`, recortada de su imagen). **Una pieza
  cuesta 90** y llega sola al juntarlas: con las tres del día, una pieza cada 3 días y la librería entera en 18.
- **El premio de las tres del día no cambia**: la prenda siguiente del armario o, con todo el armario, 5 Libocoins.
- Las Plumas nunca se compran, no se cambian por Libocoins ni pasan entre cuentas. Acabada la librería, se guardan para las
  miniaturas que vengan.
- **La primera pieza trae la caja del kit**: la miniatura aparece en tu balda con el zócalo montado y se puede colocar ya.
  Cada pieza nueva la monta un paso más, también si ya está colocada. Quien te visita la ve tal como va.
- Las fases (lo que se ve con cada pieza):
  1. el zócalo de madera y la acera de adoquines, con la caja del kit al lado;
  2. las paredes de estuco, el tejado de tejas, la cornisa y la chimenea;
  3. el frente pintado, las tres columnas y la puerta y el escaparate con sus arcos de abanico (ya se encienden de tarde);
  4. las baldas de libros del escaparate, la maceta, la enredadera y el farolillo de la pared;
  5. la hiedra, la jardinera con flores, la maceta de la puerta y el estante de macetitas;
  6. la silla con su librito y la pizarra con la taza y el libro de tiza: acabada (ya sin la caja del kit).
- Es **especial**: no se compra, no sale en sobres, no se regala ni se recicla. No toca las reglas de recompensas, piezas,
  cajas y pity de las figuras.
- Al llegar una pieza, Libo lo cuenta en su bocadillo («¡90 Plumas! Pieza 3 de 6 de tu librería en miniatura») y la balda la
  enseña con «3 de 6». La hoja «Hoy» del piso del edificio y «Lo de hoy» de Libo dicen cuántas Plumas llevas («40 de 90»).

## 2. Por dentro

- **Una fila del catálogo por fase** (`libreria-miniatura-uno` a `-cinco`, y `libreria-miniatura`, la acabada), todas «especial»
  en `catalog.js` y en `piso_catalogo`. Así cada piso guarda la fase en el id del mueble (con nombre y no con cifra: el catálogo
  solo admite letras y guiones) y las visitas, la validación del piso y las copias funcionan sin cambiar nada de lo que ya hay.
- **Migración** `supabase/migrations/20270105120000_miniatura_libreria.sql` (aditiva y re-ejecutable; la aplica Francisco):
  - las seis filas del catálogo;
  - `piso_cuentas.plumas` y `piso_cuentas.miniatura` (0 de partida; la tabla no la lee ni la escribe nadie directamente);
  - `piso_miniatura_avanzar(me)`: gasta 90 Plumas en una pieza (cerrada a los clientes): cambia la copia de tu inventario por la
    de la fase siguiente y, si está colocada (o guardada en `ocultos`), también en tu piso;
  - `piso_diarias_del_dia`, `piso_mi_armario` y `piso_mision_diaria` redefinidas con las mismas firmas: las misiones nuevas
    (`leer` y dos de siete), las Plumas y las piezas en el armario y, al contar una misión nueva, +10 Plumas y la pieza si
    llegas a 90. Devuelve también `pieza` (la fase nueva o null) e `inventario` (con pieza).
- **En la app**: cada sitio avisa con `cumplirMision(id)` (`misionesDia.js`) cuando haces lo suyo (servir o entregar en el café,
  repartir en el casino, sellar el albarán, guardar el tablón, visitar un piso ajeno, guardar tu piso, cambiarte de ropa). La de
  leer la mira `MisionesSync.jsx` (una lectura de hoy apuntada por ti; las de muestra no cuentan). `MisionesSync` cuenta en el
  servidor las de hoy, una vez por sesión, y reparte lo que vuelve: el edificio marca la misión y avisa (+10 Plumas) y tu piso,
  si llega pieza, pasa a la fase nueva al momento y Libo lo dice (si llega sin tu piso a la vista, lo cuenta al volver).
  Antes de guardar el piso, cualquier fase vieja que quede en él se pone al día (por si otra pestaña la tenía).
- Sin la migración aplicada no pasa nada: el servidor de antes no conoce las misiones nuevas y la app deja de preguntar en esa
  sesión.

## 3. Entrega

Un solo bloque, la **1.171.0**, con vídeo del recorrido (la misión de leer trae la primera pieza, se coloca, otra misión trae la
segunda montada donde estaba, la misma misión no cuenta dos veces, las Plumas en «Lo de hoy» y la sexta), capturas de las seis
fases a 390 px y de la hoja «Hoy» con las Plumas, las pruebas de la migración con PGlite y las e2e acotadas. Nada va a `main`
sin que Francisco apruebe la entrega.
