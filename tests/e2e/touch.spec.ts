import { expect, test } from '@playwright/test';
import { newGame, openNextLevel } from './helpers';

/** Vrais événements tactiles (projet « mobile », écran tactile émulé). */
test('toucher-toucher au doigt joue un coup', async ({ page }) => {
  await newGame(page);
  await openNextLevel(page);
  await page.waitForTimeout(250);
  const m = await page.evaluate(() => window.__kevphare.validMove());
  expect(m).not.toBeNull();
  await page.touchscreen.tap(m!.a.x, m!.a.y);
  await page.touchscreen.tap(m!.b.x, m!.b.y);
  await expect(page.getByTestId('moves')).toHaveText('14');
});

test('glisser au doigt joue un coup', async ({ page }) => {
  await newGame(page);
  await openNextLevel(page);
  await page.waitForTimeout(250);
  const m = await page.evaluate(() => window.__kevphare.validMove());
  expect(m).not.toBeNull();
  const cdp = await page.context().newCDPSession(page);
  const point = (x: number, y: number) => [{ x, y, id: 1 }];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: point(m!.a.x, m!.a.y) });
  for (let k = 1; k <= 4; k++) {
    const t = k / 4;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: point(m!.a.x + (m!.b.x - m!.a.x) * t, m!.a.y + (m!.b.y - m!.a.y) * t) });
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect(page.getByTestId('moves')).toHaveText('14');
});
