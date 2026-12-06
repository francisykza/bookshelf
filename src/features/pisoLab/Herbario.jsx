// 1.213 · Tu herbario (docs/qa/huertecito.md §10; Francisco, 6-12-2026: «la maceta a tu piso, el herbario y regalar un ramito», y
// en los bloques 2 y 3, «Según estrellas»). Un cuaderno con una lámina por planta que has cultivado hasta el final (cosechada
// entera o llevada a tu piso por perfecta): la planta prensada, la fecha de la primera vez, cuántas veces, sus mejores estrellas y,
// si alguna salió perfecta, su sello. Las que faltan, en blanco, con lo que hace falta para llenarlas (solo cosas de verdad).
// Se abre desde el huerto, de cerca (HuertoEscena.jsx); lo cuenta el servidor (piso_huerto, `herbario`).
// Con más vida (Francisco, «dale más vida a los menús»: movimiento, ilustración y color, y personajes): el cuaderno se abre, las
// láminas se posan una a una, la nueva se sella y su planta se mece; lomo cosido, ramitas y papel con su grano; y Libo al pie.
import {
  DE_BIENVENIDA,
  ORDEN_PLANTAS,
  PLANTAS,
  perfectaDe,
} from "../edificio/huerto";
import { LiboHuerto } from "./LiboHuerto";
import { liboDelHerbario } from "./liboDelHuerto";

const r = (x, y, w, h) => `M${x} ${y}h${w}v${h}h-${w}z`;

/** Cada planta, prensada en su lámina: capas de [color, rectángulos] en una rejilla de 16 × 20. */
const PRENSADAS = {
  albahaca: [
    ["#4f7a3e", [r(7, 4, 1, 15)]],
    [
      "#6fae55",
      [
        r(3, 5, 4, 2),
        r(9, 5, 4, 2),
        r(2, 9, 5, 2),
        r(9, 9, 5, 2),
        r(3, 13, 4, 2),
        r(9, 13, 4, 2),
      ],
    ],
    ["#9fd07a", [r(6, 1, 3, 3), r(4, 6, 2, 1), r(10, 10, 2, 1)]],
    ["#f4efe4", [r(5, 0, 1, 1), r(9, 1, 1, 1)]],
  ],
  fresas: [
    ["#4f7a3e", [r(7, 4, 1, 8)]],
    ["#6fae55", [r(3, 1, 4, 4), r(9, 1, 4, 4), r(6, 0, 4, 4), r(5, 11, 6, 1)]],
    ["#d63a34", [r(5, 12, 6, 5), r(6, 17, 4, 2), r(7, 19, 2, 1)]],
    [
      "#f6cf5a",
      [r(6, 13, 1, 1), r(9, 14, 1, 1), r(7, 16, 1, 1), r(9, 17, 1, 1)],
    ],
  ],
  girasol: [
    ["#4f7a3e", [r(7, 10, 2, 10)]],
    ["#6fae55", [r(3, 13, 4, 2), r(9, 15, 4, 2)]],
    ["#f4b228", [r(4, 1, 8, 1), r(3, 2, 10, 6), r(4, 8, 8, 1)]],
    ["#fac850", [r(2, 4, 1, 2), r(13, 4, 1, 2), r(7, 0, 2, 1)]],
    ["#6a4224", [r(5, 3, 6, 4)]],
  ],
  menta: [
    ["#3e8c5c", [r(7, 3, 1, 16)]],
    [
      "#68c078",
      [
        r(3, 4, 4, 3),
        r(9, 6, 4, 3),
        r(3, 10, 4, 3),
        r(9, 12, 4, 3),
        r(4, 16, 3, 2),
      ],
    ],
    [
      "#96d896",
      [r(4, 5, 2, 1), r(10, 7, 2, 1), r(4, 11, 2, 1), r(10, 13, 2, 1)],
    ],
    ["#b096d6", [r(6, 0, 3, 3)]],
  ],
  tomatitos: [
    ["#3a6838", [r(7, 2, 1, 17), r(5, 8, 2, 1), r(8, 7, 3, 1)]],
    ["#6fae55", [r(2, 3, 5, 2), r(9, 5, 5, 2), r(3, 15, 4, 2)]],
    ["#e04028", [r(3, 9, 3, 3), r(7, 11, 3, 3), r(10, 8, 3, 3)]],
    ["#f88a6a", [r(3, 9, 1, 1), r(7, 11, 1, 1), r(10, 8, 1, 1)]],
  ],
  lavanda: [
    [
      "#78987a",
      [
        r(4, 6, 1, 13),
        r(7, 4, 1, 15),
        r(10, 6, 1, 13),
        r(5, 14, 2, 1),
        r(8, 12, 2, 1),
      ],
    ],
    ["#8c64c4", [r(3, 1, 3, 5), r(6, 0, 3, 4), r(9, 1, 3, 5)]],
    [
      "#b496e2",
      [
        r(4, 1, 1, 1),
        r(7, 1, 1, 1),
        r(10, 2, 1, 1),
        r(4, 4, 1, 1),
        r(10, 4, 1, 1),
      ],
    ],
  ],
};

/** La planta prensada (o su hueco, en gris, si aún no la tienes). También en los sobres de semillas, en pequeño. */
export function Prensada({
  planta,
  vacia = false,
  ancho = 48,
  className = "hue-lamina__dibujo",
}) {
  return (
    <svg
      className={className}
      viewBox="0 0 16 20"
      width={ancho}
      height={Math.round(ancho * 1.25)}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {PRENSADAS[planta].map(([c, partes], k) => (
        <path key={k} fill={vacia ? "currentColor" : c} d={partes.join("")} />
      ))}
    </svg>
  );
}

/** El cuaderno con una hoja, para el botón que abre el herbario. */
export function IconoHerbario() {
  return (
    <svg
      viewBox="0 0 12 12"
      width="20"
      height="20"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <path fill="var(--accent-forest)" d="M1 1h9v10H1z" />
      <path fill="var(--tono-oro)" d="M1 1h1v10H1z" />
      <path fill="var(--ink-on-accent)" d="M3 2h6v8H3z" />
      <path
        fill="var(--accent-forest)"
        d="M6 3h1v6H6zM4 4h2v1H4zM7 5h2v1H7zM4 7h2v1H4z"
      />
    </svg>
  );
}

/** Una ramita de píxel para la cabecera del cuaderno (`girada`, la de la otra punta). */
function Ramita({ girada = false }) {
  return (
    <svg
      className="hue-herbario__ramita"
      data-girada={girada || undefined}
      viewBox="0 0 14 8"
      width="42"
      height="24"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <path fill="var(--tono-oro)" d="M0 6h13v1H0z" />
      <path
        fill="var(--accent-forest)"
        d="M2 4h2v2H2zM5 3h2v1H5zM6 4h1v2H6zM9 2h2v2H9zM10 4h1v2h-1zM12 4h2v2h-2z"
      />
      <path
        fill="var(--accent-amber)"
        d="M3 3h1v1H3zM9 1h1v1H9zM13 3h1v1h-1z"
      />
    </svg>
  );
}

const MES = new Intl.DateTimeFormat("es-ES", {
  day: "numeric",
  month: "long",
  year: "numeric",
});
function fecha(dia) {
  if (!dia || !/^\d{4}-\d{2}-\d{2}$/.test(dia)) return null;
  const [a, m, d] = dia.split("-").map(Number);
  return MES.format(new Date(a, m - 1, d, 12));
}

/** Lo que falta para llenar la lámina de `planta` (solo cosas de verdad). */
function falta(planta, semillas) {
  if ((semillas?.[planta] ?? 0) > 0)
    return "Ya tienes su semilla: plántala y coséchala entera";
  if (DE_BIENVENIDA.includes(planta)) return "Cultívala y coséchala entera";
  return "Te la trae don Celestino en su sobre, el día que haces sus tres encargos";
}

/**
 * `herbario`: { planta: { dia, veces, estrellas, perfecta } } (`herbarioDe`); `semillas`: las que te quedan; `nueva`: la planta
 * cuya lámina acaba de llegar (se marca); `onCerrar()`.
 */
export function Herbario({
  herbario = {},
  semillas = {},
  nueva = null,
  libo = false,
  onCerrar,
}) {
  const hechas = ORDEN_PLANTAS.filter((id) => herbario[id]).length;
  const dice = libo ? liboDelHerbario(herbario, nueva) : null;
  return (
    <div
      className="hue-herbario"
      role="dialog"
      aria-modal="true"
      aria-label="Tu herbario"
    >
      <div className="hue-herbario__cuaderno">
        <header className="hue-herbario__cabecera">
          <IconoHerbario />
          <div>
            <h2>
              Tu herbario <Ramita />
            </h2>
            <p>
              {hechas} de {ORDEN_PLANTAS.length} plantas
            </p>
          </div>
          <button
            type="button"
            className="hcp-x"
            onClick={onCerrar}
            aria-label="Cerrar el herbario"
          >
            ×
          </button>
        </header>
        <ol className="hue-herbario__laminas">
          {ORDEN_PLANTAS.map((id, k) => {
            const x = herbario[id];
            const p = PLANTAS[id];
            if (!x)
              return (
                <li
                  key={id}
                  className="hue-lamina"
                  data-vacia
                  style={{ "--i": k }}
                >
                  <Prensada planta={id} vacia />
                  <b>{p.nombre}</b>
                  <span>{falta(id, semillas)}</span>
                </li>
              );
            const cuando = fecha(x.dia);
            return (
              <li
                key={id}
                className="hue-lamina"
                data-perfecta={x.perfecta || undefined}
                data-nueva={nueva === id || undefined}
                style={{ "--i": k }}
              >
                {nueva === id ? (
                  <i className="hue-lamina__nueva">¡Nueva!</i>
                ) : null}
                <Prensada planta={id} />
                <b>{p.nombre}</b>
                {cuando ? <span>Desde el {cuando}</span> : null}
                <span className="hue-lamina__fila">
                  <span
                    className="hue-estrellas"
                    aria-label={`Mejor cosecha: ${x.estrellas} de 3 estrellas`}
                  >
                    {[1, 2, 3].map((k) => (
                      <i
                        key={k}
                        data-on={k <= x.estrellas || undefined}
                        aria-hidden="true"
                      >
                        ★
                      </i>
                    ))}
                  </span>
                  <span>{x.veces === 1 ? "1 vez" : `${x.veces} veces`}</span>
                </span>
                {x.perfecta ? (
                  <span className="hue-lamina__sello">
                    ✦ Salió {perfectaDe(id)}
                  </span>
                ) : null}
              </li>
            );
          })}
        </ol>
        {dice ? (
          <footer className="hue-herbario__pie">
            <LiboHuerto pose={dice.pose} texto={dice.texto} donde="herbario" />
          </footer>
        ) : null}
      </div>
    </div>
  );
}
