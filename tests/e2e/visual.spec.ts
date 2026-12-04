import { expect, test } from '@playwright/test';

/**
 * Comparaison pixel à pixel du plateau peint (canvas seul : aucune police n'intervient,
 * contrairement aux écrans en HTML). Graine fixe, animations coupées, plateau au repos.
 * Image de référence dans tests/e2e/visual.spec.ts-snapshots/ ; après un changement VOULU du
 * dessin : `npx playwright test visual --update-snapshots`, puis relire l'image.
 */
test('le plateau du niveau 1 est dessiné comme l’image de référence', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  // Premier lancement : « Allumer » ouvre le niveau 1 (même plateau que l'image de référence).
  // La main fantôme est masquée : l'image ne compare que le plateau peint.
  await page.goto('/?reset&fast&seed=4242');
  await page.addStyleTag({ content: '.coach { display: none !important; }' });
  await page.getByTestId('title-play').click();
  const board = page.getByTestId('board');
  await expect(board).toBeVisible();
  // Taille du plateau imposée par la fenêtre : on attend qu'elle soit stable (ResizeObserver).
  await expect.poll(async () => (await board.boundingBox())?.width ?? 0).toBeGreaterThan(200);
  await page.waitForTimeout(200);
  await expect(board).toHaveScreenshot('plateau-niveau-1.png', { animations: 'disabled', maxDiffPixelRatio: 0.01, threshold: 0.2 });
});
