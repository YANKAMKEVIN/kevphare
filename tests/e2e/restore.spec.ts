import { expect, test } from '@playwright/test';
import { botPlayLevel, newGame, skipDialogues } from './helpers';

test('pendant la révélation d’une rénovation, l’île ne répond pas : pas de niveau ouvert sous le dialogue', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await newGame(page, '', false);
  await page.getByTestId('play-next').click();
  await page.getByTestId('intro-play').click();
  await expect(page.locator('[data-screen=play]')).toBeVisible();
  await skipDialogues(page);
  await page.evaluate(() => window.__kevphare.setSpeed(0));
  expect(await botPlayLevel(page)).toBe('win');
  await page.getByTestId('result-next').click();
  await skipDialogues(page);
  await page.locator('.task.ready .task-btn').first().click();
  // Le joueur touche aussitôt « Niveau suivant », puis l'endroit du bouton « Allumer ».
  const next = await page.getByTestId('play-next').boundingBox();
  expect(next).not.toBeNull();
  await page.mouse.click(next!.x + next!.width / 2, next!.y + next!.height / 2);
  await page.waitForTimeout(150);
  expect(await page.locator('.modal:not(.out)').count(), 'aucune fenêtre ouverte pendant la révélation').toBe(0);
  await expect(page.getByTestId('dialogue')).toBeVisible();
  expect(await page.locator('.modal:not(.out)').count()).toBe(0);
  await skipDialogues(page);
  await expect(page.locator('#screen')).not.toHaveAttribute('inert', '');
  // Après la scène, l'île répond de nouveau.
  await page.getByTestId('play-next').click();
  await expect(page.getByTestId('intro-play')).toBeVisible();
});
