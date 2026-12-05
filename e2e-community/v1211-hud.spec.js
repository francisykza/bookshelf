// 1.211 · El HUD de tu piso, variante B (Francisco, 5-12-2026; «Sí, opción A»). Arriba, «Al edificio» y el mapa, cápsulas gemelas
// de pergamino; abajo, sin bandeja, «Registrar lectura» en miel y una sola cápsula con Estantería, Decorar y Menú, en una fila
// que cabe a 360 y 390 sin desbordarse (el título del libro se corta con puntos suspensivos). Libo y sus monedas, sobre la cápsula
// de la derecha. Al pulsar, el botón baja 2 px. Supabase simulado; no sustituye a un móvil real.
// 1.211.1 (la variante B final): la barra de lo leído dentro de «Registrar lectura» y la paleta común de los cuatro iconos.
import { expect, test } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { starterRoom } from "../src/features/edificio/demo.js";
import { createMockSupabase } from "./mockSupabase";

const ANA = {
  id: "11111111-1111-4111-8111-111111111111",
  email: "ana@ejemplo.test",
};
const DIR = join("qa-report", "hud-piso-b-final");

test.use({ video: "on" });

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

test("el HUD de tu piso: las cápsulas de arriba y las dos piezas flotantes de abajo", async ({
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

  // Abajo: sin bandeja; las dos piezas, en una sola fila, a 10 px de los lados y 8 px entre ellas, sin desbordarse
  const barra = page.locator(".plab-controls");
  const fondoBarra = await barra.evaluate((el) => {
    const s = getComputedStyle(el);
    return s.backgroundImage + "|" + s.backgroundColor + "|" + s.borderTopWidth;
  });
  expect(fondoBarra).toBe("none|rgba(0, 0, 0, 0)|0px");
  const libro = barra.locator(".plab-primary");
  const herramientas = barra.locator(".plab-tools");
  const [cl, ch] = [await caja(libro), await caja(herramientas)];
  expect(Math.round(cl.left)).toBe(10);
  expect(Math.round(ancho - ch.right)).toBe(10);
  expect(Math.round(ch.left - cl.right)).toBe(8);
  expect(Math.abs(cl.bottom - ch.bottom)).toBeLessThanOrEqual(1);
  // 1.211.1 · las dos piezas, del mismo alto
  expect(Math.abs(cl.height - ch.height)).toBeLessThanOrEqual(1);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  // El libro, en miel; la acción entera y «título · XX%» debajo
  await expect(libro.locator(".plab-primary__icono")).toBeVisible();
  const icono = await caja(libro.locator(".plab-primary__icono"));
  // 1.211.1 · a 28 px en los dos anchos (2 px por cada píxel de su dibujo de 14)
  expect(icono.width).toBe(28);
  const accion = await libro
    .locator(".plab-primary__accion")
    .evaluate((el) => ({
      cabe: el.scrollWidth <= el.clientWidth,
      texto: el.textContent,
    }));
  expect(accion).toEqual({ cabe: true, texto: "Registrar lectura" });
  const pct = (await libro.locator(".plab-primary__pct").textContent()).trim();
  expect(pct.startsWith("·")).toBe(true);
  expect(pct.endsWith("%")).toBe(true);
  // 1.211.1 · la barra de lo leído: a todo el ancho bajo el libro y el texto, carril de 6 px, y el relleno verde del ancho del %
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
        el.parentElement
          .querySelector(".plab-primary__texto")
          .getBoundingClientRect().bottom,
      lleno: i.getBoundingClientRect().width / el.clientWidth,
      verde: getComputedStyle(i).backgroundColor,
    };
  });
  expect(mb.alto).toBe(6);
  expect(mb.radio).toBe("3px");
  expect(mb.debajo).toBe(true);
  expect(Math.abs(mb.lleno * 100 - lleva)).toBeLessThanOrEqual(2);
  expect(mb.verde).toBe("rgb(74, 107, 78)");
  // Estantería, Decorar y Menú en columnas iguales, con divisores entre ellas y los nombres sin tocar los bordes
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
  expect(columnas[0].ancho).toBe(columnas[1].ancho);
  expect(columnas[1].ancho).toBe(columnas[2].ancho);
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

  // De noche, los mismos tonos un poco apagados (tema de noche puesto a mano, solo para la captura)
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

  // Al pulsar «Registrar lectura», baja 2 px y la sombra se queda en 1; al soltar, se abre el registro como siempre
  const centro = await caja(libro);
  await page.mouse.move(
    centro.left + centro.width / 2,
    centro.top + centro.height / 2,
  );
  await page.mouse.down();
  await page.waitForTimeout(250);
  const pulsado = await libro.evaluate((el) => {
    const s = getComputedStyle(el);
    return { mover: s.transform, sombra: s.boxShadow };
  });
  expect(pulsado.mover).toBe("matrix(1, 0, 0, 1, 0, 2)");
  expect(pulsado.sombra).toContain("0px 1px 0px");
  await barra.screenshot({ path: join(dir, "7-pulsado.png") });
  await page.waitForTimeout(400);
  await page.mouse.up();
  await page.waitForTimeout(1200);
  await page.screenshot({ path: join(dir, "8-tras-pulsar.png") });
  expect(errores).toEqual([]);
});
