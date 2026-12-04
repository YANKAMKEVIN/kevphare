import { expect, type Page, test } from '@playwright/test';
import { newGame } from './helpers';

/** Description courte de l'élément qui a le focus. */
const focused = (page: Page) => page.evaluate(() => document.activeElement?.getAttribute('data-testid') ?? document.activeElement?.tagName ?? '');
const focusInside = (page: Page, sel: string) => page.evaluate((s) => !!document.activeElement?.closest(s), sel);

/** Amène le curseur clavier sur une case (les flèches le déplacent d'une case à la fois). */
async function cursorTo(page: Page, to: { x: number; y: number }): Promise<void> {
  for (let guard = 0; guard < 30; guard++) {
    const c = await page.evaluate(() => window.__kevphare.cursor());
    expect(c).not.toBeNull();
    if (c!.x === to.x && c!.y === to.y) return;
    await page.keyboard.press(c!.x < to.x ? 'ArrowRight' : c!.x > to.x ? 'ArrowLeft' : c!.y < to.y ? 'ArrowDown' : 'ArrowUp');
  }
  throw new Error('curseur bloqué');
}

test('une partie entière au clavier : titre, dialogue lu réplique par réplique, île, intro, coup joué', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/?reset&fast&seed=4242');
  // Rien n'est entouré au chargement ; le premier Tab mène à « Allumer ».
  expect(await focused(page)).toBe('BODY');
  await page.keyboard.press('Tab');
  await expect(page.getByTestId('title-play')).toBeFocused();
  await page.keyboard.press('Enter');
  // Premier lancement : le plateau du niveau 1 reçoit le focus ; Échap puis « Quitter » mènent à l'île.
  await expect(page.getByTestId('board')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('pause-resume')).toBeFocused();
  await page.getByTestId('pause-quit').focus();
  await page.keyboard.press('Enter');
  // Le dialogue reçoit le focus et se lit à l'Entrée, sans passer l'histoire.
  await expect(page.getByTestId('dlg-box')).toBeFocused();
  const first = await page.locator('.dlg-text').textContent();
  await page.keyboard.press('Enter');
  await expect(page.locator('.dlg-text')).not.toHaveText(first ?? '');
  for (let i = 0; i < 20 && (await page.getByTestId('dialogue').count()); i++) await page.keyboard.press('Space');
  await expect(page.getByTestId('dialogue')).toHaveCount(0);
  await expect(page.getByTestId('play-next')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('intro-play')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('board')).toBeFocused();
  await expect.poll(() => page.evaluate(() => window.__kevphare.cursor())).not.toBeNull();
  const m = await page.evaluate(() => window.__kevphare.validCells());
  await cursorTo(page, m!.a);
  await page.keyboard.press('Enter');
  const dx = m!.b.x - m!.a.x;
  await page.keyboard.press(dx > 0 ? 'ArrowRight' : dx < 0 ? 'ArrowLeft' : m!.b.y > m!.a.y ? 'ArrowDown' : 'ArrowUp');
  await expect(page.getByTestId('moves')).toHaveText('14');
  expect(errors).toEqual([]);
});

test('Échap : retour depuis l’intro, pause depuis le plateau, reprise avec le focus rendu au plateau', async ({ page }) => {
  await newGame(page);
  await page.getByTestId('play-next').focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('intro-play')).toHaveCount(0);
  await expect(page.getByTestId('play-next')).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('board')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('pause-resume')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('pause-resume')).toHaveCount(0);
  await expect(page.getByTestId('board')).toBeFocused();
  await page.keyboard.press('p');
  await expect(page.getByTestId('pause-resume')).toBeVisible();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter'); // Recommencer
  await expect(page.getByTestId('moves')).toHaveText('15');
  await expect(page.getByTestId('board')).toBeFocused();
});

test('les fenêtres gardent le focus : Tab ne sort jamais vers l’écran derrière, Échap ferme', async ({ page }) => {
  await newGame(page);
  for (const [open, card] of [
    ['open-levels', '.levels-card'],
    ['open-settings', '.settings-card'],
  ] as const) {
    await page.getByTestId(open).focus();
    await page.keyboard.press('Enter');
    await expect(page.locator(card)).toBeVisible();
    expect(await focusInside(page, card)).toBe(true);
    for (let i = 0; i < 45; i++) {
      await page.keyboard.press('Tab');
      // Le focus peut passer par la barre du navigateur, jamais par l'île derrière la fenêtre.
      expect(await focusInside(page, '#screen')).toBe(false);
    }
    await expect(page.locator('#screen')).toHaveAttribute('inert', '');
    await page.keyboard.press('Escape');
    await expect(page.locator(card)).toHaveCount(0);
    await expect(page.getByTestId(open)).toBeFocused();
    await expect(page.locator('#screen')).not.toHaveAttribute('inert', '');
  }
  // La carte des niveaux s'ouvre sur le dernier niveau ouvert.
  await page.getByTestId('open-levels').click();
  expect(await focused(page)).toBe('lvl-1');
});

test('pendant un dialogue, l’île derrière est hors d’atteinte (pas de niveau ouvert par-dessus l’histoire)', async ({ page }) => {
  await page.goto('/?reset&fast&seed=4242');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  // Premier lancement : niveau 1 ouvert ; on le quitte pour arriver sur l'île et son dialogue.
  await expect(page.getByTestId('board')).toBeFocused();
  await page.keyboard.press('Escape');
  await page.getByTestId('pause-quit').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('dlg-box')).toBeFocused();
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Tab');
    expect(await focusInside(page, '#screen')).toBe(false);
  }
  await page.getByTestId('dlg-skip').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('dialogue')).toHaveCount(0);
  await expect(page.getByTestId('intro-play')).toHaveCount(0);
  expect(await focusInside(page, '#screen')).toBe(true);
});

test('au doigt ou à la souris, aucun curseur clavier ne s’affiche', async ({ page }) => {
  await newGame(page);
  await page.getByTestId('play-next').click();
  await page.getByTestId('intro-play').click();
  await page.waitForTimeout(150);
  const m = await page.evaluate(() => window.__kevphare.validMove());
  await page.mouse.click(m!.a.x, m!.a.y);
  expect(await page.evaluate(() => window.__kevphare.cursor())).toBeNull();
  await page.mouse.click(m!.b.x, m!.b.y);
  await expect(page.getByTestId('moves')).toHaveText('14');
  expect(await page.evaluate(() => window.__kevphare.cursor())).toBeNull();
});
