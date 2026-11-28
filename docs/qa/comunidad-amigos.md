# Regalos que se ven y Comunidad con Amigos dentro (plan)

Encargo de Francisco del 28-11-2026, tras publicar la 1.165.1:

> «no veo la opción de dejar regalos y que luego se vea el regalo como me enseñaste en la habitación de la otra persona envuelto
> y que le des y salga el objeto.
> También me gusta la opción de abrir amigos pero le quita funcionalidades a comunidad. Quiero que traslades lo de amigos a
> comunidad manteniendo el nombre de comunidad y que añadas un buscador de gente con reseñas más valoradas o nivel de cafeterías
> que te salgan y que donde está ahora de los amigos sea para notificaciones de regalos o mensajes»

## 1. Cómo está hoy (1.165.1)

- **Regalar**: solo a un **vecino de tu edificio** (lo exige el servidor en `piso_regalar`: «Solo se puede regalar a un vecino de
  tu edificio»). Desde la 1.151 cada cuenta estrena su propio edificio y solo se vive con amigos si uno da la llave, así que casi
  nadie tiene vecinos: **la caja de regalo solo sale al llamar a una puerta del portal**, y desde Comunidad («Visitar») no sale
  nunca. Por eso no la ve.
- **Recibir**: el mueble pasa **al momento** a tu inventario y el aviso es una línea en el buzón dibujado junto al portal. **No hay
  regalo envuelto en la habitación**: eso no existe todavía (no se le enseñó; se le enseñó la caja que se toca para regalar).
- **Comunidad** (panel de papel de píxel, 1.165): Lectores (buscar por alias, a quién sigues, lo que comparten), Salón y Clubes; tu
  perfil desde tu avatar.
- **Amigos** (app del ordenador, 1.153): Amigos (qué leen, «Leemos a la vez», recomendar, proponer lectura juntos, llave, cita en la
  sala), Buscar (por alias, por código de amigo, quién te sigue), Buzón (recomendaciones, propuestas y llaves) y «Lo que ven».
  Lo de buscar está repetido en las dos.
- **Reseñas**: tienen estrellas de quien las escribe, pero **nadie más las valora** (no hay «me gusta» ni «útil»).
- **Nivel del café**: hay ranking (`cafe_ranking`), pero solo de tu edificio y de a quien sigues.

## 2. Propuesta (por bloques, con capturas a 360 y 390 y vídeo entre uno y otro)

1. **Regalos que se ven** (migración):
   - Se puede regalar **a tus amigos** (os seguís los dos, comunidad activa, sin bloqueo), además de a los vecinos: la caja sale
     también al visitar desde Comunidad. Mismas reglas de siempre: uno al día, hasta «raro», de lo que tengas más de una copia.
   - **El regalo llega envuelto**: una caja con papel y lazo, en el suelo de la habitación de quien lo recibe, junto a la puerta.
     Al tocarla, se desenvuelve (papel que se rasga, lazo que salta, el mueble que sale con su nombre y de quién es) y queda en
     el inventario. Con movimiento reducido, directo al mueble. El mueble es tuyo desde que te lo regalan (se puede colocar
     ya); la caja es solo cómo te enteras. **Hecho en la 1.166.0** (SPEC §166). Lo cuenta el servidor (`abierto` en `piso_regalos`), así se ve igual en
     cualquier dispositivo.
2. **Comunidad con Amigos dentro**: la Comunidad gana la pestaña **Amigos** (cuatro baldosas que caben a 360 px: Amigos,
   Lectores, Salón, Clubes) con todo lo de la app Amigos: «Leemos a la vez», recomendar, proponer, la llave, la cita, el código de
   amigo y «Lo que ven» (este, desde tu avatar, junto a tu perfil). Un solo buscador (sin repetir el de Amigos). **Hecho en la
   1.167.0** (SPEC §167): la app del ordenador se quita y su tarjeta abre la Comunidad en Amigos hasta el bloque 4.
3. **Buscador de gente** en Lectores: además de buscar por alias o código, **sugerencias** en dos listas: **reseñas más
   valoradas** y **mejores cafés** (nivel y reputación), de toda la comunidad, con «Ver perfil», «Visitar» y «Seguir». Solo quien
   tiene la comunidad activada y sin bloqueo (migración nueva con una función que da solo lo necesario). **Hecho en la
   1.168.0** (SPEC §168): «me gusta» en cada reseña pública y «Descubre lectores» bajo el buscador; migración
   `20270104120000_lectores_destacados.sql`, sin aplicar.
4. **Donde estaba Amigos, los avisos**: la tarjeta del escritorio del ordenador y su app pasan a ser **Avisos** (nombre por
   decidir): regalos recibidos (y si están por abrir), post-its y dibujos que te han dejado, recomendaciones, propuestas de leer
   juntos y llaves. Cada aviso lleva a su sitio (el regalo, a tu habitación; el post-it, a tu tablón; lo de amigos, a Comunidad).
   El buzón del portal sigue. **Hecho en la 1.169.0** (SPEC §169): se llama «Avisos»; sin migración nueva.

## 3. Lo que decidió Francisco (28-11-2026, las cuatro recomendadas)

- Se regala **a amigos y a vecinos**.
- «Reseñas más valoradas» = **un «me gusta» nuevo en cada reseña pública** (uno por persona); la lista ordena por los recibidos
  en los últimos 30 días (migración nueva).
- Los avisos traen **regalos, post-its, dibujos, recomendaciones, propuestas de leer juntos y llaves**; sigue sin haber chat libre.
- Orden: **1) regalos, 2) Amigos dentro de Comunidad, 3) buscador de gente, 4) avisos**, cada bloque con evidencias antes del
  siguiente.
