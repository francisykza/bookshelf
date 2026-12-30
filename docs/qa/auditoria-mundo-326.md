# Auditoría técnica del mundo 3D · 1.326.0

30-12-2026 · Primera fase en el piso de 1.325.0 (811bb14). Solo diagnóstico.

## Mediciones

Edge con Playwright, entrada táctil simulada, DPR 2, Radeon RX 7800 XT de escritorio, Vite en desarrollo y Supabase simulado. Sala con cinco libros y plan activo. Una ejecución por tamaño. Los tiempos de entrada incluyen la aplicación desde la navegación hasta la marca piso-lab:primer-dibujo. La recarga con rutas interceptadas tampoco mide la caché real de producción.

| Prueba | 360 × 800 | 390 × 844 |
| --- | ---: | ---: |
| Primer dibujo / recarga (ms) | 1930 / 1419 | 1945 / 1667 |
| Lienzo interno | 320 × 711 | 320 × 693 |
| Llamadas de dibujo / triángulos iniciales | 53 / 37084 | 56 / 37118 |
| Giro (FPS) | 59,7 | 59,4 |
| Intervalo p95 / tiempo JS p95 (ms) | 16,9 / 2,4 | 16,9 / 2,7 |
| Intervalos superiores a 33,4 ms | 1 | 1 |
| Dibujos en 3 s en reposo / metas / menú | 17 / 0 / 7 | 15 / 0 / 7 |
| Acercamiento al libro / estante (ms, incluye animación) | 287–293 / 696–697 | 286–296 / 697 |
| Giro al arrastrar el 40 % del ancho sobre el fondo | 33° | 35,75° |

Giro sinusoidal de ±0,75 radianes durante 3,5 s con lookTo en cada fotograma. Incluye la actualización de los elementos vinculados a la cámara que omite measureYaw en interior3d.js. El tiempo JS excluye la espera de la GPU. Al activar movimiento reducido se registraron cero dibujos en reposo y el acercamiento al libro fue inmediato en ambos tamaños.

## Hallazgos y criterios de aceptación

- **Alta · Biblioteca inaccesible desde el aviso sin 3D.** En los dos tamaños, «Abrir Mi biblioteca» cambia la navegación a «Volver al sillón» y deja el aviso visible sin libros. El ordenador sí abre Mi escritorio. En src/features/pisoLab/PisoLabPanel.jsx (928–930, 1462–1466, 1762) se selecciona toda, pero PisoLibrary solo se monta en la rama con GPU. Permitir abrir la lista sin lienzo. Exigir que se pueda buscar, abrir una ficha y volver sin WebGL. Las cuatro capturas aisladas se completaron sin excepciones JS y la inspección de la interfaz reveló el fallo.
- **Gesto sobre el marcapáginas.** En ambas pantallas un arrastre hacia la izquierda del 40 % del ancho iniciado en la marca produjo 0° y tampoco abrió las metas. Un toque sí las abre. MetaMesa.jsx sitúa el botón fuera del lienzo. Separar toque y arrastre con el umbral de 8 px de interior3d.js y permitir continuar el giro, respetando cancelación, teclado y movimiento reducido.
- **Orientación y sensibilidad.** En 800 × 360 el marcapáginas se ocultó por falta de espacio. En 844 × 390 permaneció visible. Volvió al recuperar la vertical en ambos casos. Probar una versión compacta sin tapar la barra inferior. El giro usa 0,004 radianes por píxel CSS. Validar en teléfono si conviene ajustar por ancho útil antes de cambiar la sensibilidad.
- **Trabajo detrás de Tu rincón.** PisoLabPanel.jsx pasa listing, overlay y correo.abierto a covered, sin menuAbierto. Incluir la pausa con el menú abierto, conservar los dibujos explícitos al cambiar la luz y comprobar cero dibujos periódicos en 3 s y reanudación inmediata al salir.
- **Recursos.** Tras girar la cámara, rotar la pantalla y repetir tres veces los acercamientos con cambios de luz, Three.js mantuvo 67 geometrías y pasó por 43, 52 y 52 texturas en ambas pruebas. No se aprecia crecimiento sostenido en esta muestra. No mide memoria de vídeo ni descarta fugas lentas.
- **Recuperación.** Al forzar WEBGL_lose_context y restaurarlo a los 450 ms, ambos tamaños recuperaron el marcapáginas, las llamadas iniciales y los contadores de recursos originales sin recargar. Sin restauración apareció el aviso alternativo tras la espera de 3 s. El registro rápido abrió el libro activo.

## Alcance y seguimiento

Se alternaron noche, día y tarde quince veces en otra sesión por tamaño. Desde el segundo cambio se mantuvieron 44 y 46 texturas respectivamente, con 42 y 44 geometrías constantes. Los contadores son de Three.js.

Pruebas locales en qa-report/v1326-auditoria/ (ignorado por Git). Ejecutar Playwright con edge.config.js, un trabajador y los proyectos chromium-360x800 y chromium-390x844. mundo.spec.js completó 2/2. ciclos.spec.js guardó las medidas y la apertura del registro, pero al navegar con el registro abierto la aplicación recuperó el diálogo y venció la espera del marcapáginas en ambos tamaños. Se separó cada acceso en accesos.spec.js. Para reproducir la pérdida persistente, entrar en un piso propio con lectura activa, forzar loseContext con WEBGL_lose_context, esperar cuatro segundos y pulsar una sola opción por sesión limpia. Comprobar la pantalla resultante.

Antes de extender los cambios al resto del mundo, repetir en Android e iOS físicos con compilación de producción, comprobar consumo y memoria en sesiones largas y revisar acercamientos a Lúa y Libo, ventanas, exteriores, edificio y Gran Hotel. No se ha modificado la aplicación ni Supabase.

## Verificación local posterior · 1.326.0

Edge con entrada táctil simulada. En ambos tamaños el arrastre del 40 % del ancho útil giró aproximadamente 34,4° sobre el fondo y sobre la marca (antes 0° en la marca). La cancelación no abrió las metas. El toque y el teclado sí las abrieron. La marca permaneció visible en 800 × 360 y 844 × 390. En tres segundos con Tu rincón abierto se pasó de siete dibujos a cero y el agua se detuvo. Al cerrar se reanudó el dibujo. Tras perder WebGL se pudo buscar por autor, abrir la ficha y volver.

Pasaron los 14 casos de v1322, v1325 y v1326 en conjunto. Capturas locales en qa-report/v1326-app/. El aviso de Three.js durante la pérdida forzada no impidió completar las pruebas. Pendientes las mediciones de consumo en teléfonos físicos.
