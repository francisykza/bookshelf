# El pase de socio de Libotown · propuesta para el futuro

Idea de Francisco (4-12-2026): «como ves un pase libopremium o algo así? Que te de libocoins cada día, desbloquee a olmo y más
cosas que te imagines? Eso sería para incentivar a la gente para que compre esa pequeña suscripción. Además podrían tener
rebajas en las colecciones premium». Y, tras la propuesta en el chat: «Proponla para el futuro tenerlo apuntado».

**Nada de esto está hecho ni decidido.** Es la propuesta para cuando se retome: antes de construir nada, Francisco elige el
nombre, el contenido, las cifras y el precio, y se resuelven el canal de pago y lo legal (§6 y §7). Las cifras son propuestas.

## 0. Lo que ya está preparado

- **Un solo punto dice quién es suscriptor**: `esSuscriptor()` en `src/domain/suscripcion.js` y `piso_es_suscriptor()` en el
  servidor (migración `20261229120000_almacen_colecciones.sql`). Hoy los dos dicen siempre «no». La suscripción se enchufa
  cambiando solo esos dos, nunca el catálogo ni los precios.
- **Olmo**, el búho librero, es el personaje de suscriptor (26-11-2026): con la suscripción atiende el café en lugar de Pilar y
  guía sus menús (`conOlmo()`); hoy solo lo ven en vista previa las cuentas de `cafe_probadores`.
- **La colección premium** (Medianoche, en el ala nueva del almacén): la ve todo el mundo, se compra con Libocoins a precios
  altos (2.200 en total) y con la suscripción cuesta el 40 % (880). Nunca se rebaja ni sale en sobres.
- **Decidido para la parte de pago** (3-12-2026): un pago **acelera**, nunca compra lo que no se puede ganar. Cuando se active,
  cambia la regla «los Libocoins solo se ganan leyendo».
- **El cambio de Libocoins por Plumas** (1.195): 2 por Pluma, de 10 en 10, hasta 30 a la semana.

## 1. Cómo debe sentirse

- **Un regalo, no un peaje**: quien no paga puede tener lo mismo con tiempo; quien paga llega antes y tiene cosas de aspecto.
- **Sin presión**: sin cuentas atrás, sin avisos insistentes, sin «oferta solo hoy», sin pantallas que bloqueen. Se ofrece en un
  sitio tranquilo (el Menú y la ficha de lo premium), con el mismo tono de la colección premium.
- **Sin azar con dinero**: nada que se pague con dinero da cosas al azar (ni sobres ni cajas). En España se está regulando lo
  que se parece a las cajas de botín.
- **Se deja cuando se quiera**, y lo ganado se queda.

## 2. Qué incluye (propuesta)

| | Qué | Cifra propuesta | Por qué |
|---|---|---|---|
| 1 | **Libocoins cada día**: Libo te los da en «Lo de hoy» al entrar, con su moneda y su tintineo | 20 al día; no se acumulan los días que no entras | Acelera las obras y las reformas sin saltárselas; da un motivo para volver cada día |
| 2 | **Olmo en el café**, en lugar de Pilar, con su guía en menús y botones | — | Ya está hecho; solo falta enchufarlo |
| 3 | **La colección premium al 40 %** | 880 en vez de 2.200 | Ya decidido el 26-11-2026 |
| 4 | **Más cambio de Libocoins por Plumas** | hasta 60 a la semana en vez de 30 | Las miniaturas, antes |
| 5 | **El regalo del mes**: una prenda o un mueble solo de aspecto, distinto cada mes | uno al mes | Se queda para siempre aunque dejes el pase |
| 6 | **El carné de socio** y un sello junto a tu nombre que ven tus vecinos y amigos | — | Orgullo de socio, sin ventaja de juego |
| 7 | **Ver antes lo nuevo**: las miniaturas y colecciones nuevas, unos días antes en vista previa («Ver en tu piso») | — | Sin poder montarlas antes que nadie |

Las 20 diarias hay que calibrarlas con lo que se gana leyendo en un día normal: que se note, sin que leer deje de ser la forma
principal de ganarlos.

## 3. Qué no incluye

- Nada de juego que no se pueda ganar sin pagar: ni miniaturas, ni muebles de juego, ni reformas solo para socios.
- Las obras y las reformas no piden el pase; el pase solo da Libocoins antes.
- Ni sobres ni Plumas a la venta con dinero; ni Libocoins de golpe en cantidades grandes.
- Ni ventajas en lo que se comparte con otros (Comunidad, regalos entre amigos).

## 4. Cómo se vería

- **En el Menú**, una entrada «Tu carné de socio». Sin pase: una ficha de papel, como las de Libotown, con Olmo, lo que incluye
  (la tabla de §2 en frases cortas) y el precio, con un único botón para hacerse socio. Con pase: tu carné con tu nombre, desde
  cuándo eres socio, el regalo de este mes y «Gestionar mi pase» (cambiar o darse de baja en la página del proveedor).
- **En «Lo de hoy»**, a los socios, Libo con los Libocoins del día; los demás no ven nada de esto ahí.
- **En la ficha de lo premium**, la línea que ya dice que con la suscripción cuesta menos, ahora con el enlace al carné.
- Con las piezas de `src/components/ui/` y los tokens del Design System. Antes de construir, maqueta en dibujo para su visto bueno.

## 5. El nombre (por elegir)

- **«Socio de Libotown»** con su **carné de socio** (recomendado): suena a club de lectura de barrio y encaja con el edificio.
- «Libo Premium», la idea de Francisco: clara, pero más de tienda.
- «El pase de Olmo»: lo ata al personaje de suscriptor.

## 6. Cómo se enchufaría (técnico)

- **Por dónde se cobra**: hoy Libotown es una web (PWA en Vercel), así que lo normal es un proveedor de pagos con su propia
  página de cobro: la app nunca ve ni guarda datos de tarjeta. **Si la app llega a la Play Store** (`docs/qa/play-store.md`,
  como TWA), Google exige cobrar las suscripciones digitales dentro de la app con Google Play Billing; hay que decidir el canal
  antes de construir y confirmar las reglas vigentes en la Play Console.
- **El servidor manda**: el proveedor avisa al servidor (un webhook a una función del servidor, con su clave secreta guardada
  solo allí, nunca en la app) y se apunta en una tabla de suscripciones con RLS. `piso_es_suscriptor()` la lee;
  `fijarSuscripcion()` en la app solo refleja lo que dice el servidor.
- **Los Libocoins del día**, una función del servidor que los da una vez por día y cuenta (solo hoy, como las misiones), a
  quien sea socio ese día.
- **Al dejarlo**: deja de llegar lo diario y vuelve Pilar; lo comprado, los regalos del mes y lo ganado se quedan.
- Migraciones nuevas, como siempre: re-ejecutables, probadas con PGlite y aplicadas por Francisco en el SQL Editor.

## 7. Lo legal (revisarlo con alguien que sepa antes de cobrar)

Claude no es abogado: esto es la lista de lo que hay que mirar, no una respuesta.

- IVA de los servicios digitales en la UE y las facturas.
- El derecho a desistir en 14 días y cómo se renuncia a él en el contenido digital.
- Darse de baja tan fácil como darse de alta; avisar antes de renovar el pase anual.
- Condiciones del servicio y política de privacidad (hoy no existen: `docs/qa/play-store.md` §0).
- Menores: quién puede pagar y con qué permiso.
- Lo que se pague y luego se regale o se ponga en la Lonja (ya estaba abierto con la colección premium: decidir antes).

## 8. El precio (por decidir)

Una suscripción pequeña, por ejemplo alrededor de 2,99 € al mes o 24,99 € al año. A decidir mirando lo que cobran apps
parecidas y lo que se queda el proveedor de pagos o la tienda.

## 9. Si se retoma: por bloques con evidencias

1. Maqueta en dibujo del carné y de la ficha, con las cifras, para su visto bueno.
2. El canal de pago y lo legal, decididos.
3. La tabla de suscripciones, el aviso del proveedor y `piso_es_suscriptor()` de verdad, en modo de pruebas del proveedor.
4. Lo que da el pase: Libocoins del día, Olmo, el 40 %, el cambio a 60 y el regalo del mes.
5. El carné en el Menú y «Lo de hoy».
