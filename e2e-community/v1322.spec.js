import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { abrirCasa } from './v190-apoyo';
test.use({ video: 'off' });
test('Tu rincón, luz, teclado y agenda', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await abrirCasa(page, {
    init: () =>
      localStorage.setItem(
        'bookshelf:v1',
        JSON.stringify({
          version: 6,
          books: [{ id: 'uno', title: 'El faro de abril', author: 'Alba Lago', pageCount: 300, currentPage: 130, status: 'reading', quotes: [] }],
          settings: { onboardingDone: true, currentBookId: 'uno' },
          progress: { readingLog: [] },
        }),
      ),
  });
  const dir = 'qa-report/v1322-app';
  mkdirSync(dir, { recursive: true });
  const foto = async (name) => {
    await page.waitForTimeout(420);
    await page.screenshot({ path: dir + '/' + name + '-' + page.viewportSize().width + '.png' });
  };
  const menu = page.getByRole('button', { name: 'Menú de accesos' }).first();
  const box = page.locator('.rincon322 .cajon');
  await menu.click();
  await foto('menu');
  expect(await box.locator('.billete304').evaluate((b) => getComputedStyle(b).backgroundImage)).toContain('puerto.webp');
  expect(await box.evaluate((b) => getComputedStyle(b).animationName)).toBe('sube322');
  await expect(box.locator('.badge').first()).toHaveCSS('animation-name', 'marca322');
  await expect(box).toBeVisible();
  expect(await box.evaluate((b) => [b.scrollWidth - b.clientWidth, b.scrollHeight - b.clientHeight])).toEqual([0, 0]);
  const size = page.viewportSize();
  if (size.width === 360) {
    await page.setViewportSize({ width: 320, height: 640 });
    await foto('menu');
    expect(
      await box.locator('h1').evaluate((h) => {
        const r = h.getBoundingClientRect();
        return document.elementFromPoint(r.left + 10, r.top + 10) === h;
      }),
    ).toBe(true);
    expect(await box.evaluate((b) => [b.scrollWidth - b.clientWidth, b.scrollHeight - b.clientHeight])).toEqual([0, 0]);
    await page.setViewportSize(size);
  }
  await box.getByText('Luz', { exact: true }).click();
  await foto('luz');
  await expect(box.locator('[aria-pressed=true]')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(box.locator('.abre')).toBeFocused();
  await box.getByText('Luz', { exact: true }).click();
  await box.getByText('Noche', { exact: true }).click();
  await expect(box).toBeHidden();
  await expect.poll(() => page.evaluate(() => window.__pisoLab().debug().hora)).toBe('noche');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.keyboard.press('m');
  await expect(box).toBeVisible();
  expect(await box.evaluate((b) => getComputedStyle(b).animationName)).toBe('none');
  await page.keyboard.press('Escape');
  await expect(menu).toBeFocused();
  await expect(box).toBeHidden();
  await menu.click();
  await box.getByText('Mi semana').click();
  await foto('semana');
  await expect(page.getByText(/Sin metas para este día/i).first()).toBeVisible();
  expect(errors).toEqual([]);
});

test('Mi diario desde el menú sin lecturas', async ({ page }) => {
  await abrirCasa(page);
  await page.getByRole('button', { name: 'Menú de accesos' }).first().click();
  await page.locator('.rincon322').getByText('Mi diario').click();
  await expect(page.locator('.pcd-today')).toBeVisible();
});
