import { expect, test } from '@playwright/test';
import { newGame } from './helpers';

/**
 * Comparaison pixel à pixel du plateau peint (canvas seul : aucune police n'intervient,
 * contrairement aux écrans en HTML). Graine fixe, animations coupées, plateau au repos.
 * Image de référence dans tests/e2e/visual.spec.ts-snapshots/ ; après un changement VOULU du
 * dessin : `npx playwright test visual --update-snapshots`, puis relire l'image.
 */
test('le plateau du niveau 1 est dessiné comme l’image de référence', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await newGame(page);
  await page.getByTestId('play-next').click();
  await page.getByTestId('intro-play').click();
  const board = page.getByTestId('board');
  await expect(board).toBeVisible();
  // Taille du plateau imposée par la fenêtre : on attend qu'elle soit stable (ResizeObserver).
  await expect.poll(async () => (await board.boundingBox())?.width ?? 0).toBeGreaterThan(200);
  await page.waitForTimeout(200);
  await expect(board).toHaveScreenshot('plateau-niveau-1.png', { animations: 'disabled', maxDiffPixelRatio: 0.01, threshold: 0.2 });
});
