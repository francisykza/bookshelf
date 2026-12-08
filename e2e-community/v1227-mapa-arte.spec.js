// 1.227 · El mapa de Libotown con el arte de Francisco (8-12-2026: «recorta únicamente la ilustración interior del mapa [...] y úsala
// como imagen de fondo del mapa»; su maqueta con carteles en docs/qa/mapa/maqueta-1227.webp). Comprueba: el plano es su dibujo
// (plano-libotown-*.webp, cargado y del tamaño del lienzo), los seis carteles siguen en su sitio sin pisarse ni salirse, el elegido
// va un 5 % más grande, la miniatura del pie sale del mismo dibujo, y elegir e «Ir ahora» siguen viajando igual. Supabase
// simulado y datos sintéticos (ninguna cuenta real). Emulación: no equivale a un móvil real. Capturas y vídeos en
// qa-report/v1227-mapa-arte/<proyecto>/.
import { expect, test } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { ANA, mockAlmacen } from "./almacenHelpers";
import { simularCafe } from "./cafeMock";
import {
  PLANO_INICIAL,
  cuenta,
} from "../src/features/edificio/cafe/cafeCatalogo";

const DIR = join("qa-report", "v1227-mapa-arte");

test.use({ video: "on" });

test.beforeEach(async ({ page }, info) => {
  test.skip(
    !/^chromium-(360x800|390x844)$/.test(info.project.name),
    "móvil vertical",
  );
  mkdirSync(join(DIR, info.project.name), { recursive: true });
  await page.addInitScript((uid) => {
    localStorage.setItem("bookshelf:signs-hint-done", "true");
    // Como si ya hubiera entrado en su café en este aparato: el cartel dice su nombre (como en la maqueta)
    localStorage.setItem(`bookshelf:mapa-cafe:${uid}`, "La Última Página");
  }, ANA.id);
});

const shot = async (page, info, name) => {
  await page.mouse.move(0, 0);
  await page.waitForTimeout(400);
  await page.screenshot({ path: join(DIR, info.project.name, `${name}.png`) });
};

const CAFE = {
  inaugurado: true,
  nombre: "La Última Página",
  nivel: 3,
  reputacion: 2400,
  granos: 1240,
  plano: structuredClone(PLANO_INICIAL),
  inventario: cuenta(PLANO_INICIAL),
};

async function empezar(page) {
  const mock = mockAlmacen({ tickets: 4690 });
  mock.db.casino = { fichas: 30, semana: 30 };
  await mock.attach(page, ANA);
  await simularCafe(page, structuredClone(CAFE));
  await page.goto("/");
  await expect(
    page.getByRole("button", { name: "Al edificio", exact: true }),
  ).toBeVisible({ timeout: 30000 });
  await expect(page.locator(".pantalla-carga")).toHaveCount(0, {
    timeout: 30000,
  });
  await expect(page.locator(".mapa-boton:visible")).toHaveCount(1, {
    timeout: 30000,
  });
}

async function abrirMapa(page) {
  await page.locator(".mapa-boton:visible").click({ timeout: 15000 });
  const mapa = page.getByRole("dialog", { name: "Mapa de Libotown" });
  await expect(mapa).toBeVisible();
  // El dibujo, cargado
  await expect
    .poll(() =>
      mapa
        .locator(".mapa-plano")
        .evaluate((i) => i.complete && i.naturalWidth > 0),
    )
    .toBe(true);
  await page.waitForTimeout(500);
  return mapa;
}

/** Los carteles: dentro del lienzo, sin pisarse y con su nombre entero. */
async function cartelesEnSuSitio(mapa) {
  const m = await mapa.evaluate((d) => {
    const L = d.querySelector(".mapa-lienzo").getBoundingClientRect();
    const pins = [...d.querySelectorAll(".mapa-pin")].map((p) => {
      const r = p.getBoundingClientRect();
      const n = p.querySelector(".mapa-pin__nombre");
      return {
        id: p.dataset.lugar,
        l: r.left,
        t: r.top,
        r: r.right,
        b: r.bottom,
        cortado:
          n.scrollHeight > n.clientHeight + 0.5 ||
          n.scrollWidth > n.clientWidth + 0.5,
      };
    });
    return {
      L: { l: L.left, t: L.top, r: L.right, b: L.bottom },
      pins,
      scroll: document.documentElement.scrollWidth - innerWidth,
    };
  });
  expect(m.scroll, "sin scroll de lado").toBeLessThanOrEqual(0);
  for (const p of m.pins) {
    expect(p.cortado, `${p.id}, entero`).toBe(false);
    expect(p.l).toBeGreaterThanOrEqual(m.L.l + 2);
    expect(p.r).toBeLessThanOrEqual(m.L.r - 2);
    expect(p.t).toBeGreaterThanOrEqual(m.L.t + 2);
    expect(p.b).toBeLessThanOrEqual(m.L.b - 2);
  }
  for (let i = 0; i < m.pins.length; i += 1)
    for (let j = i + 1; j < m.pins.length; j += 1) {
      const a = m.pins[i];
      const b = m.pins[j];
      const pisan =
        a.l < b.r + 6 && b.l < a.r + 6 && a.t < b.b + 6 && b.t < a.b + 6;
      expect(pisan, `${a.id} y ${b.id} no se pisan`).toBe(false);
    }
  return m;
}

test("el mapa enseña el arte de Francisco con los seis carteles en su sitio, y sigue viajando igual", async ({
  page,
}, info) => {
  test.setTimeout(180000);
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message));
  await empezar(page);
  let mapa = await abrirMapa(page);

  // El plano es su dibujo, a todo el lienzo y con su proporción (790 × 829 ≈ 120 × 126)
  const plano = await mapa.evaluate((d) => {
    const img = d.querySelector(".mapa-plano");
    const L = d.querySelector(".mapa-lienzo").getBoundingClientRect();
    const r = img.getBoundingClientRect();
    return {
      src: img.currentSrc,
      natural: [img.naturalWidth, img.naturalHeight],
      img: [r.width, r.height],
      lienzo: [L.width, L.height],
    };
  });
  expect(plano.src).toMatch(/\/assets\/mapa\/plano-libotown-(480|790)\.webp$/);
  expect(Math.abs(plano.img[0] - plano.lienzo[0])).toBeLessThan(1);
  expect(Math.abs(plano.img[1] - plano.lienzo[1])).toBeLessThan(1);
  expect(
    Math.abs(plano.natural[0] / plano.natural[1] - 120 / 126),
  ).toBeLessThan(0.003);
  // La miniatura del pie recorta del mismo dibujo
  expect(
    await mapa
      .locator(".mapa-pie__mini")
      .evaluate((e) => getComputedStyle(e).backgroundImage),
  ).toContain("plano-libotown-480.webp");

  // Donde estás, en verde; los carteles, en su sitio
  await expect(
    mapa.locator('.mapa-pin[aria-current="location"]'),
  ).toHaveAttribute("data-lugar", "piso");
  await expect(
    mapa.locator('.mapa-pin[data-lugar="cafe"] .mapa-pin__nombre'),
  ).toHaveText("La Última Página");
  await cartelesEnSuSitio(mapa);
  await shot(page, info, "1-mapa-al-abrir");

  // El elegido: un 5 % más grande (y el pie cambia), como en la maqueta
  await mapa.locator('.mapa-pin[data-lugar="cafe"]').click();
  await expect(mapa.locator('.mapa-pin[data-lugar="cafe"]')).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(mapa.locator(".mapa-pie__nombre")).toHaveText(
    "La Última Página",
  );
  await expect(mapa.locator(".mapa-pie__linea")).toHaveText(
    "Prepara bebidas y sirve libros",
  );
  await page.waitForTimeout(300);
  const escala = await mapa
    .locator('.mapa-pin[data-lugar="cafe"]')
    .evaluate((p) => new DOMMatrix(getComputedStyle(p).transform).a);
  expect(escala).toBeCloseTo(1.05, 2);
  await cartelesEnSuSitio(mapa);
  await shot(page, info, "2-mapa-elegido-cafe");

  // Otros elegidos, para ver la miniatura del pie en cada sitio
  for (const id of ["hotel", "casino"]) {
    await mapa.locator(`.mapa-pin[data-lugar="${id}"]`).click();
    await expect(mapa.locator(`.mapa-pin[data-lugar="${id}"]`)).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await cartelesEnSuSitio(mapa);
    await shot(page, info, `3-mapa-elegido-${id}`);
  }

  // «Ir ahora» sigue viajando: al café, y desde allí el mapa marca el café como donde estás
  await mapa.locator('.mapa-pin[data-lugar="cafe"]').click();
  await mapa.getByRole("button", { name: "Ir ahora" }).click();
  await expect(mapa).toHaveCount(0);
  await expect(page.locator('.cf3[data-ready="true"]')).toBeVisible({
    timeout: 30000,
  });
  await expect(page.locator(".mapa-telon")).toHaveCount(0, { timeout: 30000 });
  await page.waitForTimeout(800);
  mapa = await abrirMapa(page);
  await expect(
    mapa.locator('.mapa-pin[aria-current="location"]'),
  ).toHaveAttribute("data-lugar", "cafe");
  await cartelesEnSuSitio(mapa);
  await shot(page, info, "4-mapa-en-el-cafe");
  await mapa.getByRole("button", { name: "Cerrar el mapa" }).click();
  await expect(mapa).toHaveCount(0);
  expect(errores).toEqual([]);
});
