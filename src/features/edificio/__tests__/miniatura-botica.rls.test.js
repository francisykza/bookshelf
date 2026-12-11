// 1.216 · La botica del palacio, la quinta especial, en un Postgres real (PGlite) con todas las migraciones: en el catálogo como en
// catalog.js, 150 Plumas por pieza, se elige como las demás, va detrás de la estatua de Libo, llega en su vitrina de palacio (sin
// vitrina de cristal) y el total de piezas llega a 60. Sus seis fases: cada una trae lo suyo encima de lo de antes. Y en la
// galería, su sitio fijo: nada de suelo encima, ni en el servidor ni aquí.
import { beforeAll, describe, expect, it } from "vitest";
import {
  as,
  createDatabase,
  createUsers,
} from "../../social/__tests__/supabaseHarness";
import { CATALOG, isEspecial } from "../catalog";
import { starterRoom } from "../demo";
import {
  BOTICA,
  MINIATURAS,
  TODAS,
  PIEZAS_TOTALES,
  PLUMAS_DE,
  esEspecialSerie,
  idMiniatura,
  montandoDe,
  vaEnVitrina,
} from "../miniatura";
import { SITIOS_GALERIA, tapaSitio } from "../galeriaMuseo";
import { PASOS } from "../paquetesMiniatura";
import { boticaEnVitrina } from "../miniaturaBotica";
import { shapeOf } from "../furniture";

let db;
let A;
const call = (u, sql, params) =>
  as(db, u, (q) => q(sql, params)).then((r) => Object.values(r[0])[0]);
const hoy = () =>
  db
    .query("select to_char(current_date, 'YYYY-MM-DD') as d")
    .then((r) => r.rows[0].d);
const poner = (u, campos) => {
  const claves = Object.keys(campos);
  return db.query(
    `update piso_cuentas set ${claves.map((k, i) => `${k} = $${i + 2}`).join(", ")} where user_id = $1`,
    [
      u,
      ...claves.map((k) =>
        k === "series" ? JSON.stringify(campos[k]) : campos[k],
      ),
    ],
  );
};
const copias = (u) =>
  db
    .query(
      "select mueble, copias from piso_inventario where user_id = $1 and (mueble like '%miniatura%' or mueble like 'vitrina%') and copias > 0",
      [u],
    )
    .then((r) => Object.fromEntries(r.rows.map((x) => [x.mueble, x.copias])));
const elegir = async (u, serie) =>
  call(u, "select piso_miniatura_elegir($1, $2::date)", [serie, await hoy()]);
const limpiar = async (u) => {
  await db.query(
    "update piso_inventario set copias = 0 where user_id = $1 and (mueble like '%miniatura%' or mueble like 'vitrina%')",
    [u],
  );
  await poner(u, {
    plumas: 0,
    miniatura: 0,
    series: {},
    elegida: null,
    cambio_semana: null,
    cambio_plumas: 0,
  });
};
const TODAS_MENOS_BOTICA = {
  libreria: 6,
  victoriana: 6,
  barco: 6,
  dragon: 6,
  bar: 6,
  banos: 6,
  bruma: 6,
  arena: 6,
  libo: 6,
};

beforeAll(async () => {
  db = await createDatabase();
  [A] = await createUsers(db, 1);
  await as(db, A, (q) =>
    q(
      "insert into profiles (alias, avatar_id, community_enabled) values ('Lectora', 'gato-lector', true)",
    ),
  );
  await as(db, A, (q) => q("select asignar_edificio()"));
  await as(db, A, (q) =>
    q("insert into pisos (layout) values ($1::jsonb)", [
      JSON.stringify(starterRoom()),
    ]),
  );
  await as(db, A, (q) => q("select piso_mi_inventario()"));
}, 60000);

describe("la botica del palacio en el catálogo", () => {
  it("seis fases de suelo, 2 × 2 y especiales, las mismas en el servidor y en catalog.js; la última de todas y fuera de las vitrinas", async () => {
    expect(BOTICA.especial).toBe(true);
    expect(esEspecialSerie("botica")).toBe(true);
    expect(MINIATURAS.at(-1)).toBe(BOTICA);
    expect(PIEZAS_TOTALES).toBe(60);
    expect(PLUMAS_DE.botica).toBe(150);
    expect(PASOS.botica).toHaveLength(6);
    const { rows } = await db.query(
      "select id, capa, w, d, rareza from piso_catalogo where id like 'botica-palacio-miniatura%' order by id",
    );
    expect(rows).toHaveLength(6);
    for (const r of rows) {
      expect(r).toMatchObject({
        capa: "suelo",
        w: 2,
        d: 2,
        rareza: "especial",
      });
      const c = CATALOG.find((x) => x.id === r.id);
      expect(c).toMatchObject({ serie: "botica", capa: "suelo", w: 2, d: 2 });
      expect(isEspecial(c)).toBe(true);
      expect(vaEnVitrina(r.id)).toBe(false);
    }
    const series = MINIATURAS.map((c) => c.serie);
    const { rows: orden } = await db.query(
      "select piso_miniaturas_orden() as o, piso_miniaturas_especiales() as e",
    );
    expect(orden[0].o).toEqual(series);
    expect(orden[0].e).toEqual(
      TODAS.filter((c) => c.especial).map((c) => c.serie),
    );
    const { rows: ids } = await db.query(
      "select f, piso_miniatura_fase_id('botica', f) as id, piso_miniatura_precio('botica') as p from generate_series(1, 6) as f",
    );
    for (const r of ids) {
      expect(r.id).toBe(idMiniatura(r.f, "botica"));
      expect(r.p).toBe(150);
    }
  });

  it("cada fase trae más que la anterior, y la sexta es la botica entera en su vitrina, dentro de sus 2 × 2", () => {
    const n = [1, 2, 3, 4, 5, 6].map(
      (f) => shapeOf(idMiniatura(f, "botica"), [0, 0, 0]).length,
    );
    for (let k = 1; k < 6; k += 1) expect(n[k]).toBeGreaterThan(n[k - 1]);
    expect(n[5]).toBe(boticaEnVitrina([0, 0, 0], 6).length);
    for (const bx of shapeOf("botica-palacio-miniatura", [0, 0, 0])) {
      expect(Math.min(bx.b[0], bx.b[1])).toBeGreaterThanOrEqual(0);
      expect(Math.max(bx.b[3], bx.b[4])).toBeLessThanOrEqual(2);
    }
  });
});

describe("montarla", () => {
  it("sin elegir, va detrás de la estatua de Libo (como montandoDe)", async () => {
    for (const [series, elegida] of [
      [TODAS_MENOS_BOTICA, null],
      [{ ...TODAS_MENOS_BOTICA, botica: 3 }, null],
      [{ ...TODAS_MENOS_BOTICA, botica: 6 }, null],
      [{ libreria: 2 }, "botica"],
    ]) {
      const { rows } = await db.query(
        "select piso_miniatura_montando($1::jsonb, $2) as m",
        [JSON.stringify(series), elegida],
      );
      expect(rows[0].m).toBe(montandoDe(series, elegida));
    }
  });

  it("150 por pieza; la primera llega en su vitrina de palacio, sin vitrina de cristal", async () => {
    await limpiar(A);
    await poner(A, { plumas: 149 });
    expect(await elegir(A, "botica")).toMatchObject({
      montando: "botica",
      precio: 150,
      pieza: null,
      plumas: 149,
    });
    await poner(A, { plumas: 160 });
    expect(await elegir(A, "botica")).toMatchObject({
      pieza: "botica-palacio-miniatura-uno",
      plumas: 10,
      piezas: 1,
    });
    expect(await copias(A)).toEqual({ "botica-palacio-miniatura-uno": 1 });
  });

  it("entera de una vez con Plumas de sobra: con todo acabado, 60 piezas y ninguna más", async () => {
    await limpiar(A);
    await poner(A, { plumas: 2000, series: TODAS_MENOS_BOTICA, miniatura: 54 });
    const a = await elegir(A, "botica");
    expect(a).toMatchObject({
      pieza: "botica-palacio-miniatura",
      piezas: 60,
      montando: null,
      precio: null,
      plumas: 2000 - 6 * 150,
    });
    expect((await copias(A))["botica-palacio-miniatura"]).toBe(1);
    expect(await call(A, "select piso_mi_armario(current_date)")).toMatchObject(
      { plumas: 1100, montando: null },
    );
  });
});

describe("en la galería", () => {
  it("su sitio fijo, de 2 × 2 junto a la única; el servidor no deja poner nada de suelo encima, igual que aquí", async () => {
    const sitio = SITIOS_GALERIA.find((s) => s.serie === "botica");
    // 1.225: en la galería de 12 × 10, en la esquina de delante, mirando al arco
    expect(sitio).toMatchObject({ x: 10, y: 8, w: 2, d: 2, grande: true });
    for (const [x, y, w, d] of [
      [10, 8, 1, 1],
      [11, 9, 1, 1],
      [9, 8, 2, 1],
      [10, 7, 1, 1],
      [9, 7, 1, 1],
    ]) {
      const { rows } = await db.query(
        "select piso_sala_paso_tapado('galeria', $1, $2, $3, $4) as t",
        [x, y, w, d],
      );
      expect(rows[0].t, `${x},${y}`).toBe(
        tapaSitio({ x0: x, y0: y, x1: x + w, y1: y + d }),
      );
    }
  });
});
