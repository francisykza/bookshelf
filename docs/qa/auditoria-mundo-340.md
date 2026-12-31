# Auditoría del mundo 3D de Libotown · 1.340.0

31-12-2026 · Diagnóstico sobre la 1.339.0 publicada (3aa8fb1). Las propuestas siguientes están pendientes de aprobación.

## Qué cambiaría primero

1. **Que el saldo deje libre el cartel del hotel.** Entra desde «Al Gran Hotel» y espera la llegada. A 360 px la moneda y Libo se superponen al extremo derecho del nombre. A 390 px pisan el adorno. En horizontal hay separación. El pie centrado de hotel/hotel.css (.gh-plaque) comparte la franja del saldo. Reservar un espacio común o subir el saldo cuando falte ancho. Validar a 320, 360 y 390 px, con saldo largo, área segura y planta seleccionada. No reducir la letra ni la zona táctil.
2. **Pausar la fachada al desplegar el Directorio.** HotelFacade en hotel/GranHotel.jsx añade el panel sobre la escena. El bucle de hotel/hotel3d.js devuelve true aunque se esté consultando la lista. En tres segundos contamos 2366 y 2314 llamadas de dibujo bajo el panel. Conservar una vista fija de fondo, parar también los temporizadores ambientales y reanudar al cerrar o elegir planta. Objetivo de cero dibujos en tres segundos tras estabilizar el panel, salvo cambios de tamaño o estado. Verificar Escape, foco, reentrada y hora actual al volver.
3. **Actualizar el balcón al cambiar de día sin desmontar la calle.** En EdificioPanel.jsx, Facade depende de hoy y balcon. Al adelantar la fecha local a las 00:05 del día siguiente y emitir visibilitychange, el lienzo original dejó de estar conectado en ambos tamaños. El efecto destruye y monta la vista. No se demostró pérdida de datos ni un salto visible. Separar la actualización de la fecha y las metas del montaje. Verificar identidad del lienzo, ángulo de cámara y destino de la entrada, también al reanudar el 1 de enero.
4. **Reducir el trabajo de las animaciones de calle.** En calle3d.js y puerto333.js, la fachada y el mar se repintan cada 220 ms y también durante la apertura de la ventana. ambiente3d.js y cielo336.js actualizan por separado cielo, reflejos y personaje. Agrupar cambios por fotograma y actualizar solo las texturas que hayan cambiado. Medir por separado la llegada, la calle ya estable y el acercamiento. Mantener el movimiento del agua, lluvia, rutinas y vuelo del barquito. La medición actual incluye el encendido inicial, así que no representa el coste sostenido ni permite atribuir todas las cargas a una capa.

## Mediciones locales

Edge en Windows, Radeon RX 7800 XT, Vite en desarrollo, DPR 2, pantalla táctil emulada, cinco libros y Supabase simulado. Una ejecución por tamaño. La entrada cuenta desde navegación hasta piso-lab:primer-dibujo. Interceptar las rutas afecta a la caché. Los giros de 3,5 s usan lookTo y miden la cadencia de requestAnimationFrame y el tiempo de la llamada JavaScript, sin medir el tiempo completo de GPU.

| Piso | 360 × 800 | 390 × 844 |
| --- | ---: | ---: |
| Primer dibujo / recarga en ms | 2442 / 1849 | 2463 / 1558 |
| Geometrías / texturas al entrar y al recargar | 42 / 33 | 44 / 35 |
| Llamadas / triángulos iniciales | 55 / 37088 | 58 / 37122 |
| FPS de giro / con lluvia | 59,1 / 60 | 59,1 / 60 |
| Intervalo p95 / JS p95 en ms | 16,8 / 5,5 | 16,8 / 6,1 |
| Dibujos en 3 s en reposo / lluvia / movimiento reducido | 19 / 22 / 0 | 21 / 21 / 0 |

La [medición anterior](auditoria-mundo-326.md) sobre 1.325.0 registró 1930 y 1945 ms al entrar y 2,4 y 2,7 ms de JS p95. El giro mantiene la cadencia pero conviene repetir la entrada y el giro en compilación de producción con varias muestras. El build local genera un paquete principal de 882 157 bytes y uno de Three de 512 964 bytes sin comprimir. Esos tamaños no indican los bytes transferidos al abrir el piso.

| Exterior en 3 s · grupos de dibujo / llamadas de textura | 360 | 390 |
| --- | ---: | ---: |
| Calle al entrar | 39 / 87 | 37 / 81 |
| Calle de noche con lluvia | 29 / 58 | 26 / 56 |
| Hotel tras el viaje | 61 / 75 | 60 / 72 |
| Hotel con Directorio | 91 / 65 | 89 / 63 |
| Directorio con movimiento reducido | 0 / 0 | 0 / 0 |

Muestras tras 1,7 s de espera. Se agruparon drawElements y drawArrays por ciclo de animación y se contaron texImage2D y texSubImage2D. La llegada del hotel puede seguir en transición. La tabla demuestra actividad bajo la lista, sin demostrar que abrirla aumente el coste. La calle dejó de dibujarse durante la estancia en el hotel. No hubo errores de página ni desbordamiento horizontal en las muestras exteriores.

## Cobertura y límites

- Las cuatro sondas locales pasaron. Scripts, medidas JSON y capturas en qa-report/v1340-auditoria/ de la carpeta compartida, fuera de Git. Comparar hotel-360.png, hotel-390.png, directorio-360.png y horizontal-360.png.
- Las etiquetas .gh-zone pequeñas sirven al teclado. El toque usa polígonos proyectados en hotelView3d.js. No se puede deducir un fallo táctil por la altura de esas etiquetas. Falta validar la precisión de selección y el foco con lector de pantalla en teléfono.
- El flujo de vuelta a casa ya pasó 12 casos antes de publicar, incluido el salto de animación. vuelta339.js registra la primera vuelta al iniciar la secuencia. Si se interrumpe puede consumirse la celebración del día. Conviene mantener el salto voluntario y distinguirlo de una interrupción del sistema.
- En las salas interiores se revisó el bucle de hotel/sala3d.js, que frena al ocultar la página y usa temporizador para las animaciones. Queda medir vestíbulo, café, decoración, visitas y sesiones largas con varias idas y vueltas. No se midieron batería, temperatura, memoria sostenida, Safari/iOS, GPU móvil ni red real. No se usaron datos de lectores ni se aplicaron migraciones.
- Pasaron los 12 casos de e2e-community/v1326.spec.js y v1336.spec.js en los dos tamaños. Se comprobó el acceso a la biblioteca tras perder WebGL, gestos, orientación, teclado, pausa del menú, doce combinaciones de luz y clima en edificio, viaje y hotel, alternativa plana y persistencia de ajustes. Los errores de creación de contexto corresponden al bloqueo intencionado de WebGL en la prueba plana.

## Comparativa local tras implementar §340

31-12-2026 · Mismo equipo y protocolo. Se conserva la prueba anterior en qa-report/v1340-auditoria/ y la nueva en qa-report/v1340-app/. Los valores son llamadas WebGL en tres segundos. Una muestra por tamaño y versión, sin extrapolar a consumo de batería.

| Escena y operación | 360 px antes → después | 390 px antes → después |
| --- | ---: | ---: |
| Calle · dibujo | 390 → 260 | 370 → 260 |
| Calle · textura | 87 → 69 | 81 → 69 |
| Calle con lluvia de noche · dibujo | 290 → 120 | 260 → 110 |
| Calle con lluvia de noche · textura | 58 → 48 | 56 → 44 |
| Hotel con Directorio · dibujo | 2366 → 0 | 2314 → 0 |
| Hotel con Directorio · textura | 65 → 0 | 63 → 0 |

El Directorio conserva una imagen fija. Al abrirlo durante el viaje o cambiar el tamaño se permite dibujar el fondo. Al cerrar regresa la animación. Escape devuelve el foco y el vestíbulo se abre desde la lista. Ver plaza-360.png, plaza-390.png y lista-3d-360.png. La versión plana también se comprobó durante el viaje.

En ambos anchos el lienzo original sigue conectado tras el cambio de día simulado. La prueba de §338 comprueba el paso del barquito al libro cerrado. El giro del piso durante las sondas iniciales se mantuvo en 59,4 y 58,9 FPS. La última repetición se centró en exteriores tras ajustar la cadencia del muelle bajo la lluvia. Sin comprobación física de batería, sesiones largas, saldos de muchas cifras o pantalla de 320 px.
