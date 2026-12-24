// 1.295.1 (SPEC §295.1): el límite de ampliación del viewport, solo en iPhone y iPad.
import { test, expect } from '@playwright/test';

const SAFARI = 'AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
const CASOS = [
  ['iPhone', `Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) ${SAFARI}`, 5, true],
  ['iPad', `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ${SAFARI}`, 5, true],
  ['Mac', `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ${SAFARI}`, 0, false],
  ['Android', 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36', 5, false],
];

for (const [nombre, userAgent, dedos, limita] of CASOS) {
  test.describe(nombre, () => {
    test.use({ userAgent });
    test(`viewport en ${nombre}`, async ({ page }) => {
      await page.addInitScript((n) => Object.defineProperty(navigator, 'maxTouchPoints', { get: () => n }), dedos);
      await page.goto('/', { waitUntil: 'domcontentloaded' });
      const viewport = await page.locator('meta[name="viewport"]').getAttribute('content');
      expect(viewport).toContain('width=device-width, initial-scale=1, viewport-fit=cover');
      expect(viewport.includes('maximum-scale=1')).toBe(limita);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    });
  });
}
