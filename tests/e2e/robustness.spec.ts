import { expect, test } from '@playwright/test';
import { newGame, openNextLevel, pageErrors } from './helpers';

test('pas de pause pendant le feu d’artifice : la victoire est bien enregistrée', async ({ page }) => {
  test.setTimeout(90_000);
  // Pas de ?fast (il couperait le bouquet final), mais sans les pulsations décoratives infinies
  // (bouton « Allumer » qui grossit en boucle) : comme un joueur qui a demandé moins de mouvement.
  // Sinon Playwright attend en vain que le bouton soit « stable » avant de cliquer.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await newGame(page, '', false);
  await expect(page.getByTestId('play-next')).toHaveCSS('animation-name', 'none');
  await openNextLevel(page);
  // Les coups ordinaires sont joués sans animation ; seul le coup qui finit la partie (simulé
  // d'avance sur une copie) garde les vraies animations, pour que la pause tombe pendant le bouquet.
  for (let guard = 0; guard < 40; guard++) {
    if (!(await page.evaluate(() => window.__kevphare.botMoveEnds()))) {
      await page.evaluate(() => {
        window.__kevphare.setSpeed(0);
        return window.__kevphare.botMove();
      });
      continue;
    }
    // Dernier coup à vitesse normale, lancé sans attendre la fin des animations, comme un joueur pressé.
    await page.evaluate(() => {
      window.__kevphare.setSpeed(1);
      void window.__kevphare.botMove();
    });
    await expect.poll(() => page.evaluate(() => window.__kevphare.level()?.status), { timeout: 15_000 }).not.toBe('playing');
    break;
  }
  expect(await page.evaluate(() => window.__kevphare.level()?.status)).not.toBe('playing');
  // La pause est tentée pendant les animations de fin, avant la fenêtre de résultat.
  await expect(page.locator('[data-testid^=result-]')).toHaveCount(0);
  await page.getByTestId('pause').click();
  await expect(page.getByTestId('pause-quit')).toHaveCount(0);
  await expect(page.locator('[data-testid^=result-]').first()).toBeVisible({ timeout: 20_000 });
  if (await page.getByTestId('result-win').count()) {
    const save = await page.evaluate(() => window.__kevphare.save());
    expect(save.levels['1']?.stars).toBeGreaterThan(0);
  }
  expect(pageErrors(page)).toEqual([]);
});

test('onglet caché : la boucle de rendu s’arrête, puis reprend', async ({ page }) => {
  await newGame(page);
  await openNextLevel(page);
  await expect.poll(() => page.evaluate(() => window.__kevphare.looping())).toBe(true);
  const setHidden = (hidden: boolean) =>
    page.evaluate((h) => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => h });
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (h ? 'hidden' : 'visible') });
      document.dispatchEvent(new Event('visibilitychange'));
    }, hidden);
  await setHidden(true);
  expect(await page.evaluate(() => window.__kevphare.looping())).toBe(false);
  await setHidden(false);
  expect(await page.evaluate(() => window.__kevphare.looping())).toBe(true);
  expect(await page.evaluate(() => window.__kevphare.botMove())).toBe(true);
});

test('sans localStorage (navigation privée stricte), le jeu démarre et se joue', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { configurable: true, get: () => { throw new DOMException('refusé', 'SecurityError'); } });
  });
  await newGame(page);
  await openNextLevel(page);
  expect(await page.evaluate(() => window.__kevphare.botMove())).toBe(true);
  expect(pageErrors(page)).toEqual([]);
});

test('stockage plein : le jeu continue et prévient le joueur', async ({ page }) => {
  await newGame(page);
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('plein', 'QuotaExceededError');
    };
  });
  await page.getByTestId('play-next').click();
  await page.getByTestId('intro-play').click();
  await expect(page.locator('.toast')).toContainText('Sauvegarde impossible');
  expect(await page.evaluate(() => window.__kevphare.botMove())).toBe(true);
  expect(pageErrors(page)).toEqual([]);
});

test('les illustrations se chargent à la demande : seulement le quartier affiché', async ({ page }) => {
  const art: string[] = [];
  page.on('request', (r) => {
    if (r.url().includes('/art/')) art.push(r.url());
  });
  await newGame(page);
  await page.waitForLoadState('networkidle');
  expect(art.some((u) => u.includes('quai'))).toBe(true);
  for (const later of ['maison_', 'village_', 'phare_']) expect(art.filter((u) => u.includes(later))).toEqual([]);
});
