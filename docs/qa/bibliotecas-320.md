# 1.320.0 · Medición inicial de bibliotecas grandes sobre 1.319.0

29-12-2026 · Commit 3dcb1a0. Seis recorridos locales correctos con Edge en Vite de desarrollo, un trabajador, Supabase simulado y datos ficticios. El piso ya estaba abierto. Una apertura por combinación desde el clic en Mi biblioteca hasta encontrar el primer libro y esperar el siguiente fotograma. Tres búsquedas por autor por tamaño, con una errata y limpieza entre búsquedas. También se comprobó el ISBN equivalente. Sin vídeos.

| Libros | Abrir a 360 / 390 px (ms) | Primera consulta por autor a 360 / 390 px (ms) | Elementos montados al abrir |
|---|---|---|---|
| 500 | 193 / 189 | 18 / 14 | 21 |
| 5.000 | 203 / 192 | 19 / 15 | 21 |
| 10.000 | 204 / 201 | 42 / 35 | 21 |

Las sugerencias tardaron entre 207 y 242 ms, incluidos 180 ms de espera intencional de PisoLibrary.jsx. No hay evidencia suficiente para cambiar el listado virtual. No son mediciones de producción ni de móviles físicos. Para repetir, usar qa-report/v1320-base/base.spec.js y audit.config.js, proyectos chromium-360x800 y chromium-390x844 con un trabajador. Los resultados se añaden a medidas.jsonl.

### Volumen de datos

Prueba local de serializeState en Node con qa-report/v1320-base/serial.mjs. Se comparó cada resultado con JSON.stringify y se confirmó que solo se recalcula el libro modificado. Mediana de 15 cambios por biblioteca. La variante ampliada añade una URL de portada, ISBN, páginas y una nota de 135 caracteres a cada libro. Sin descarga de imágenes.

| Libros | Bytes UTF-8 básicos / ampliados | Mediana de serialización en ms básica / ampliada |
|---|---|---|
| 500 | 38.720 / 153.110 | 0,02 / 0,11 |
| 5.000 | 396.820 / 1.545.710 | 0,34 / 1,06 |
| 10.000 | 795.820 / 3.094.710 | 0,80 / 2,26 |

El tamaño UTF-8 del JSON no mide la cuota del navegador ni el tiempo de escritura. Para la 1.320.0, priorizar guardar con poco espacio, recargar, comprobar integridad y recuperar tras un fallo simulado. Medir también el primer filtro tras abrir con portadas reales y un historial amplio. Conservar la virtualización y comparar antes y después en las mismas condiciones.
