# Libotown Design System

La variedad vive en el 3D; la consistencia, en la interfaz. El hotel puede ser Art Déco y el almacén una nave de muebles,
pero los botones, las cabeceras, los diálogos, las divisas y los avisos son siempre los mismos y usan los mismos valores.

Encargo de Francisco del 1-12-2026, con su especificación e imagen de referencia en `docs/qa/design-system/`. Se hace por fases y
cada fase se le enseña antes de seguir. **Fase 1 hecha en la 1.185.0** (SPEC §185): los valores y las seis piezas. **Fase 2 hecha
en la 1.186.0** (SPEC §186): volver y las divisas en el HUD de las escenas. **Fase 3 hecha en la 1.187.0** (SPEC §187): los
diálogos y las listas. Escaparate: `/?piloto=ui` (solo fuera de producción).

## Reglas

1. **Interfaz nueva, solo con estos valores y estas piezas.** Sin colores, bordes, sombras, letras ni `z-index` sueltos por escena.
   Si falta algo, se añade aquí (un token o una variante) y se usa desde aquí.
2. **Esquinas de píxel en escalón**, nunca redondeadas (decisión de Francisco: «No volver a botones redondeados sueltos»). La única
   pieza redonda es la cápsula de una divisa; y, desde la 1.211, el HUD de tu piso (ver «Después de las fases»).
3. **Dos letras**: PuertoPixel para títulos, cabeceras y cifras; Lora para el texto, las listas y los botones. Lo que no tiene
   PuertoPixel (¿ ¡ « » ·) lo pone Lora sola. Caveat se queda solo para lo escrito a mano dentro del mundo (las notas del tablón).
4. **Nada informativo por debajo de 12 px.** Texto, 14 px; botones, 15; títulos de diálogo, 20.
5. **Todo se toca en 44 px** como mínimo, aunque se dibuje más pequeño (el botón `sm` y los filtros, con su zona por fuera).
6. **Contraste de 4,5** como mínimo en todo texto (las pruebas lo miden, de día y de noche).
7. **Las capas**, siempre con su token: escena 0, etiquetas del mundo 10, HUD 20, velo 40, diálogo 50, aviso 60, transición 70.
8. **Zonas seguras**: lo fijo arriba o abajo, a `--safe-top` / `--safe-bottom` (12 px más el área segura del móvil).
9. **La fila del HUD es de volver y las divisas.** Lo que una escena ancla arriba (su plano, levantarse, avisos, marcadores)
   empieza en `--hud-alto`, debajo de la fila; nunca encima de volver ni de una cápsula.

## Los valores (`src/theme/tokens.css`)

| Para qué | Token | Día | Noche |
| --- | --- | --- | --- |
| Fondo de diálogos y tarjetas | `--bg-cream` | `#F6EFE2` | `#2D241E` |
| Superficie secundaria, campos | `--bg-paper` | `#EFE4CF` | `#241C17` |
| Fondos oscuros, transiciones | `--bg-wood-dark` | `#2B1D16` | `#140E0B` |
| Texto principal | `--ink-primary` | `#3B281E` | `#F4EAD8` |
| Subtítulos y datos (nunca más claro sobre crema) | `--ink-secondary` | `#6B5344` | `#CFBFA9` |
| Bordes y sombras duras | `--line-ui` | = tinta | `#0F0A08` |
| Acción principal, cabecera de diálogo, filtro elegido | `--accent-forest` (`-hover`) | `#4A6B4E` (`#3B573F`) | igual (`#5A7D5E`) |
| Monedas, recompensas, estrellas | `--accent-amber` | `#D99B38` | igual |
| Comprar, descuentos, lo destacado | `--accent-terracotta` (`-hover`) | `#B04E38` (`#973F2C`) | igual |
| Lo del café | `--accent-coffee` | `#8C5A3C` | `#B07A56` |
| Foco del teclado | `--focus-ring` | `#226277` | `#91CBDA` |

La terracota es `#B04E38` y no la `#C65A42` de la especificación: con texto blanco, aquella daba 4,25 de contraste y esta 5,26
(decisión de Francisco, 1-12-2026).

- **Borde y sombra**: `--border-ui` (2 px en tinta), `--shadow-hard-sm` / `--shadow-hard-md` (2 y 4 px, sin desenfoque). Las
  piezas con esquina de píxel usan `--edge-px` (el borde) y `--drop-px-sm` / `--drop-px-md` (la sombra), hechas con sombras sin
  desenfoque para que la esquina quede en escalón sin recortar ni el contenido ni el toque. Al pulsar: `translate(2px, 2px)` y
  solo `--edge-px`.
- **Radios** (`--radius-sm/md/lg/pill`): solo la cápsula de las divisas usa uno (`--radius-pill`).
- **Letra**: `--font-ui-display`, `--font-ui-body`, `--text-min`, `--text-body`, `--text-button`, `--text-title`. Se llaman
  `-ui-` porque `--font-display` ya es Cormorant en unos 130 sitios de antes.
- **Noche**: con `<html data-ui-theme="noche">`, como el resto de la interfaz del piso.
- **La fila del HUD**: `--hud-alto` (12 px de zona segura + 52 de la fila), donde empieza lo que la escena ancla arriba.

Los `--port-*`, `--pp-*`, los `--color-*` de Tailwind y el literario siguen mientras haya pantallas que los usen; cada pantalla que
se pasa a este sistema deja de usarlos, y al final se retiran.

## Las piezas (`src/components/ui/`, se importan de `src/components/ui/index.js`)

- **`Button`**: `variant` `primary` (bosque), `secondary` (crema), `accent` (terracota), `ghost` (texto subrayado); `size` `sm`,
  `md`, `lg`; `icono` (un dibujo a la izquierda) y `ancho` (todo el ancho). El resto de propiedades van al `<button>`.
- **`SceneBackButton`**: volver de una escena («Al edificio», «A la calle», «Al puerto»…), arriba a la izquierda, en la capa del
  HUD. Lleva `data-atras`, así que el Atrás del móvil lo pulsa (`pulsarAtras`). `enEsquina={false}` para ponerlo en línea.
- **`CurrencyPill`**: la divisa del sitio, arriba a la derecha. `divisa` (`libocoins`, `granos`, `reputacion`, `fichas`,
  `garbanzos`, `sellos`, `plumas`) y `cantidad`. Al tocarla, una nota de una línea: cómo se gana y dónde se gasta (`divisas.js`;
  solo cosas que la app hace de verdad). Se cierra al volver a tocar, al tocar fuera, con Escape (solo ella, no la escena) o con
  Atrás. Dos divisas en la misma esquina (el casino) van en `<div className="lt-divisas">` con `enEsquina={false}`. Donde está Libo,
  los Libocoins siguen en su moneda junto a él (decisión del 27-11-2026) y la cápsula enseña la divisa del sitio.
- **`ModalShell`**: `abierto`, `titulo`, `onCerrar`, `pie` (fijo abajo, para formularios). Crema opaca, cabecera verde con el título
  en PuertoPixel y la «×» cuadrada, 90dvh como mucho con el cuerpo desplazable, sube en 200 ms. Mientras está abierto: el foco no
  sale de él y vuelve a donde estaba al cerrarse; Escape, Atrás, la «×» y el velo lo cierran; y `<html data-modal-abierto>`
  esconde **las etiquetas del mundo**: los letreros 3D y los bocadillos de la escena se marcan con la clase `lt-etiqueta-mundo` o
  `data-capa="etiquetas-mundo"`.
- **`ModalCabecera`** (Fase 3, en `ModalShell.jsx`): la cabecera sola, para lo que ya lleva su Atrás, Escape y navegación
  (`PanelShell`, la hoja de la visita): `titulo`, `onCerrar` y `etiquetaCerrar` (sin `onCerrar`, sin «×»), `antes` (a la izquierda
  del título: un retrato, una flecha), `despues` (entre el título y la «×»: Libo, «Más acciones»), `nivel` del título, `tituloId` y
  `tituloRef`, y `claseTitulo="lt-modal__titulo--libro"` (dos líneas como mucho). `atras` (1.194): la «×» lleva `data-atras`, para las escenas
  que hacen pulsar el Atrás del móvil al último botón así marcado (el almacén). Un botón cuadrado de la cabecera lleva
  `.lt-modal__accion`; la franja de filtros bajo ella, `.lt-modal__filtros`.
- **`FilterBar`** y **`FilterChip`**: `opciones` (`{ id, etiqueta, cuenta?, props? }`; `props`, atributos sueltos del botón), `valor`,
  `onCambiar`. Una sola fila que se desliza de lado: ningún nombre cortado ni dos filas. El elegido, en bosque, y la fila lo trae a
  la vista; **el borde por el que la fila sigue se desvanece** (`data-sigue`). `rol` (Fase 3): 'filtros' (`aria-pressed`),
  'pestanas' (`tablist`, `aria-selected`) o 'radio' (`radiogroup`, `aria-checked`); en estos dos, las flechas pasan a la de al
  lado. `reparto`: para pestañas cortas, menos relleno y a lo ancho, para que quepan sin desplazar.
- **`ToastNotification`**: `abierto`, `onCerrar`, `icono`, `duracion` (4 s). Arriba, compacto; se cierra solo (el tiempo se para con el
  dedo o el foco encima) y no se lleva el foco. **Si hay un diálogo abierto, espera a que se cierre** y entonces sale: así no lo
  pisa. La región de aviso (`role="status"`) está siempre puesta, para que los lectores de pantalla la lean.
- De apoyo: `Pixeles` (el dibujo de una divisa), `FlechaVolver` y `Aspa` (de píxel), `modales` (el registro de diálogos abiertos).

Todas suenan con el toque de madera global al tocarlas (1.180), sin sonido propio.

## Las fases

1. **Los valores y las piezas** (1.185.0): hecha; no cambia ninguna pantalla.
2. **El HUD de todas las escenas** (1.186.0): hecha. Volver en tu piso, la calle, el café, el hotel y sus salas y las visitas; los
   granos en el café, las fichas y los garbanzos en el casino y los Libocoins en el almacén. En el edificio, el hotel y el café,
   la barra del panel es el HUD (`.ed-hud`, `edificio.css`): sin fondo, encima de la escena. Las etiquetas del mundo, marcadas con
   `data-capa="etiquetas-mundo"` en el contenedor de letreros de cada escena (no cambia su capa).
3. **Diálogos y listas** (1.187.0): hecha. Comunidad (cabecera «Comunidad», pestañas del sistema, sin cuaderno), la Ficha del libro
   (sin el cuaderno de anillas, el título en la cabecera), la Biblioteca y el ordenador (siguen siendo escena: «A tu piso», una fila
   de filtros y cada app con su cabecera), el regalo y la nota de la visita (hoja desde abajo con la cabecera y el `Button` grande) y
   «Plano»/«Levantarse» del casino y la sala (`Button`). Estilos en `src/styles/ds-fase3.css` (la última de `index.css`): solo
   quitan la piel de antes y colocan las piezas.

## Después de las fases

- **El mapa de Libotown** (1.188.0, SPEC §188): el botón del mapa (`src/features/mapa/BotonMapa.jsx`) es **Libo en pequeño con el mapa**
  (una figura de 56 px sin caja, con la sombra dura de tinta; no un `Button`: lo pidió Francisco) y va **al lado de volver** en la
  fila del HUD, solo donde se ve volver. Su diálogo es un `ModalShell`. **Un `ModalShell` dentro de la app** tiene que ir por
  encima de los paneles, que viven en `#modal-root` en la capa 1000 (`panels.css`): el del mapa lo sube a 1000 + `--z-modal`, y su
  telón a 1000 + `--z-transition`. Con un `ModalShell` abierto, `PanelShell` le deja Escape y Tab.

- **El HUD de tu piso, variante B** (1.211.0; Francisco, 5-12-2026, «Sí, opción A»): **la única excepción a las esquinas en
  escalón fuera de las divisas**. Arriba, «Al edificio» y el mapa son dos cápsulas gemelas de pergamino tostado (`--hud-pergamino`
  → `--hud-pergamino-hondo`), con el radio `--radius-lg`, borde de 2 px en `--line-ui`, brillo interior arriba (`--hud-brillo`)
  y sombra dura de 3 px; el mapa, cuadrado, con Libo centrado y el aviso por fuera de la esquina. Abajo, sin bandeja, dos piezas
  flotantes sobre la escena: «Registrar lectura» en miel (`--hud-miel` → `--hud-miel-hondo`, brillo `--hud-brillo-miel`, tinta
  `--hud-tinta`, el libro abierto con pluma de `iconosBarra.js`) y Estantería · Decorar · Menú en una sola cápsula
  (`--hud-pergamino-dock` → `--hud-pergamino-dock-hondo`) en columnas iguales con divisores `--hud-divisor`. Los `--hud-*` tienen
  su versión de noche. Solo en tu piso (`.plab-bar`, `.plab-controls` en `pisoLab.css`): `SceneBackButton` y `BotonMapa` siguen
  igual en las demás escenas. **1.211.1**: bajo el libro y el texto de «Registrar lectura», la barra de lo leído
  (`--hud-carril`, el relleno en `--accent-forest` con `--hud-progreso-brillo`), y los cuatro iconos del dock con la misma paleta
  (contorno #2B1A12, sin negro puro).

## Comprobación

- E2e: `e2e-community/ds-fase3.spec.js` sobre los diálogos y las listas (la cabecera, las filas de filtros, los roles y las flechas,
  el Atrás que cierra solo lo último, los botones del sistema), a 360 y 390 en Chromium y 390 en WebKit; capturas en
  `qa-report/design-system/fase3/`.
- Vitest: `src/components/ui/__tests__/ui.test.js` (las divisas y el registro de diálogos).
- E2e: `e2e-community/ds-fase2.spec.js` sobre las escenas (volver y cápsulas a 12 px y sin nada encima, la barra sin fondo, lo de
  cada sala debajo de la fila, las etiquetas marcadas, la nota con Escape), a 360 y 390 en Chromium y 390 en WebKit; capturas en
  `qa-report/design-system/fase2/`.
- E2e: `e2e-community/ds-fase1.spec.js` sobre el escaparate (toques, letra, contraste, pulsar, la nota de las divisas, los
  filtros, el diálogo, el aviso, la noche y el movimiento reducido), a 360 y 390 en Chromium y 390 en WebKit. Capturas en
  `qa-report/design-system/fase1/`.
