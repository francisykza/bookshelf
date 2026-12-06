// 1.215 · Pulido del piso y la estantería (Francisco, 6-12-2026): la tarjeta del libro elegido en la balda, 18 px por encima de
// la fila de abajo; los carteles flotantes (la hucha y los demás), nunca bajo «Al edificio» ni el mapa; en «Mi lectura», el % una
// sola vez (arriba) y las páginas debajo de la barra, más los atajos +5, +10 y +25; y Libo con sus monedas, 4 px por encima del
// borde de la cápsula de la derecha. Supabase simulado; no sustituye a un móvil real.
import { expect, test } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { createMockSupabase } from "./mockSupabase";

const ANA = {
  id: "11111111-1111-4111-8111-111111111111",
  email: "ana@ejemplo.test",
};
const ITEMS = [
  { uid: 1, id: "sillon", x: 4, y: 6, rot: 2, tono: 1 },
  { uid: 2, id: "mesa-baja", x: 4, y: 4, rot: 0, tono: 0 },
  { uid: 3, id: "estanteria", x: 6, y: 0, rot: 0, tono: 0 },
  { uid: 4, id: "escritorio", x: 0, y: 3, rot: 3, tono: 0 },
  { uid: 5, id: "ventana", pared: "fondo", a: 2, tono: 0 },
];
const DIR = join("qa-report", "v1215-pulido");

test.use({ video: "on", serviceWorkers: "block" });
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

async function entrar(page) {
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
  mock.db.pisos.push({
    user_id: ANA.id,
    layout: { v: 1, pared: "yeso", suelo: "tablas", items: ITEMS },
  });
  mock.db.piso_cuentas = {
    [ANA.id]: {
      inicio_elegido: true,
      tickets: 4696,
      sin_raro: 0,
      obras: 0,
      reformas: 0,
      hucha: 300,
    },
  };
  mock.db.piso_inventario = {
    [ANA.id]: {
      sillon: 1,
      "mesa-baja": 1,
      estanteria: 1,
      escritorio: 1,
      ventana: 1,
    },
  };
  await mock.attach(page, ANA);
  await page.goto("/?inicio=habitacion");
  await expect(page.locator(".plab-stage[data-ready]")).toBeVisible({
    timeout: 30000,
  });
  await page.waitForTimeout(1500);
}
const caja = (loc) => loc.evaluate((el) => el.getBoundingClientRect().toJSON());
const corta = (a, b) =>
  a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

test("el piso: Libo y sus monedas, más arriba, y los carteles fuera de los botones de arriba", async ({
  page,
}, info) => {
  test.setTimeout(120000);
  const errores = [];
  page.on("pageerror", (e) => errores.push(String(e)));
  await entrar(page);
  const dir = join(DIR, info.project.name);

  // Libo y la moneda, 4 px por encima de la cápsula de Estantería, Decorar y Menú
  const herramientas = await caja(page.locator(".plab-tools"));
  const rincon = await caja(page.locator(".libo-rincon"));
  expect(Math.round(herramientas.top - rincon.bottom)).toBe(4);
  const moneda = page.locator(".libo-rincon .libo-saldo");
  await expect(moneda).toBeVisible();
  expect((await caja(moneda)).bottom).toBeLessThanOrEqual(herramientas.top);
  const ancho = page.viewportSize().width;
  await page.screenshot({
    path: join(dir, "01-libo-y-monedas.png"),
    clip: {
      x: 0,
      y: rincon.top - 16,
      width: ancho,
      height: herramientas.bottom + 16 - (rincon.top - 16),
    },
  });

  // La hucha, con su cartel: giramos hasta tenerla a la izquierda, bajo «Al edificio» y el mapa
  const cartel = page.locator(".hcp-cartel").first();
  await expect(cartel).toBeVisible({ timeout: 15000 });
  const s = page.viewportSize();
  await page.mouse.move(s.width / 2, s.height / 2);
  await page.mouse.down();
  await page.mouse.move(s.width / 2 - 120, s.height / 2, { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(1000);
  const botones = [
    await caja(page.locator(".plab-bar > .lt-volver")),
    await caja(page.locator(".plab-bar > .plab-bar__mapa")),
  ];
  const c = await caja(cartel);
  const tapado = await cartel.evaluate((el) => el.hasAttribute("data-tapado"));
  if (!tapado) {
    // A la vista: empieza por debajo de los 110 px y no toca ningún botón de arriba
    expect(c.top).toBeGreaterThanOrEqual(110 - 1);
    for (const b of botones) expect(corta(c, b)).toBe(false);
  } else {
    await expect(cartel).toHaveCSS("opacity", "0");
  }
  await page.screenshot({
    path: join(dir, "02-la-hucha-bajo-los-botones.png"),
  });
  expect(errores).toEqual([]);
});

test("Mi lectura: el % arriba, las páginas debajo y los atajos +5, +10 y +25", async ({
  page,
}, info) => {
  test.setTimeout(120000);
  await entrar(page);
  const dir = join(DIR, info.project.name);
  await page.locator(".plab-primary").click();
  const hoja = page.locator(".log-sheet");
  await expect(hoja).toBeVisible();
  const vista = hoja
    .locator(".reading-form__preview--room")
    .locator("visible=true");
  const pct = vista.locator(".reading-form__pct");
  const pags = vista.locator(".reading-form__summary");
  // formatPercent separa la cifra y el % con un espacio que no se parte
  await expect(pct).toHaveText(/^\d+(,\d)?\s%\sleído$/);
  await expect(pags).toHaveText(/^Pág\. \d+ de \d+$/);
  // Una sola vez el porcentaje (sin «completado») y en orden: %, barra, páginas
  await expect(vista).not.toContainText("completado");
  const orden = await vista.evaluate((el) =>
    [...el.children].map((n) => n.className.split(" ")[0]),
  );
  expect(orden.slice(0, 3)).toEqual([
    "reading-form__pct",
    "pp-progress",
    "reading-form__summary",
  ]);
  const [, actual, total] = /Pág\. (\d+) de (\d+)/
    .exec(await pags.textContent())
    .map(Number);
  await page.screenshot({ path: join(dir, "03-mi-lectura.png") });

  // Los atajos: +5, +10 y +25 suman páginas a «He leído»
  const atajos = hoja
    .getByRole("group", { name: "Sumar páginas de un toque" })
    .locator("visible=true");
  await expect(atajos.getByRole("button")).toHaveText(["+5", "+10", "+25"]);
  for (const b of await atajos.getByRole("button").all()) {
    const r = await caja(b);
    expect(r.height).toBeGreaterThanOrEqual(44);
  }
  const campo = hoja
    .locator(".reading-form__input input")
    .locator("visible=true");
  await atajos.getByRole("button", { name: "Sumar 10 páginas" }).click();
  await expect(campo).toHaveValue("10");
  await atajos.getByRole("button", { name: "Sumar 25 páginas" }).click();
  await expect(campo).toHaveValue("35");
  await atajos.getByRole("button", { name: "Sumar 5 páginas" }).click();
  await expect(campo).toHaveValue("40");
  await expect(pags).toHaveText(
    `Llegarás a la página ${actual + 40} de ${total}`,
  );
  await expect(pct).toHaveText(/\s%\sleído$/);
  await page.screenshot({ path: join(dir, "04-mi-lectura-con-atajos.png") });

  // Con «Página», parten de la página en la que vas; con «%», no hay atajos de páginas
  await hoja.getByRole("radio", { name: "Página" }).click();
  await campo.fill("");
  await atajos.getByRole("button", { name: "Sumar 5 páginas" }).click();
  await expect(campo).toHaveValue(String(actual + 5));
  await hoja.getByRole("radio", { name: "Porcentaje %" }).click();
  await expect(
    hoja
      .getByRole("group", { name: "Sumar páginas de un toque" })
      .locator("visible=true"),
  ).toHaveCount(0);
});

test("la estantería: la tarjeta del libro elegido, siempre por encima de la fila de abajo", async ({
  page,
}, info) => {
  test.setTimeout(120000);
  await entrar(page);
  const dir = join(DIR, info.project.name);
  await page.getByRole("button", { name: "Ver tu estantería" }).click();
  await page.waitForTimeout(2500);
  await page.locator(".plab-spot").first().click();
  const tarjeta = page.locator(".plab-pick");
  await expect(tarjeta).toBeVisible();
  await page.waitForTimeout(400);
  const t = await caja(tarjeta);
  const piezas = [
    await caja(page.locator(".plab-primary")),
    await caja(page.locator(".plab-tools")),
  ];
  const fila = Math.min(...piezas.map((p) => p.top));
  // Entre 16 y 20 px de aire por encima de la fila de abajo, entera y sin tocar ninguna pieza
  expect(fila - t.bottom).toBeGreaterThanOrEqual(16);
  expect(fila - t.bottom).toBeLessThanOrEqual(20);
  for (const p of piezas) expect(corta(t, p)).toBe(false);
  await expect(
    tarjeta.getByRole("button", { name: "Abrir ficha" }),
  ).toBeInViewport({ ratio: 1 });
  await page.screenshot({ path: join(dir, "05-estanteria-libro-elegido.png") });
});
