// 1.172 · Abrir a mano la caja de cartón de una pieza de miniatura, la caja 3D del piso (caja3d.js, CajaMiniatura.jsx), con los
// gestos de verdad sobre la escena: deslizar el cúter por la cinta, levantar las dos solapas, barrer la viruta y tirar del paquete
// hacia arriba. Dónde cae cada cosa en la pantalla lo da la escena (`__pisoLab().caja.puntos()`, en px de la ventana). Con
// `gestos: false`, cada paso con un toque (lo que hace solo). `alPaso(nombre)`, para sacar capturas.
import { expect } from '@playwright/test';

export const mesaDeLaCaja = (page) => page.getByRole('dialog', { name: 'Un paquete del taller de Olmo' });

const puntos = (page) => page.evaluate(() => window.__pisoLab?.()?.caja?.puntos?.() ?? null);

export async function abrirLaCaja(page, { gestos = true, alPaso = null, mesa: dialogo = null } = {}) {
  const mesa = dialogo ?? mesaDeLaCaja(page);
  await expect(mesa).toBeVisible({ timeout: 10000 });
  await alPaso?.('bajando');
  // La cámara baja hasta la caja
  await expect(mesa).toHaveAttribute('data-etapa', 'cinta', { timeout: 6000 });
  await page.waitForTimeout(300);
  await alPaso?.('cerrada');

  // 1 · La cinta: el cúter, de punta a punta
  let p = await puntos(page);
  const [a, b] = p.cinta;
  if (gestos) {
    await page.mouse.move(a.x, a.y);
    await page.mouse.down();
    for (let k = 1; k <= 20; k += 1) {
      await page.mouse.move(a.x + ((b.x - a.x) * k) / 20, a.y + ((b.y - a.y) * k) / 20, { steps: 2 });
      if (k === 9) await alPaso?.('cortando');
    }
    await page.mouse.up();
  } else await page.mouse.click(p.cuter.x, p.cuter.y);
  await expect(mesa).toHaveAttribute('data-etapa', 'solapas', { timeout: 6000 });
  await page.waitForTimeout(250);
  await alPaso?.('cortada');

  // 2 · Las solapas: la de atrás, arrastrándola; la de delante, con un toque
  p = await puntos(page);
  if (gestos) {
    await page.mouse.move(p.atras.x, p.atras.y);
    await page.mouse.down();
    await page.mouse.move(p.atras.x, p.atras.y - 40, { steps: 6 });
    await page.mouse.up();
  } else await page.mouse.click(p.atras.x, p.atras.y);
  await page.waitForTimeout(600);
  await alPaso?.('una-solapa');
  p = await puntos(page);
  await page.mouse.click(p.delante.x, p.delante.y);
  await expect(mesa).toHaveAttribute('data-etapa', 'viruta', { timeout: 6000 });
  await page.waitForTimeout(700);
  await alPaso?.('abierta');

  // 3 · La viruta: pasadas de lado a lado por la boca de la caja (o toques por toda ella)
  p = await puntos(page);
  const largo = Math.hypot(p.cinta[1].x - p.cinta[0].x, p.cinta[1].y - p.cinta[0].y);
  const filas = [0, -0.16, 0.16, -0.3, 0.3, -0.08, 0.08];
  for (let k = 0; k < 28 && (await mesa.getAttribute('data-etapa')) === 'viruta'; k += 1) {
    const y = p.viruta.y + filas[k % filas.length] * largo;
    const x0 = p.viruta.x - largo * 0.6;
    const x1 = p.viruta.x + largo * 0.6;
    if (gestos) {
      const ida = k % 2 === 0;
      await page.mouse.move(ida ? x0 : x1, y);
      await page.mouse.down();
      await page.mouse.move(ida ? x1 : x0, y, { steps: 14 });
      await page.mouse.up();
      if (k === 1) await alPaso?.('viruta');
    } else {
      for (const u of [0.15, 0.5, 0.85]) await page.mouse.click(x0 + (x1 - x0) * u, y);
    }
  }
  // Con movimiento reducido, el último toque en la viruta puede caer ya sobre el paquete y sacarlo
  await expect.poll(() => mesa.getAttribute('data-etapa'), { timeout: 6000 }).toMatch(/^(sacar|sacando|pieza)$/);
  const yaFuera = (await mesa.getAttribute('data-etapa')) !== 'sacar';
  if (!yaFuera) await page.waitForTimeout(700);
  await alPaso?.('paquete');

  // 4 · Sacar el paquete: tirar de él hacia arriba
  if (!yaFuera) {
    p = await puntos(page);
    if (gestos) {
      await page.mouse.move(p.paquete.x, p.paquete.y);
      await page.mouse.down();
      await page.mouse.move(p.paquete.x, p.paquete.y - 140, { steps: 10 });
      await page.mouse.up();
    } else await page.mouse.click(p.paquete.x, p.paquete.y);
  }
  await expect(mesa).toHaveAttribute('data-etapa', 'pieza', { timeout: 8000 });
  await page.waitForTimeout(1100);
  await alPaso?.('pieza');
  return mesa;
}

/** 1.192 · La pieza, ya en su sitio, se queda a la vista hasta «Seguir» (la vista de la pieza). */
export async function seguirTrasLaPieza(page) {
  const vista = page.locator('.caja-mini__capa--vista');
  await expect(vista).toBeVisible({ timeout: 6000 });
  await vista.getByRole('button', { name: 'Seguir' }).click();
  await expect(vista).toHaveCount(0);
}

/** 1.193 · Si Libo anuncia un paquete (un pedido, un regalo), «Luego»: la caja se queda esperando junto a la puerta. */
export async function luegoAlAnuncio(page, timeout = 8000) {
  const bocadillo = page.locator('.libo-bocadillo[data-anuncio="paquete"]');
  const sale = await bocadillo.waitFor({ timeout }).then(
    () => true,
    () => false,
  );
  if (sale) {
    await bocadillo.getByRole('button', { name: 'Luego' }).click();
    await expect(bocadillo).toHaveCount(0);
  }
}
