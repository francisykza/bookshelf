# Las obras de tu piso (1.197)

Encargo de Francisco (3-12-2026): «como las miniaturas ocupan más espacio quiero que pensemos en el sistema de ampliación de
habitaciones para que tenga algo de progresión y me pueda ayudar como incentivo para el futuro relacionado con la parte de pago que
acelere el progreso». Decidido («Si me parece todo bien»): la habitación crece por obras, cada una con su precio en Libocoins y un
logro; el pago futuro venderá Libocoins para llegar antes, sin esperas ni cuentas atrás. Segunda vuelta: «La obra debería ser más
cara y tener una interfaz más sofisticada sin perder nuestro diseño»; maqueta aprobada («Sí, adelante»,
`qa-report/ampliacion-propuesta/`).

## 1. Cómo se juega

- **Tres obras**, en orden:

  | Obra | Lado | Muebles | Libocoins | Miniaturas acabadas |
  | --- | --- | --- | --- | --- |
  | Primera | 10 × 10 | 46 | 1200 | 1 |
  | Segunda | 11 × 11 | 52 | 2800 | 3 |
  | Tercera | 12 × 12 | 60 | 6000 | 5 |

  Sin obras, el piso es el de siempre: 9 × 9 y 40 muebles.
- **Se entra** en Decorar → «Paredes y suelo»: «Tu piso» dice lo que mide y cuántos muebles caben, y «Ver las obras» abre la hoja.
- **La hoja** es un plano de obra: la ampliación en isométrico (lo nuevo rayado, dónde estaban las paredes y adónde se corren, y
  las cotas), los tres pasos (hechos, el siguiente en ámbar) y el presupuesto: más sitio, muebles, el logro con una casilla por
  miniatura, la hucha con tus Libocoins y el total. El botón dice lo que pasa: «Hacer la obra por 1200 Libocoins», o, apagado,
  «Antes: tres miniaturas acabadas» o «Te faltan 860 Libocoins».
- **La obra se hace al momento.** Las paredes del fondo y de la izquierda no se mueven; las de delante y de la derecha se corren.
  Lo que tienes se queda donde está. Después, «¡Obra hecha!» y «Decorar lo nuevo».
- **Con las tres hechas**, la hoja lo dice: 12 × 12 y caben 60 muebles.
- Las miniaturas acabadas cuentan todas (también las especiales).

## 2. Dónde está

- Cifras y medidas: `OBRAS`, `ladoDe`, `medidas` y `siguienteObra` en `src/features/edificio/room.js`. El piso guarda su lado en
  `tam` (solo 10, 11 o 12; sin obras no lo lleva). Todo lo que medía 9 × 9 (validar, colocar, el paseo de Libo y tu personaje, el
  dibujo isométrico, Decorar en 3D, la habitación en primera persona) mide con `medidas(room)`.
- Hoja: `src/features/pisoLab/ObrasPiso.jsx` y `obras.css` (tokens y `ModalShell`). Entrada: `onObras` de `mountPiso` (piso.js).
- Servidor: `supabase/migrations/20270112120000_obras.sql` — `piso_cuentas.obras` (0 a 3), `piso_valido` con `tam`,
  `pisos_validate` («Ese piso es más grande que tus obras.») y `piso_obra()`, que comprueba el logro y los Libocoins, cobra y
  agranda el piso guardado. Nadie se pone obras a mano.

## 3. Comprobación

- vitest `src/features/edificio/__tests__/obras.rls.test.js` (PGlite con todas las migraciones): las mismas cifras y la misma
  validación en la app y en el servidor, 46 muebles en un 10 × 10, la obra con su logro y sus Libocoins, guardar con lo nuevo y
  nunca más grande que tus obras, las tres y ninguna más, permisos.
- e2e `e2e-community/v1197-obras.spec.js` (390 y 360): la primera obra de principio a fin (y el limonero de la esquina sigue en
  su sitio, en Decorar y guardado; tras recargar, 10 × 10), lo que falta (miniaturas, Libocoins) y las tres hechas. Evidencias en
  `qa-report/v1197-obras/`.
- Sin probar en móviles reales.

## 4. Para publicar

- Aplicar antes `20270110120000_miniaturas_elegir.sql`, `20270111120000_miniaturas_especiales.sql` y esta (SQL Editor, con el
  SHA-256 comprobado; Francisco pulsa «Run»). Sin ella, la hoja se abre, pero al hacer la
  obra dice «Las obras aún no están abiertas. Prueba más adelante.» y no cambia nada.
