import { expect, test } from '@playwright/test';
import { botPlayLevel, newGame, skipDialogues } from './helpers';

test('la progression survit à un rechargement et à une sauvegarde corrompue', async ({ page }) => {
  await newGame(page);
  await page.getByTestId('play-next').click();
  await page.getByTestId('intro-play').click();
  expect(await botPlayLevel(page)).toBe('win');
  await page.getByTestId('result-next').click();
  await page.locator('.task.ready .task-btn').first().click();
  await skipDialogues(page);

  await page.goto('/?fast');
  await expect(page.getByTestId('title-play')).toHaveText('Rallumer');
  let save = await page.evaluate(() => window.__kevphare.save());
  expect(save.tasks).toEqual(['ponton']);

  // Le principal est corrompu : le jeu repart du secours (état précédent valide) au lieu de tout perdre.
  await page.evaluate(() => localStorage.setItem('kevphare.save', '{"v":2,"sum":1,"data":{}}'));
  await page.goto('/?fast');
  save = await page.evaluate(() => window.__kevphare.save());
  expect(Object.keys(save.levels)).toContain('1');

  // Tout est illisible : nouvelle partie propre, pas d'écran blanc.
  await page.evaluate(() => {
    localStorage.setItem('kevphare.save', 'x');
    localStorage.setItem('kevphare.save.bak', 'y');
  });
  await page.goto('/?fast');
  await expect(page.getByTestId('title-play')).toHaveText('Allumer');
});
