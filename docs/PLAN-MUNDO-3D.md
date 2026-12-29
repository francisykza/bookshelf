# Libotown · Hoja de ruta del barrio

29-12-2026 · Dirección aprobada por Francisco. Versiones orientativas. Cada cambio visual importante y cada ajuste de economía se presentarán por separado. La lectura sigue siendo la actividad principal. Mantener el registro rápido accesible y la decoración y las actividades opcionales.

## Primera revisión técnica

Sobre el árbol local de la 1.318.0. Prueba reproducible con Edge, Vite de desarrollo, un piso de ejemplo y Supabase simulado en qa-report/mundo-318/mundo.spec.js. No se usaron cuentas reales. Las capturas son locales.

| Prioridad | Evidencia | Acción propuesta y comprobación |
|---|---|---|
| Alta · Cierre de Tu rincón | En 360 × 800 y 390 × 844 el contador de monedas se superpone al cierre. Tras 1,8 s, el centro del botón no recibe el toque según elementFromPoint. Capturas estable-360.png y estable-390.png. | Revisar las capas de PisoLabPanel y PisoMenu. Ocultar el contador mientras el menú esté abierto. Verificar el toque en el centro y las esquinas, Atrás, restauración del contador y saldo intacto. Auditar el resto de paneles. |
| Alta · Cámara y rendimiento | interior3d.js usa 320 píxeles internos de ancho, pixel ratio 1, iluminación local, sombras de contacto y renderizado bajo demanda. Se pausa al ocultarse. En dos recorridos por tamaño, primer dibujo entre 1,90 y 2,01 s desde navegación. | Conservar el estilo pixel art. Comparar arranque en frío y caliente, tiempos de fotograma, memoria y consumo en reposo en móviles reales. Probar acercamientos a Lúa, estantes y objetos tapados, giro de pantalla y recuperación de WebGL. |
| Media · Ambiente | Se recorrieron noche, día y atardecer en ambos tamaños sin excepciones de página. exterior.js ya dibuja cielo, agua, reflejos y hotel. El botón del menú ofrece solo el siguiente estado. | Proponer un selector directo con tres miniaturas. Probar transiciones de luz, clima opcional y reflejos en una habitación antes de extenderlos. Respetar movimiento reducido. |
| Media · Personajes | lua3d.js ya articula a Lúa. Libo tiene poses, avisos y sugerencias. | Revisar cuándo aparecen, si ocultan controles y si sus gestos se entienden. Ensayar una rutina breve ligada a abrir o cerrar una lectura. |
| Media · Economía | useSaldoLibo.js reutiliza saldo del inventario y respuestas de otros espacios. Existen hucha, huerto, Lonja, almacén y casino. | Trazar ingresos y gastos por actividad, límites, recompensas repetidas y fallos de conexión. Contrastar cuentas gratuitas y premium antes de proponer precios. |
| Media · Visitas y locales | VisitaPiso.jsx ya contempla visitas en primera persona y libros compartidos. Hay café, librería, hotel y tablón. | Probar con dos perfiles permisos de visita, libros privados, regalos y regreso al piso. Medir pasos para entrar y regresar de cada espacio. |

Las mediciones de desarrollo no son tiempos de producción. Quedan pendientes el recorrido completo por locales, las pruebas con dos cuentas y móviles físicos y el consumo actual de Vercel y Supabase. No se dispone de métricas para concluir qué zonas se usan poco.

## Secuencia de trabajo

1. **1.319–1.325 · Lectura y navegación.** Terminar la auditoría transversal, resolver primero el cierre de Tu rincón, revisar accesos, bibliotecas grandes, estabilidad y sincronización.
2. **1.326–1.340 · Piso y exteriores.** Cámara y rendimiento primero. Después iluminación, materiales, ventanas, ciclo horario, clima, edificio y Gran Hotel. Usar ilustraciones originales para propuestas y recursos, conservando el arte propio.
3. **1.341–1.350 · Libo y Lúa.** Rutinas, gestos y relación con los muebles y la hora. Mantener libres los controles de lectura.
4. **1.351–1.360 · Libocoins y progresión.** Revisar el equilibrio antes de ampliar decoración, tiendas, colecciones, recompensas estacionales y sellos.
5. **Desde 1.361 · Comunidad y exploración.** Mejorar visitas y espacios existentes, actividades compartidas y eventos antes de añadir nuevos lugares.
