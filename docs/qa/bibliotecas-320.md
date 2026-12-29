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

## 1.320.0 local · Resultados del 29-12-2026

### Búsqueda sin índice

Mediana de 17 rondas en Vitest. En cada ronda se generan 10.000 objetos nuevos y se alterna qué versión se ejecuta primero. Mismos datos con ISBN y tildes. Se comprueba que cada consulta encuentra un único resultado. Tiempo de filterLibrary en Node, sin montaje, pulsaciones ni red. Script local qa-report/v1320-app/frio.test.js y referencia anterior.js extraída de 3dcb1a0.

| Consulta | 1.319.0 | 1.320.0 |
|---|---:|---:|
| autor: vera | 36,11 ms | 5,58 ms |
| título: puerto | 36,73 ms | 21,44 ms |
| puerto | 32,67 ms | 31,63 ms |

La mejora se concentra en búsquedas con prefijo. La diferencia de la búsqueda general es pequeña y puede deberse a variación de la prueba.

### Portadas

En Edge a 360 × 800 y 390 × 844 se cargaron 21 imágenes de las 21 fichas montadas con 10.000 libros sintéticos. Se usaron cuatro JPEG de [Open Library](https://openlibrary.org/dev/docs/api/covers), repetidos con URL diferentes y servidos desde archivos locales de QA. La aplicación tardó 198 y 211 ms en montar las primeras fichas. Se comprobó la carga de las imágenes por separado tras esperar 500 ms. Primer filtro por autor en 27 y 17 ms. Pasaron también la sugerencia de errata, limpiar y la equivalencia del ISBN. Capturas reales-360.png y reales-390.png y datos en reales.jsonl, dentro de qa-report/v1320-app. Estas cifras no representan tráfico de producción ni el coste de descargar 10.000 imágenes diferentes.

### Guardado

En un contexto de navegador aislado se monta LibraryProvider, se llena localStorage con una clave de prueba hasta alcanzar la cuota y se cambia dos veces una reseña. El original permanece intacto y la copia descargada incluye el cambio más reciente. Al retirar el relleno se prueba reintento manual en 360 y recuperación al volver al foco en 390. El JSON guardado coincide con la copia de emergencia. Tras recargar, se comparan todos los campos de los 3.000 libros, incluidas las 3.000 citas, y el historial de lectura. El orden de las propiedades del objeto puede cambiar al hidratar. También se ensaya una denegación de escritura simulada y un cambio desde otra pestaña. Este control protege reintentos, no fusiona ediciones concurrentes.

Sin cuentas de producción ni móviles físicos. No se ha ampliado la cuota del navegador. Si una biblioteca deja de caber, hay que descargar la copia antes de cerrar y liberar espacio sin borrar los datos de Libotown.
