import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { abrirCasa } from './v190-apoyo';
test('Diario por tandas, retorno al editor y exportación completa', async ({ page }) => {
  await page.addInitScript((count) => {
    const books = Array.from({ length: count }, (_, i) => ({
      id: String(i),
      title: i === 0 ? 'El faro de abril' : 'Isla ' + String(i).padStart(4, '0'),
      author: 'Alba Lago',
      cover: '',
      pageCount: 248,
      status: i === 0 ? 'reading' : 'want',
      currentPage: i === 0 ? 90 : 0,
      quotes: [
        {
          id: 'q' + i,
          text: 'Al otro lado de la ventana ' + i + ' el puerto brillaba con las primeras luces de la tarde.',
          page: 50,
          createdAt: '2026-04-04T12:00:00Z',
          color: i % 2 ? 'yellow' : 'pink',
        },
      ],
    }));

    localStorage.setItem('bookshelf:v1', JSON.stringify({ version: 8, settings: { onboardingDone: true }, books }));
  }, 65);
  await abrirCasa(page);
  const click = (name) => page.getByRole('button', { name, exact: true }).first().click();
  await click('Menú de accesos');
  await click('Ordenador');
  await click('Mi diario');
  await page.getByRole('tab', { name: 'Notas y citas' }).click();
  const entries = page.locator('.pcd-entrada'),
    more = page.getByRole('button', { name: /Mostrar más/ });
  await expect(entries).toHaveCount(30);
  await click('Exportar');
  const dialog = page.locator('dialog.nx');
  await expect(dialog).toBeVisible();
  await expect(page.locator('.nx-print')).toHaveCount(0);
  await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
  await expect(page.locator('.nx-print article')).toHaveCount(65);
  await expect(page.locator('.nx-print')).toContainText('ventana 64 el');
  await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
  await expect(page.locator('.nx-print')).toHaveCount(0);
  await dialog.getByRole('button', { name: 'Texto', exact: true }).click();
  const download = page.waitForEvent('download');
  await dialog.locator('.primary').click();
  const text = fs.readFileSync(await (await download).path(), 'utf8');
  expect(text.match(/ventana \d+ el/g)).toHaveLength(65);
  await click('Cerrar exportación');
  await more.click();
  await expect(entries.nth(30)).toBeFocused();
  await more.click();
  await expect(entries).toHaveCount(65);
  await entries.last().click();
  await page.locator('.pcd-editor__volver').click();
  await expect(entries.last()).toBeFocused();
  await expect(entries.last()).toBeInViewport();
  const search = page.locator('.pcd-cuaderno input[type=search]');
  await search.fill('ventana 64 el');
  await expect(entries).toHaveCount(1);
  await expect(entries.first()).toContainText('Isla 0064');
  await search.clear();
  await expect(entries).toHaveCount(30);
});
