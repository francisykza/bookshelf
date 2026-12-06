// 1.213 · Libo en el huerto y en el herbario (Francisco, 6-12-2026: «dale más vida a los menús»; eligió «Huerto y herbario» con
// movimiento, ilustración y color, y personajes). Reglas puras: qué pose y qué frase toca. Libo solo dice cosas de verdad: lo que
// acaba de pasar (lo dice el servidor) y lo que hay en tu herbario. Sin nada especial, en el huerto no sale.
import { GENERO, ORDEN_PLANTAS, PLANTAS } from "../edificio/huerto";

const ARTICULO = { fs: "la", fp: "las", ms: "el", mp: "los" };
const TERMINA = { fs: "a", fp: "as", ms: "o", mp: "os" };

/** «la menta», «los tomatitos», «el girasol enano»… */
export const conArticulo = (planta) =>
  `${ARTICULO[GENERO[planta] ?? "fs"]} ${PLANTAS[planta].nombre.toLowerCase()}`;

/** «a, b y c». */
export function enLista(cosas) {
  if (cosas.length < 2) return cosas.join("");
  return `${cosas.slice(0, -1).join(", ")} y ${cosas[cosas.length - 1]}`;
}

const cuantas = (herbario) =>
  ORDEN_PLANTAS.filter((id) => herbario?.[id]).length;

/**
 * Libo en el huerto, solo en los momentos buenos: una planta perfecta, una lámina nueva en tu herbario o una perfecta llevada a tu
 * piso con su sello. `resultado` es lo que acaba de pasar (HuertoEscena.jsx); `herbario`, el de ahora. Devuelve { pose, texto } o null.
 */
export function liboDelHuerto(resultado, herbario = {}) {
  if (!resultado) return null;
  if (resultado.tipo === "riego" && resultado.perfecta)
    return {
      pose: "celebra",
      texto: "¡Qué bien la has cuidado! Con tres estrellas, sale 1 de cada 5.",
    };
  const n = cuantas(herbario);
  if (resultado.tipo === "cosechada" || resultado.tipo === "llevada") {
    if (resultado.nueva && n === ORDEN_PLANTAS.length)
      return {
        pose: "celebra",
        texto: "¡Las seis plantas! Tu herbario está completo.",
      };
    if (resultado.nueva)
      return {
        pose: "celebra",
        texto: `¡A prensarl${TERMINA[GENERO[resultado.planta] ?? "fs"]}! Ya llevas ${n} de ${ORDEN_PLANTAS.length} en tu herbario.`,
      };
    if (resultado.tipo === "llevada" && herbario[resultado.planta]?.perfecta)
      return {
        pose: "carino",
        texto: "Su lámina del herbario ya lleva el sello de perfecta.",
      };
  }
  return null;
}

/** Libo al pie de tu herbario: { pose, texto }, según lo que hay en él y la lámina que acaba de llegar (`nueva`). */
export function liboDelHerbario(herbario = {}, nueva = null) {
  const n = cuantas(herbario);
  const total = ORDEN_PLANTAS.length;
  if (n === total)
    return {
      pose: "celebra",
      texto: "¡Las seis plantas! Tu herbario está completo.",
    };
  if (nueva && herbario[nueva])
    return {
      pose: "celebra",
      texto: `¡${conArticulo(nueva).replace(/^./, (c) => c.toUpperCase())}, recién prensad${TERMINA[GENERO[nueva] ?? "fs"]}! Llevas ${n} de ${total}.`,
    };
  if (n === 0)
    return {
      pose: "duda",
      texto:
        "Aún está en blanco. Cosecha entera una planta madura y la prensamos aquí.",
    };
  const faltan = ORDEN_PLANTAS.filter((id) => !herbario[id]).map(conArticulo);
  return {
    pose: "lee",
    texto: `Llevas ${n} de ${total}. ${faltan.length === 1 ? "Te falta" : "Te faltan"} ${enLista(faltan)}.`,
  };
}
