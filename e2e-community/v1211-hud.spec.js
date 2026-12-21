import { expect, test } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { starterRoom } from "../src/features/edificio/demo.js";
import { createMockSupabase } from "./mockSupabase";

const ANA = {
  id: "11111111-1111-4111-8111-111111111111",
  email: "ana@ejemplo.test",
};
const DIR = join("qa-report", "v1280-puerto");

test.use({ video: "off" });

test.beforeEach(async ({ page }, info) => {
  test.skip(
    !/^chromium-(360x800|390x844)$/.test(info.project.name),
    "móvil vertical, Chromium",
  );
  mkdirSync(join(DIR, info.project.name), { recursive: true });
  await page.addInitScript(() =>
    localStorage.setItem("bookshelf:signs-hint-done", "true"),
  );
});

const caja = (loc) => loc.evaluate((el) => el.getBoundingClientRect().toJSON());

test("el HUD de tu piso: las cápsulas de arriba y la repisa del puerto", async ({
  page,
}, info) => {
  test.setTimeout(120000);
  const errores = [];
  page.on("pageerror", (e) => errores.push(String(e)));
  const mock = createMockSupabase({ edificio_vecinos: [] });
  mock.db.profiles.push({
    user_id: ANA.id,
    alias: "Ana lectora",
    avatar_id: "gato-lector",
    community_enabled: true,
  });
  mock.db.edificio_vecinos.push({
    user_id: ANA.id,
    edificio: "edificio-1",
    puerta: "2B",
  });
  mock.db.pisos.push({ user_id: ANA.id, layout: starterRoom() });
  mock.db.piso_cuentas = {
    [ANA.id]: { inicio_elegido: true, tickets: 300, sin_raro: 0 },
  };
  await mock.attach(page, ANA);
  await page.goto("/?inicio=habitacion");
  await expect(page.locator(".plab-stage[data-ready]")).toBeVisible({
    timeout: 30000,
  });
  await page.waitForTimeout(1200);
  const ancho = page.viewportSize().width;
  const dir = join(DIR, info.project.name);

  // Arriba: volver y el mapa, mismo fondo, radio, borde y alto; el mapa, cuadrado y con Libo centrado
  const volver = page.locator(".plab-bar > .lt-volver");
  const mapa = page.locator(".plab-bar > .plab-bar__mapa");
  await expect(volver).toHaveText(/Al edificio/);
  await expect(mapa).toBeVisible();
  const [cv, cm] = [await caja(volver), await caja(mapa)];
  expect(cm.height).toBe(cv.height);
  expect(cm.width).toBe(cm.height);
  expect(cm.left).toBeGreaterThan(cv.right);
  for (const b of [volver, mapa]) {
    const cs = await b.evaluate((el) => {
      const s = getComputedStyle(el);
      return {
        radio: s.borderTopLeftRadius,
        borde: s.borderTopWidth,
        fondo: s.backgroundImage,
      };
    });
    expect(cs.radio).toBe("14px");
    expect(cs.borde).toBe("2px");
    expect(cs.fondo).toContain("linear-gradient");
  }
  const libo = await caja(mapa.locator(".mapa-boton__libo"));
  expect(
    Math.abs(libo.left - cm.left - (cm.right - libo.right)),
  ).toBeLessThanOrEqual(1);
  expect(
    Math.abs(libo.top - cm.top - (cm.bottom - libo.bottom)),
  ).toBeLessThanOrEqual(1);

  // Una repisa continua con las herramientas a la derecha.
  const barra = page.locator(".plab-controls");
  const fondoBarra = await barra.evaluate((el) => {
    const s = getComputedStyle(el);
    return s.backgroundImage + "|" + s.backgroundColor + "|" + s.borderTopWidth;
  });
  expect(fondoBarra).toBe("none|rgba(0, 0, 0, 0)|0px");
  const libro = barra.locator(".plab-primary");
  const herramientas = barra.locator(".plab-tools");
  const [cl, ch] = [await caja(libro), await caja(herramientas)];
  expect(Math.round(cl.left)).toBe(8);
  expect(Math.round(ancho - ch.right)).toBe(8);
  expect(Math.round(ch.left - cl.right)).toBe(0);
  expect(Math.abs(cl.bottom - ch.bottom)).toBeLessThanOrEqual(1);
  // 1.211.1 · las dos piezas, del mismo alto
  expect(Math.abs(cl.height - ch.height)).toBeLessThanOrEqual(1);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await expect(libro.locator(".plab-primary__icono")).toBeVisible();
  const icono = await caja(libro.locator(".plab-primary__icono"));
  expect(icono.width).toBeGreaterThanOrEqual(59);
  const accion = await libro
    .locator(".plab-primary__accion")
    .evaluate((el) => ({
      cabe: el.scrollWidth <= el.clientWidth,
      texto: el.textContent,
    }));
  expect(accion).toEqual({ cabe: true, texto: "Registrar lectura" });
  const pct = (await libro.locator(".plab-primary__pct").textContent()).trim();
  expect(pct).toMatch(/^\d+ %$/);
  expect(pct.endsWith("%")).toBe(true);
  const lleva = parseInt(pct.replace(/[^0-9]/g, ""), 10);
  const carril = libro.locator(".plab-primary__barra");
  await expect(carril).toBeVisible();
  const mb = await carril.evaluate((el) => {
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    const i = el.firstElementChild;
    return {
      alto: r.height,
      radio: s.borderTopLeftRadius,
      debajo:
        r.top >=
        el.closest(".plab-primary")
          .querySelector(".plab-primary__texto")
          .getBoundingClientRect().bottom,
      lleno: i.getBoundingClientRect().width / el.clientWidth,
      dorado: getComputedStyle(i).backgroundImage,
    };
  });
  expect(mb.alto).toBe(7);
  expect(mb.radio).toBe("6px");
  expect(mb.debajo).toBe(true);
  expect(Math.abs(mb.lleno * 100 - lleva)).toBeLessThanOrEqual(2);
  expect(mb.dorado).toContain("rgb(241, 163, 57)");
  // Estantería, Decorar y Menú en columnas ajustadas al texto, con divisores entre ellas y los nombres sin tocar los bordes
  const columnas = [];
  for (const nombre of ["Ver tu estantería", "Decorar", "Menú de accesos"]) {
    const b = barra.getByRole("button", { name: nombre });
    await expect(b.locator(".plab-tool__dibujo")).toBeVisible();
    const m = await b.evaluate((el) => {
      const s = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      const t = el.querySelector(":scope > span").getBoundingClientRect();
      return {
        ancho: r.width,
        aireIzq: t.left - r.left - parseFloat(s.borderLeftWidth),
        aireDer: r.right - t.right,
        divisor: s.borderLeftWidth,
        letra: parseFloat(s.fontSize),
      };
    });
    expect(m.letra, nombre).toBeGreaterThanOrEqual(12);
    expect(m.aireIzq, nombre).toBeGreaterThanOrEqual(2);
    expect(m.aireDer, nombre).toBeGreaterThanOrEqual(2);
    columnas.push(m);
  }
  expect(columnas[0].ancho).toBeGreaterThan(columnas[1].ancho);
  expect(columnas[1].ancho).toBeGreaterThan(columnas[2].ancho);
  expect(columnas.map((c) => c.divisor)).toEqual(["0px", "1px", "1px"]);
  // Libo y sus monedas, sentados sobre el borde de arriba de la cápsula de la derecha
  const rincon = await caja(page.locator(".libo-rincon"));
  expect(Math.abs(rincon.bottom - ch.top)).toBeLessThanOrEqual(4);
  expect(rincon.left).toBeGreaterThanOrEqual(ch.left);
  expect(rincon.right).toBeLessThanOrEqual(ch.right + 1);

  await page.screenshot({ path: join(dir, "1-tu-habitacion.png") });
  await barra.screenshot({ path: join(dir, "2-abajo.png") });
  await page
    .locator(".plab-bar")
    .screenshot({ path: join(dir, "3-arriba.png") });

  // Un título muy largo se corta con puntos suspensivos y la fila no se mueve
  await libro.locator(".plab-primary__libro").evaluate((el) => {
    el.textContent =
      "Una historia larguísima de un puerto, un faro y una librería que no cerraba nunca";
  });
  const largo = await libro.locator(".plab-primary__libro").evaluate((el) => ({
    cortado: el.scrollWidth > el.clientWidth,
    corte: getComputedStyle(el).textOverflow,
  }));
  expect(largo).toEqual({ cortado: true, corte: "ellipsis" });
  const [cl2, ch2] = [await caja(libro), await caja(herramientas)];
  expect(cl2.width).toBe(cl.width);
  expect(ch2.left).toBe(ch.left);
  await barra.screenshot({ path: join(dir, "4-titulo-largo.png") });

  // De noche se mantiene el contraste (tema de noche puesto a mano, solo para la captura)
  await page.evaluate(() =>
    document.documentElement.setAttribute("data-ui-theme", "noche"),
  );
  await page.waitForTimeout(200);
  await barra.screenshot({ path: join(dir, "5-abajo-noche.png") });
  await page
    .locator(".plab-bar")
    .screenshot({ path: join(dir, "6-arriba-noche.png") });
  await page.evaluate(() =>
    document.documentElement.removeAttribute("data-ui-theme"),
  );

  // Al pulsar el faro se encoge y al soltar se abre el registro.
  const centro = await caja(libro);
  await page.mouse.move(
    centro.left + centro.width / 2,
    centro.top + centro.height / 2,
  );
  await page.mouse.down();
  await page.waitForTimeout(250);
  await expect(libro.locator(".plab-primary__icono")).toHaveCSS("scale", "0.87");
  await barra.screenshot({ path: join(dir, "7-pulsado.png") });
  await page.waitForTimeout(400);
  await page.mouse.up();
  await page.waitForTimeout(1200);
  await page.screenshot({ path: join(dir, "8-tras-pulsar.png") });
  expect(errores).toEqual([]);
});
