// 1.213 · El herbario y la concordancia de las plantas (huerto.js): lo que llega del servidor se limpia, y cada planta se nombra
// perfecta en su género y número.
import { describe, expect, it } from "vitest";
import {
  DE_BIENVENIDA,
  ORDEN_PLANTAS,
  PLANTAS,
  herbarioDe,
  huertoDe,
  perfectaDe,
  semillasDeCosecha,
} from "../huerto";

describe("el herbario", () => {
  it("se queda solo con las plantas que existen, con sus cifras acotadas", () => {
    expect(herbarioDe(null)).toEqual({});
    expect(
      herbarioDe({
        menta: { dia: "2026-12-06", veces: 2, estrellas: 7, perfecta: 1 },
        tomate: { veces: 1 },
        lavanda: "no",
      }),
    ).toEqual({
      menta: { dia: "2026-12-06", veces: 2, estrellas: 3, perfecta: true },
    });
    expect(herbarioDe({ fresas: {} }).fresas).toEqual({
      dia: null,
      veces: 1,
      estrellas: 1,
      perfecta: false,
    });
  });
  it("viene en el huerto; sin la migración, vacío", () => {
    expect(
      huertoDe({
        terraza: true,
        macetas: [],
        herbario: { girasol: { dia: "2026-12-06", veces: 1, estrellas: 3 } },
      }).herbario.girasol.estrellas,
    ).toBe(3);
    expect(huertoDe({ terraza: true, macetas: [] }).herbario).toEqual({});
  });
  it("las semillas de cada planta que hay, también las nuevas", () => {
    expect(
      Object.keys(
        huertoDe({ terraza: true, macetas: [], semillas: { menta: 2 } })
          .semillas,
      ),
    ).toEqual(ORDEN_PLANTAS);
    expect(
      huertoDe({ terraza: true, macetas: [], semillas: { menta: 2 } }).semillas
        .menta,
    ).toBe(2);
  });
});

describe("las plantas", () => {
  it("seis, tres de bienvenida; cosechar entera devuelve una semilla, o dos con tres estrellas", () => {
    expect(ORDEN_PLANTAS.every((id) => PLANTAS[id])).toBe(true);
    expect(DE_BIENVENIDA).toEqual(["albahaca", "fresas", "girasol"]);
    expect([0, 1, 2, 3].map(semillasDeCosecha)).toEqual([1, 1, 1, 2]);
  });
  it("se dicen perfectas en su género y número", () => {
    expect(
      ORDEN_PLANTAS.map((id) => `${PLANTAS[id].nombre} ${perfectaDe(id)}`),
    ).toEqual([
      "Albahaca perfecta",
      "Fresas perfectas",
      "Girasol enano perfecto",
      "Menta perfecta",
      "Tomatitos perfectos",
      "Lavanda perfecta",
    ]);
  });
});
