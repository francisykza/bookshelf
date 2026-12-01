# Libotown Design System: el encargo y la propuesta de la Fase 1

Francisco, 1-12-2026: «Vamos a dejar aparcados el resto de bloques por ahora para intentar lo siguiente», con la especificación
de abajo y la imagen `referencia-ui-kit.webp` (un UI Kit de referencia: colores, botones, divisas y chips, modal estándar). Pide
además: «muéstrame los cambios que vayas haciendo para ver si apruebo la dirección».

La imagen es una referencia de estilo hecha con IA: algunas palabras salen deformadas («INIITURA»); vale su aspecto, no su texto.

## El encargo (resumen fiel; el texto entero está en la conversación del 1-12-2026)

- **Regla de oro**: la variedad vive en el 3D; la consistencia, en la interfaz. Nada de estilos sueltos por escena (las barras azul
  oscuro del hotel, el casino y el almacén; las cabeceras oscuras planas de Comunidad).
- **Tokens**: crema `#F6EFE2`, papel `#EFE4CF`, madera oscura `#2B1D16`, tinta `#3B281E` y `#6B5344`, bosque `#4A6B4E` (y
  `#3B573F` al pasar), ámbar `#D99B38`, terracota `#C65A42`, café `#8C5A3C`. Borde de 2 px en tinta; radios 6, 10, 14 y cápsula;
  sombras duras de 2 y 4 px; al pulsar, el botón baja 2 px y pierde la sombra.
- **Letra**: dos familias como máximo (títulos y texto); nada informativo por debajo de 12 px; texto 14 px; títulos de modal 18–20.
- **Capas**: escena 0, etiquetas del mundo 10, HUD 20, velo 40, modal 50, aviso 60, transición 70.
- **Zonas seguras**: barras fijas con `env(safe-area-inset-*) + 12px`.
- **Seis piezas**: `Button` (primary, secondary, accent, ghost; sm, md, lg), `SceneBackButton` (arriba a la izquierda en todas las
  escenas), `CurrencyPill` (arriba a la derecha, con su explicación al tocarla), `ModalShell` (cabecera verde, «×» cuadrada,
  sube en 200 ms, esconde las etiquetas del mundo, 90dvh), `FilterBar` y `FilterChip` (una fila con desplazamiento), y
  `ToastNotification` (arriba, se cierra sola).
- **Fases**: 1) tokens, piezas y `docs/DESIGN_SYSTEM.md`; 2) el HUD de piso, calle, librería, hotel, casino y almacén; 3) Mi
  Escritorio, Biblioteca, Ficha del libro, Comunidad y Regalos/Notas.

## Lo que hay hoy (revisión del 1-12-2026)

- **83 hojas de estilo, unas 63.000 líneas**, importadas en orden desde `src/index.css` (las últimas mandan) más las que carga
  cada escena (`cafe.css`, `hotel.css`, `edificio.css`…).
- **Cuatro sistemas de tokens superpuestos**: el «Mediterranean Cozy» de Tailwind (`@theme` en `index.css`, `--color-*` y
  `--font-display` = Cormorant Garamond, usado en unos 130 sitios); «Escritorio del puerto» (`src/theme/tokens.css`, `--port-*`,
  con tema de noche); «Puerto Pixel» (`puerto-pixel.css`, `--pp-*`, ordenador y registro); y el literario (`literario.css`,
  biblioteca y ficha). Ya hay unas primitivas (`src/components/primitives/`: papel, cuaderno, cintas, placas) del sistema
  mediterráneo, usadas en 6 sitios.
- **Siete familias de letra**: Cormorant Garamond, Lora, Caveat, Courier Prime y JetBrains Mono (de Google Fonts), PuertoPixel
  (propia, `public/assets/puerto/puerto-pixel.ttf`), y Georgia y la del sistema como respaldo. PuertoPixel tiene tildes y eñes,
  pero no `¿ ¡ « » ·`.
- **26 tamaños de letra por debajo de 12 px** y **318 `z-index`** con valores de 0 a 1200.
- **Volver**: cada escena el suyo (`.ed-bar__back` en la barra azul marino del edificio, el hotel, el casino y el almacén;
  `.px-btn` en tu piso; `.rcp-salir`, `.alm-volver`…). **Divisas**: Libocoins (junto a Libo, decisión del 27-11), granos del
  café, fichas y garbanzos del casino, sellos de la estiba y Plumas de las misiones, cada una con su dibujo.

## Propuesta de la Fase 1 (pendiente de su visto bueno)

Maqueta sobre la app real en `qa-report/design-system/maqueta/` (`1-lamina.png`: tokens y piezas; `6-escenas.png`: el almacén y
tu piso, antes y después). La Fase 1 **no cambia ninguna pantalla**: crea la base; las escenas se pasan en la 2 y los modales en
la 3.

**Archivos**

- `src/theme/tokens.css` (ya existe, con los `--port-*` de la 1.90): se le añade el bloque nuevo con los nombres de la
  especificación (`--bg-cream`, `--ink-primary`, `--accent-forest`, `--radius-md`, `--shadow-hard-sm`, `--z-modal`…) más
  `--safe-top` y `--safe-bottom`. Las dos letras van como `--font-ui-display` y `--font-ui-body`, porque `--font-display` ya es
  Cormorant en unos 130 sitios y cambiarlo de golpe movería media app. Los `--port-*`, `--pp-*` y `--color-*` siguen hasta que
  cada pantalla se migre; al final se retiran.
- `src/components/ui/` (nueva): `Button.jsx`, `SceneBackButton.jsx`, `CurrencyPill.jsx` con `divisas.js` (cada divisa: su
  dibujo, su nombre y su línea de «cómo se gana y dónde se gasta»), `ModalShell.jsx` con `modalesAbiertos.js` (cuántos hay
  abiertos; mientras haya uno, `<html data-modal-abierto>` y las etiquetas del mundo se esconden), `FilterBar.jsx` (con
  `FilterChip`), `ToastNotification.jsx`, `index.js` y `ui.css` (solo tokens; clases `lt-*`, sin pisar las de ahora).
  `src/components/primitives/` (papel, cuaderno, cintas, placas del sistema mediterráneo) no se toca.
- **Escaparate** `/?piloto=ui`: una página que solo existe con ese parámetro y enseña las seis piezas en todos sus estados (de
  ahí salen las capturas de cada fase y las pruebas).
- **Pruebas**: e2e `e2e-community/ds-fase1.spec.js` sobre el escaparate (44 px de toque, 12 px como mínimo, contraste, pulsar,
  Escape y Atrás del modal, el foco, la fila de filtros sin cortar, el aviso que se cierra solo y no tapa un diálogo,
  movimiento reducido) a 360, 390 y WebKit; Vitest de `divisas.js` y `modalesAbiertos.js`.
- `docs/DESIGN_SYSTEM.md`: las reglas para el futuro, cortas. Y en `CLAUDE.md`, la regla: interfaz nueva, solo con estos tokens
  y piezas.

**Lo que necesita decidir**

1. **Esquinas**: A, los radios de la especificación (6, 10 y 14 px), o B, esquinas de píxel en escalón (como la imagen y los
   carteles de la fachada; y la regla del 1-11-2026, «No volver a botones redondeados sueltos alrededor del piso»).
   Recomendado: B. Las divisas se quedan en cápsula en los dos casos.
2. **Terracota** `#B04E38` en vez de `#C65A42`: con texto blanco, la de la especificación da 4,25 de contraste (mínimo 4,5).
3. **Letras**: PuertoPixel (la nuestra) para títulos, cabeceras y cifras; Lora para el texto y los botones. Cormorant, Courier
   Prime, JetBrains Mono y Georgia se van retirando según se migra cada pantalla. Caveat se queda solo donde es letra escrita a
   mano dentro del mundo (las notas del tablón), no en la interfaz.
4. **Divisas**: arriba a la derecha va la del sitio (granos en el café, fichas en el casino, sellos en la Lonja; Libocoins en
   el almacén y la ropa). Donde está Libo, los Libocoins siguen en su moneda junto a él (decisión del 27-11).
5. **Noche**: los tokens tienen su versión de noche, como hoy (el piso cambia la interfaz con la hora).
