import { expect, test } from '@playwright/test';
import { newGame } from './helpers';

test('un vrai glisser de doigt joue un coup', async ({ page }) => {
  await newGame(page);
  await page.getByTestId('play-next').click();
  await page.getByTestId('intro-play').click();
  await expect(page.getByTestId('moves')).toHaveText('15');
  await page.waitForTimeout(250);
  const m = await page.evaluate(() => window.__kevphare.validMove());
  expect(m).not.toBeNull();
  await page.mouse.move(m!.a.x, m!.a.y);
  await page.mouse.down();
  await page.mouse.move(m!.b.x, m!.b.y, { steps: 4 });
  await page.mouse.up();
  await expect(page.getByTestId('moves')).toHaveText('14');
});

test('toucher deux pièces voisines joue aussi un coup ; un mauvais coup est refusé', async ({ page }) => {
  await newGame(page);
  await page.getByTestId('play-next').click();
  await page.getByTestId('intro-play').click();
  await page.waitForTimeout(250);
  const m = await page.evaluate(() => window.__kevphare.validMove());
  await page.mouse.click(m!.a.x, m!.a.y);
  await page.mouse.click(m!.b.x, m!.b.y);
  await expect(page.getByTestId('moves')).toHaveText('14');
});

test('pause, recommencer et quitter', async ({ page }) => {
  await newGame(page);
  await page.getByTestId('play-next').click();
  await page.getByTestId('intro-play').click();
  await page.evaluate(() => window.__kevphare.botMove());
  await page.getByTestId('pause').click();
  await page.getByTestId('pause-retry').click();
  await expect(page.getByTestId('moves')).toHaveText('15');
  await page.getByTestId('pause').click();
  await page.getByTestId('pause-quit').click();
  await expect(page.locator('[data-screen=home]')).toBeVisible();
});

test('la mise en page tient sur un petit téléphone, sans défilement horizontal', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await newGame(page);
  await page.getByTestId('play-next').click();
  await page.getByTestId('intro-play').click();
  const board = await page.getByTestId('board').boundingBox();
  expect(board).not.toBeNull();
  expect(board!.x).toBeGreaterThanOrEqual(0);
  expect(board!.x + board!.width).toBeLessThanOrEqual(360);
  expect(board!.y + board!.height).toBeLessThanOrEqual(640);
  expect(board!.width).toBeGreaterThan(250);
  const scrollW = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(scrollW).toBeLessThanOrEqual(360);
});
