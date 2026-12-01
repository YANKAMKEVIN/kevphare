import { devices, expect, test } from '@playwright/test';
import { newGame } from './helpers';

// Téléphone couché : 360 px de haut seulement. Avant, « Réglages » du titre et « Quitter le niveau »
// de la pause sortaient de l'écran sans défilement possible, et le plateau était réduit à 185 px.
test.use({ ...devices['Pixel 7 landscape'], deviceScaleFactor: 1 });

test('téléphone couché : tous les boutons sont atteignables et le plateau garde une bonne taille', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const h = page.viewportSize()!.height;
  const inView = async (testid: string) => {
    const b = await page.getByTestId(testid).boundingBox();
    expect(b, testid).not.toBeNull();
    expect(b!.y, `${testid} en haut`).toBeGreaterThanOrEqual(0);
    expect(b!.y + b!.height, `${testid} en bas`).toBeLessThanOrEqual(h);
  };
  await page.goto('/?reset&fast&seed=4242');
  await inView('title-play');
  await inView('title-settings');
  await page.getByTestId('title-settings').tap();
  await page.getByTestId('settings-close').tap();
  await newGame(page);
  await inView('play-next');
  await inView('open-levels');
  // Les rénovations restent lisibles à côté du décor.
  const panel = await page.locator('.panel').boundingBox();
  expect(panel!.height).toBeGreaterThan(150);
  await page.getByTestId('open-levels').tap();
  await page.getByTestId('levels-close').tap();
  await expect(page.locator('.levels-card')).toHaveCount(0);
  await page.getByTestId('play-next').tap();
  await page.getByTestId('intro-play').tap();
  // Le plateau prend sa taille à l'image suivante : on l'attend au lieu de le mesurer trop tôt.
  await expect.poll(async () => (await page.getByTestId('board').boundingBox())?.height ?? 0).toBeGreaterThan(300);
  const board = await page.getByTestId('board').boundingBox();
  expect(board!.y + board!.height).toBeLessThanOrEqual(h);
  await page.getByTestId('pause').tap();
  // La fenêtre de pause dépasse la hauteur de l'écran : elle défile jusqu'à « Quitter le niveau ».
  await page.getByTestId('pause-quit').tap();
  await expect(page.locator('[data-screen=home]')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
  expect(errors).toEqual([]);
});
