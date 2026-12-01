# La app, más intuitiva de punta a punta

Encargo de Francisco del 30-11-2026 («para más tarde», empezado el mismo día): «Necesito que la experiencia de la aplicación sea
más intuitiva desde añadir amigos a utilizar las distintas herramientas que ofrece la app». Primero un repaso de los recorridos y
una propuesta por orden; nada se cambia sin su visto bueno y sin maqueta.

## 1. Cómo se ha mirado

Recorrido de la 1.182.0 a 390 × 844 (Chromium, Supabase simulado, cuenta de prueba), tocando solo lo que se ve, como alguien
nuevo: tu piso, el Menú, el ordenador y sus Aplicaciones, Comunidad (buscar y seguir), el edificio, el telefonillo, el Gran
Hotel, Mi biblioteca y Libo. Capturas en `qa-report/recorrido-intuitivo/` (la lámina `recorrido-390.png` resume seis) y, en
`controles.txt`, los controles a la vista en cada paso. No es un móvil real. Dos cosas de las capturas son del simulador y no de
la app: «Amigos llega pronto» (el simulador no tiene su migración) y las portadas en blanco (sin red).

## 2. Lo que confunde

1. **Tu piso arranca mirando a una pared vacía.** Al entrar se ve la pared y la mesa con el libro; la estantería, el ordenador, el
   tablón y la puerta quedan fuera de la vista y nada dice que se puede girar ni qué se toca. Con una cuenta recién creada, en la
   prueba no salió la bienvenida de Libo (hay que comprobar por qué antes de tocarla). Quien no tiene datos guardados empieza con
   14 libros de ejemplo (`sampleBooks`: Circe, Alas de sangre…) sin que se diga que son de ejemplo.
2. **Lo mismo, con varios nombres y en varios sitios.** «Al edificio» (arriba) y «Edificio» (Menú); «Mi biblioteca» (Menú),
   «Biblioteca» (ordenador) y «Balda» (barra); «Registrar lectura» en la barra, en el Menú y en el ordenador; «Decorar» en la barra
   y en el Menú; «Calendario» y «Mi diario» en el Menú y en el ordenador; «Misiones» (Aplicaciones) y «Los encargos de don
   Celestino» (Menú); añadir un libro es «+» en la biblioteca (que abre «Ficha de biblioteca») y «Añadir un libro» en Aplicaciones.
3. **Añadir un amigo está a cuatro pasos y con tres palabras.** Menú → Ordenador → Comunidad → Lectores → buscar → «Seguir». Nada
   dice que «amigo» es que os sigáis los dos, ni avisa a la otra persona de que la sigues para que te siga. Tu código de amigo
   vive en la pestaña Amigos; la llave del edificio, en el telefonillo («Dar una llave», «Tengo una llave»). Seguir, amigo y
   vecino son tres cosas distintas que la app no explica juntas.
4. **Las herramientas, escondidas.** El ordenador enseña seis apps y doce más tras «Aplicaciones», abajo a la izquierda (Notas,
   Temporizador, Reto anual, Misiones, Citas, Añadir un libro, Importar biblioteca, Pedir recomendación, Mapa de sagas, Avisos,
   Almacén). El Almacén es un sitio del hotel, no una herramienta.
5. **El edificio: lo importante, pequeño.** El telefonillo (35 × 47 px) y el buzón (40 × 50 px) son lo más pequeño de la
   fachada aunque abren cosas clave; el café dice «Se traspasa» sin más. Para volver: «Al edificio» en tu piso y «Al puerto» en el
   hotel.
6. **Libo ayuda poco a encontrar cosas.** «¿Qué hago ahora?» sugiere una sola acción (apuntar la lectura); no hay un «¿Cómo
   hago…?» que te lleve a añadir un amigo, un libro o decorar.

## 3. Propuesta, por orden

Cada bloque, su versión, con maqueta antes y evidencias después. Sin tocar reglas de servidor salvo que se diga.

1. **Amigos, en un sitio y con un verbo.** «Amigos» en el Menú de tu rincón (en el hueco de «Edificio», que ya está arriba), que
   abre Comunidad en Amigos. Arriba, «Añadir un amigo»: buscar por alias o código, o compartir tu código o enlace. El botón dice
   «Añadir» (no «Seguir»); después, «Esperando a que te añada» y, cuando os seguís los dos, «Amigos». A quien te añade le llega un
   aviso («Ana te ha añadido. ¿La añades?») en Avisos y con Libo. En la ficha de cada amigo, «Invitar a tu edificio» (la llave,
   sin códigos que copiar); el telefonillo conserva «Tengo una llave». Por dentro sigue siendo seguirse los dos.
2. **La primera vez en tu piso.** La vista arranca hacia el rincón donde se ven la estantería y el ordenador, con un «Arrastra
   para mirar alrededor» la primera vez; la bienvenida de Libo señala también la estantería, el ordenador, el tablón y la puerta.
   Los libros de ejemplo, avisados: «Son de ejemplo» con «Empezar con los míos» (añadir o importar).
3. **Un nombre y un sitio para cada cosa.** El Menú, solo sitios y ajustes (Ordenador, Mi biblioteca, Amigos, Decorar, Ajustes,
   Sonido, Ver de noche, don Celestino), sin repetir la barra. El ordenador, todas sus herramientas en una pantalla agrupadas
   (Mi lectura, Mi progreso, Mis libros, Avisos), sin la segunda capa de «Aplicaciones»; el Almacén, solo en el hotel; «Misiones»
   abre los encargos de don Celestino. Un solo nombre: «Mi biblioteca»; «Añadir un libro» en vez de «Ficha de biblioteca».
4. **Libo, «¿Cómo hago…?».** Junto a «¿Qué hago ahora?», una lista corta (añadir un amigo, añadir un libro, invitar a tu
   edificio, decorar, temporizador…); al elegir, Libo te lleva y señala el botón, como en su guía.
5. **El edificio, legible.** El telefonillo y el buzón más grandes, con su nombre; el café que se traspasa dice qué es; «Al
   edificio» y «Al puerto» con el mismo criterio.

## 4. Decisiones que necesita

- El orden (recomendado: 1, 2, 3, 4, 5).
- En el bloque 1: si «Seguir» desaparece de la app (todo pasa a «Añadir») o se queda para lectores que no son amigos (seguir sus
  reseñas). Recomendado: «Añadir» para amigos y «Seguir» solo en las reseñas de desconocidos.

**Respuesta de Francisco** (30-11-2026): «Sí, amigos primero». Se empieza por el bloque 1, con maqueta.

## 5. Bloque 1, amigos: la maqueta

Sobre la app real a 360 y 390, en `qa-report/amigos-propuesta/` (láminas `amigos-390x844.png` y `amigos-360x800.png`;
`antes-despues-390.png` compara con lo de hoy, guardado en `antes/`). Lo que cambia:

1. **«Amigos» en el Menú de tu rincón**, en el hueco de «Edificio» (que ya está arriba como «Al edificio»), con el icono de la
   comunidad y el número de quien quiere ser tu amigo. Abre Comunidad en la pestaña Amigos. Desde el ordenador, Comunidad
   también abre en Amigos (hoy abre en Lectores).
2. **Arriba de Amigos, «Añadir un amigo»**: una frase que explica qué es ser amigos («Cuando os añadís los dos, sois amigos:
   veis qué leéis, os regaláis cosas y podéis vivir en el mismo edificio»), el buscador «Su alias o su código», tu código y
   «Compartir mi enlace». Debajo, **«Quiere ser tu amigo»** (quien te sigue y tú no) con «Añadir» y «Ahora no»; luego, lo que te
   ha llegado.
3. **El botón dice «Añadir»**. Tras pulsarlo, «Esperando a que te añada. Le ha llegado un aviso.» con el sello «Añadida/o».
   Cuando os seguís los dos, pasa a «Tus amigos».
4. **La ficha de cada amigo, con dos botones**: «Visitar su piso» e «Invitar a tu edificio» (la llave, sin códigos). Lo demás
   (recomendar un libro, leer el mismo, leer juntos en la sala) va en «Más cosas juntos», que se despliega.
5. **El aviso**: «Dani quiere ser tu amigo.» en Avisos del ordenador (y con Libo), que lleva a Amigos.
6. **El enlace**: «Compartir mi enlace» comparte `libotown.es/#amigo=CÓDIGO`; al abrirlo, una hoja «Ana te invita a ser
   amigos» con «Añadir a Ana» y «Ahora no» (sin cuenta, primero se crea).
7. **Sin amigos todavía**: la tarjeta de añadir y «Aún no tienes amigos aquí. Pásale tu enlace a quien quieras: con un toque,
   os añadís.»

Por dentro sigue siendo seguirse los dos: sin servidor ni migración. «Quiere ser tu amigo» sale de `solicitudes` de
`loadAmigos`; el aviso, del mismo dato en el cliente; el enlace funciona como `#llave=`; «Invitar a tu edificio» es
`darLlaveAmigo`. El telefonillo conserva «Tengo una llave». Pendiente de decidir: si «Seguir» se queda en Lectores para
las reseñas de desconocidos (recomendado) o todo pasa a «Añadir».
