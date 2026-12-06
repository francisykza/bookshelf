import { describe, expect, it } from "vitest";
import {
  conArticulo,
  enLista,
  liboDelHerbario,
  liboDelHuerto,
} from "../liboDelHuerto";

const lamina = { dia: "2026-12-06", veces: 1, estrellas: 2, perfecta: false };

describe("Libo en el huerto y en el herbario (1.213)", () => {
  it("nombra las plantas con su artículo y hace listas", () => {
    expect(conArticulo("tomatitos")).toBe("los tomatitos");
    expect(conArticulo("girasol")).toBe("el girasol enano");
    expect(enLista(["la menta"])).toBe("la menta");
    expect(enLista(["a", "b", "c"])).toBe("a, b y c");
  });

  it("en el huerto solo sale en los momentos buenos", () => {
    expect(liboDelHuerto(null)).toBeNull();
    expect(liboDelHuerto({ tipo: "riego", punto: 3, crece: true })).toBeNull();
    expect(
      liboDelHuerto(
        { tipo: "cosechada", planta: "albahaca", nueva: false },
        { albahaca: lamina },
      ),
    ).toBeNull();
    expect(liboDelHuerto({ tipo: "riego", perfecta: true })).toMatchObject({
      pose: "celebra",
    });
  });

  it("con lámina nueva, cuántas llevas (y concuerda con la planta)", () => {
    const h = { menta: lamina, tomatitos: lamina, albahaca: lamina };
    expect(
      liboDelHuerto({ tipo: "cosechada", planta: "tomatitos", nueva: true }, h)
        .texto,
    ).toBe("¡A prensarlos! Ya llevas 3 de 6 en tu herbario.");
    const todas = Object.fromEntries(
      ["albahaca", "fresas", "girasol", "menta", "tomatitos", "lavanda"].map(
        (id) => [id, lamina],
      ),
    );
    expect(
      liboDelHuerto(
        { tipo: "cosechada", planta: "lavanda", nueva: true },
        todas,
      ).texto,
    ).toBe("¡Las seis plantas! Tu herbario está completo.");
  });

  it("al llevar una perfecta, solo habla del sello si el herbario lo tiene", () => {
    expect(
      liboDelHuerto(
        { tipo: "llevada", planta: "girasol", nueva: false },
        {
          girasol: { ...lamina, perfecta: true },
        },
      ),
    ).toMatchObject({ pose: "carino" });
    expect(
      liboDelHuerto({ tipo: "llevada", planta: "girasol", nueva: false }, {}),
    ).toBeNull();
  });

  it("al pie del herbario: en blanco, lo que falta, la recién llegada y completo", () => {
    expect(liboDelHerbario({})).toMatchObject({ pose: "duda" });
    expect(
      liboDelHerbario({
        albahaca: lamina,
        fresas: lamina,
        girasol: lamina,
        menta: lamina,
      }).texto,
    ).toBe("Llevas 4 de 6. Te faltan los tomatitos y la lavanda.");
    expect(
      liboDelHerbario({
        albahaca: lamina,
        fresas: lamina,
        girasol: lamina,
        menta: lamina,
        tomatitos: lamina,
      }).texto,
    ).toBe("Llevas 5 de 6. Te falta la lavanda.");
    expect(liboDelHerbario({ girasol: lamina }, "girasol").texto).toBe(
      "¡El girasol enano, recién prensado! Llevas 1 de 6.",
    );
  });
});
