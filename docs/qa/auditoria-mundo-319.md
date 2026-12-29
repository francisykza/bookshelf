# Auditoría transversal de Libotown · Primera ronda de 1.319.0

29-12-2026 · Base 65337f3, 1.318.0. Diagnóstico y pruebas locales sin modificar la aplicación. La prioridad es poder entrar, registrar una lectura y salir de cualquier actividad sin perder el contexto.

## Comprobación tras las correcciones locales

Los fallos descritos a continuación se reprodujeron en 1.318.0. En 1.319.0 pasan los 12 casos de saldoSesion.test.js y premiumSesion.test.js, incluidos los siete originales, A → B → A, la hucha frente a una consulta más reciente y la escritura simulada del piso. Se comprueba la memoria local y el contenido del guardado con datos ficticios. Queda pendiente el contraste entre dispositivos con cuentas reales.

En Edge pasaron el cierre con toque y Escape, el foco y la restauración de la hucha en 360 y 390. En 390 se verificaron también saldo, visita, dos casos del huerto y café. Capturas del menú y del piso en qa-report/v1319-app. Sin vídeo. Las mediciones y prioridades restantes de la auditoría siguen abiertas.

## Segunda ronda · 29-12-2026

**Prioridad alta para 1.319.0.** Proteger los datos en memoria al salir, cambiar de cuenta o recibir respuestas antiguas. Esta comprobación sustituye la hipótesis del punto 4 de la primera ronda. No se hicieron operaciones ni cambios de permisos en Supabase.

Pruebas locales en qa-report/v1319-auditoria con Vitest y las llamadas a Supabase simuladas. Se controla el orden de respuesta y se llama a las funciones de limpieza que emplea la app. Se prueba el servicio directamente, sin iniciar sesión ni verificar la pantalla final. Los dos controles en orden pasan. Los cinco casos de respuestas tardías fallan.

| Caso | Resultado al entregar la respuesta antigua al final |
|---|---|
| Inventario A después de B | B tenía 20, se muestran en memoria 90 y se computan 70 ganadas. La miniatura de librería de fase tres pasa a dos en miniaturaAlDia, transformación que usa savePiso. No se guardó ningún piso. |
| Inventario después de salir | El saldo vuelve de vacío a 90 y reaparece una miniatura. |
| Dos consultas de inventario en orden inverso dentro de la misma sesión | Mismo resultado que A después de B. |
| Estado de socio A después de B | El estado local de B sin plan y con 20 pasa a Premium y 90. |
| Estado de socio después de salir | Vuelven Premium y 90 en memoria. No demuestra una suscripción, cobro ni permiso real. |

Reproducir con npx.cmd vitest run --config qa-report/v1319-auditoria/vitest.config.js --maxWorkers=1 --minWorkers=1. Casos en saldo.test.js y premium.test.js. Son pruebas exploratorias locales, independientes de las 1840 de la entrega. Revisar service.js de edificio, saldo.js, useSaldoLibo.js, miniatura.js, galeriaMuseo.js, premiumService.js y los cambios de usuario en cloudSync y useCommunity.

Propuesta de aceptación para la siguiente entrega

- Invalidar solicitudes de la sesión anterior antes de aplicar sus resultados, incluso tras volver a la misma cuenta. Limpiar también miniaturas, piezas únicas y celebraciones. Evitar que una petición pendiente impida la primera lectura de la cuenta nueva.
- En la misma sesión impedir que una lectura antigua sustituya un estado más reciente. Conciliar tras operaciones simultáneas sin duplicar premios. Comprobar los siete casos y la secuencia A → B → A. Verificar el contenido que se enviaría al guardar un piso con un cliente simulado.
- Corregir también el cierre de Tu rincón descrito en la primera ronda. Mantener el saldo y la economía intactos.

### Recorridos con Edge y Supabase simulado

- Visita a un vecino y estantería sin libros compartidos, y tres clientes del café con movimiento reducido y cierre del ticket mediante Escape. Los dos recorridos pasan a 390 × 844.
- El aviso de reparto de Libo impedía localizar la cosecha en los dos casos originales del huerto. Tras pulsar «Luego» en la copia de prueba, pasaron los cuatro recorridos a 360 × 800 y 390 × 844. Se verificaron cosecha, bonificación por leer, riego, siembra y límite diario. Con 18 de 20 se suman solo 2. Puede ser útil explicar que hay que cerrar el aviso para interactuar con la jardinera.
- Copias locales de v1164, v1210 y v1249 en qa-report/v1319-auditoria, con vídeo desactivado. Capturas en v1164-visita y v1210-huerto dentro de esa carpeta. Sin cambios en los tests originales. Quedan pendientes los otros recorridos de la tabla final, los dispositivos físicos y la autenticación real.

## Hallazgos por prioridad de la primera ronda

1. **Alta, reproducido en ambos tamaños.** Desde el piso de Ana con la hucha visible, abrir Menú y esperar a que termine la animación. En el centro de la X de Tu rincón, document.elementFromPoint devuelve hcp-cartel__ficha a 360 y hcp-cartel__para a 390. Ambos pertenecen a la hucha. El menú está en nivel 30 dentro de plab-controls (3), por debajo del cartel (4). Aumentar solo el nivel del menú no basta. PisoMenu gestiona la apertura internamente y PisoLabPanel.jsx, líneas 1503–1526, omite ese estado en oculto de HuchaEscena y CalendarioEscena. Propuesta para 1.319.0: comunicar la apertura y desactivar los carteles mientras haya un panel superpuesto. Comprobar centro y bordes, toque, Atrás, Escape, retorno del foco, restauración de ambos carteles y saldo intacto. La interferencia del calendario es una hipótesis.
2. **Media, prueba desactualizada.** v1161 llega a comprobar el cambio simulado de 60 a 75 Libocoins en el portal. Al tocar la ventana propia espera .ep-corner--right y agota 20 s. El recorrido actual abre Interior del piso y devuelve el acceso lector en ambos tamaños. Actualizar la prueba con destinos vigentes, separar el café para que no quede sin evaluar por un fallo previo.
3. **Media, navegación.** En el ejemplo hay 12 botones en Tu rincón y uno empieza por debajo del panel visible en ambos tamaños. Probar una pista de desplazamiento y comprobar que el último acceso se alcanza con teclado y táctil antes de incorporar más opciones. Mantener el acceso principal al libro fuera del menú.
4. **Riesgo por verificar, saldo.** useCommunity limpia el saldo al cambiar de cuenta. useSaldoLibo comparte una petición en curso y aplica una frescura de 10 s. loadInventario publica el saldo al recibir la respuesta. Simular una respuesta de A que llegue después de entrar en B y dos respuestas en orden inverso. Exigir que nunca aparezcan saldo ni celebración de otra cuenta. No se ha observado mezcla de datos ni pérdida de monedas.
5. **Rendimiento.** La compilación local contiene index de 881 307 bytes y three.module de 512 964. PisoLabPanel pesa 303 664, GranHotel 302 628, Cafe 262 073, furniture 258 501 e interior3d 210 132. Son archivos sin comprimir. Medir qué descarga cada ruta antes de dividir módulos. No sumar todos como coste inicial ni estimar facturación a partir de estos tamaños.

## Evidencia y límites

- Vitest de la entrega, 1840 pruebas correctas en 246 archivos. Entre ellas 957 en edificio, 104 en pisoLab, 50 en libo, 111 en social, 27 en tablon, 32 en premium, 30 en minigames y 2 en radio. Incluye lógica local y pruebas de permisos con base embebida. No acredita los permisos de producción.
- Edge con Vite y Supabase simulado, 360 × 800 y 390 × 844. qa-report/mundo-318/mundo.spec.js, dos recorridos con tres iluminaciones, primer dibujo entre 1,90 y 2,01 s en desarrollo. qa-report/v1319-auditoria/rutas.spec.js, dos recorridos completados sin excepciones de página. Menú, Escape, Decorar, Escape, portal y ventana propia. El solapamiento se registró como medida, por eso las dos pruebas terminan en verde. Capturas locales menu, decorar y portal con sufijos -360.png y -390.png.
- Tanda histórica interrumpida por grabación explícita de los propios tests pese a la configuración general. Se retiraron los archivos de vídeo temporales. Antes de repetir, desactivar también la grabación dentro de las pruebas. No dar por validados el huerto, el café ni el circuito completo de visitas.

## Siguientes comprobaciones

| Área | Caso que falta y criterio |
|---|---|
| Lectura y guardado | Biblioteca grande con portadas, búsqueda, corrección de minutos sin conexión y reconexión de dos dispositivos. Comparar recuentos, relecturas y totales tras deshacer. |
| Piso, decoración, Libo y Lúa | Acercar y alejar la cámara, girar pantalla, cambiar de estancia, perder y restaurar WebGL. Medir memoria y fotogramas en móvil físico. Objetos seleccionables y controles visibles con movimiento reducido. |
| Mapa, exteriores y Gran Hotel | Ir y volver desde cada entrada y planta conservando destino, sin duplicar escenas ni audio. Medir arranque frío y caliente por ruta. |
| Café, huerto, almacén, Lonja, casino y minijuegos | Registrar saldo antes y después, topes diarios, doble toque, reintento sin red y cierre de caja. Exigir un solo cobro o premio por operación. No ajustar precios sin medir el ritmo de progreso. |
| Comunidad, visitas, tablón, regalos, cartas, préstamos y pasaporte | Dos cuentas de prueba con privacidad opuesta. Verificar revocación, bloqueo y devolución. Comprobar que no aparecen datos privados ni objetos duplicados. |
| Radio, Premium y servicios | Probar silencio, cambio de escena, reanudación, caducidad y premios en entorno de prueba sin cargos. Consultar consumo real de Vercel y Supabase antes de fijar presupuesto. |

Seguir docs/PLAN-MUNDO-3D.md. Las fases son orientativas. No se ha publicado una 1.319.0.
