import { expect, test } from '@playwright/test';
import { botPlayLevel, newGame, skipDialogues } from './helpers';

/**
 * Parcours complet automatisé : les 36 niveaux joués par le bot à travers la vraie interface,
 * les 20 rénovations achetées, jusqu'à l'écran de fin. Puis rechargement : tout est sauvegardé.
 */
test('de l’écran titre jusqu’au phare rallumé', async ({ page }) => {
  test.setTimeout(15 * 60_000);
  await newGame(page);
  let levels = 0;
  let losses = 0;
  for (let step = 0; step < 300; step++) {
    if (await page.locator('[data-screen=ending]').count()) break;
    await skipDialogues(page);
    const ready = page.locator('.task.ready .task-btn');
    if (await ready.count()) {
      await ready.first().click();
      await skipDialogues(page);
      continue;
    }
    const play = page.getByTestId('play-next');
    if (await play.count()) {
      await play.click();
      await page.getByTestId('intro-play').click();
      let result = await botPlayLevel(page);
      while (result === 'lose') {
        losses++;
        expect(losses, 'trop de défaites du bot').toBeLessThan(20);
        await page.getByTestId('result-retry').click();
        result = await botPlayLevel(page);
      }
      levels++;
      await page.getByTestId('result-next').click();
      continue;
    }
    throw new Error(`Blocage : ni niveau ni rénovation disponible (étape ${step})`);
  }
  await expect(page.locator('[data-screen=ending]')).toBeVisible();
  expect(levels).toBe(36);
  const save = await page.evaluate(() => window.__kevphare.save());
  expect(Object.keys(save.levels)).toHaveLength(36);
  expect(save.tasks).toHaveLength(20);
  expect(save.seen).toContain('ending');

  await page.goto('/?fast');
  await expect(page.getByTestId('title-play')).toHaveText('Continuer');
  const again = await page.evaluate(() => window.__kevphare.save());
  expect(again.tasks).toHaveLength(20);
  expect((page as unknown as { __errors: string[] }).__errors).toEqual([]);
});
