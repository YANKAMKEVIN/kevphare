import { expect, test, type Page } from '@playwright/test';
import { newGame, openNextLevel } from './helpers';

/**
 * Plateau au repos : rien n'est redessiné, sauf les cases qui battent (objets spéciaux, indice),
 * et ces images partielles donnent exactement le même canvas qu'un dessin complet.
 * (Sur l'émulateur Android en rendu logiciel, tout redessiner pour un objet spécial faisait
 * tomber le jeu à 3 images/s.)
 */

const drawn = (page: Page) => page.evaluate(() => window.__kevphare.drawn()!);

/** Attend que plus aucune image complète ne soit dessinée pendant 400 ms (animations finies). */
async function settled(page: Page): Promise<number> {
  await expect(page.locator('[data-screen=play]')).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.__kevphare.busy())).toBe(false);
  let last = -1;
  await expect
    .poll(async () => {
      const f = (await drawn(page)).full;
      const same = f === last;
      last = f;
      return same;
    }, { intervals: [400] })
    .toBe(true);
  return last;
}

async function openLevel(page: Page, fast = true): Promise<void> {
  // Bouton « Allumer » qui pulse sans fin : jamais « stable » pour un clic (le plateau, lui, reste animé).
  if (!fast) await page.emulateMedia({ reducedMotion: 'reduce' });
  await newGame(page, '', fast);
  await openNextLevel(page);
}

test('au repos, sans objet spécial ni indice, le plateau n’est plus redessiné du tout', async ({ page }) => {
  await openLevel(page);
  await settled(page);
  const a = await drawn(page);
  await page.waitForTimeout(600);
  const b = await drawn(page);
  expect(b.full).toBe(a.full);
  expect(b.pulse).toBe(a.pulse);
  // La boucle d'images dort : la page ne demande plus aucune image, mais reste en service.
  expect(await page.evaluate(() => window.__kevphare.ticking())).toBe(false);
  expect(await page.evaluate(() => window.__kevphare.looping())).toBe(true);
  // Elle se réveille dès que quelque chose bat, et un coup se joue normalement.
  await page.evaluate(() => window.__kevphare.special(3, 3, 'bomb'));
  expect(await page.evaluate(() => window.__kevphare.ticking())).toBe(true);
  expect(await page.evaluate(() => window.__kevphare.botMove())).toBe(true);
});

test('boucle endormie : un coup joué au doigt l’anime en entier, puis elle se rendort', async ({ page }) => {
  await openLevel(page, false);
  await settled(page);
  await expect.poll(() => page.evaluate(() => window.__kevphare.ticking())).toBe(false);
  const f0 = (await drawn(page)).full;
  await page.evaluate(() => window.__kevphare.resetWork());
  const m = await page.evaluate(() => window.__kevphare.validMove());
  await page.mouse.click(m!.a.x, m!.a.y);
  await page.mouse.click(m!.b.x, m!.b.y);
  await expect(page.getByTestId('moves')).not.toHaveText('15');
  await settled(page);
  // Échange, disparition, chutes : de nombreuses images, pas une seule.
  expect((await drawn(page)).full - f0).toBeGreaterThan(10);
  // Travail du jeu par image pendant l'animation (mesure jugée aussi sur l'émulateur Android).
  const w = await page.evaluate(() => window.__kevphare.work());
  expect(w.frames).toBeGreaterThan(10);
  expect(w.p50).toBeLessThanOrEqual(16);
  expect(w.p95).toBeLessThanOrEqual(33);
  expect(await page.evaluate(() => window.__kevphare.pulseDiff())).toBe(0);
});

test('un objet spécial au repos : seule sa case est repeinte, et le canvas reste exact au pixel près', async ({ page }) => {
  await openLevel(page);
  await settled(page);
  expect(await page.evaluate(() => window.__kevphare.special(3, 3, 'bomb'))).toBe(true);
  const p0 = (await drawn(page)).pulse;
  await expect.poll(async () => (await drawn(page)).pulse).toBeGreaterThan(p0 + 10);
  const a = await drawn(page);
  await page.waitForTimeout(300);
  const b = await drawn(page);
  expect(b.full, 'aucune image complète au repos').toBe(a.full);
  expect(b.pulse).toBeGreaterThan(a.pulse);
  // Une case de 7 × 7 (marge comprise) : environ 3 % du canvas au lieu de 100 %.
  expect(b.share).toBeGreaterThan(0);
  expect(b.share).toBeLessThan(0.05);
  expect(await page.evaluate(() => window.__kevphare.pulseDiff())).toBe(0);
});

test('l’indice (après 6 s sans jouer) ne repeint que ses deux pièces, exactement', async ({ page }) => {
  await openLevel(page);
  await settled(page);
  const p0 = (await drawn(page)).pulse;
  await expect.poll(async () => (await drawn(page)).pulse, { timeout: 12_000 }).toBeGreaterThan(p0 + 10);
  const d = await drawn(page);
  expect(d.share).toBeGreaterThan(0);
  expect(d.share).toBeLessThan(0.08);
  expect(await page.evaluate(() => window.__kevphare.pulseDiff())).toBe(0);
});

test('après un coup animé (chutes, particules, secousse), la dernière image est complète et exacte', async ({ page }) => {
  await openLevel(page, false);
  await settled(page);
  await page.evaluate(() => window.__kevphare.special(2, 2, 'rocketH'));
  for (let i = 0; i < 2; i++) {
    expect(await page.evaluate(() => window.__kevphare.botMove())).toBe(true);
    await settled(page);
    expect(await page.evaluate(() => window.__kevphare.pulseDiff())).toBe(0);
  }
});

test.describe('densité de pixels fractionnaire', () => {
  test.use({ deviceScaleFactor: 1.5 });
  test('les cases repeintes tombent au pixel près (aucune trace de l’image précédente)', async ({ page }) => {
    await openLevel(page);
    await settled(page);
    await page.evaluate(() => {
      window.__kevphare.special(1, 1, 'phare');
      window.__kevphare.special(4, 2, 'rocketV');
    });
    const p0 = (await drawn(page)).pulse;
    await expect.poll(async () => (await drawn(page)).pulse).toBeGreaterThan(p0 + 10);
    expect(await page.evaluate(() => window.__kevphare.pulseDiff())).toBe(0);
  });
});

test('canvas rendu vide par le navigateur (contexte perdu puis rendu) : le plateau est redessiné en entier', async ({ page }) => {
  await openLevel(page);
  await settled(page);
  await page.evaluate(() => window.__kevphare.special(3, 3, 'bomb'));
  await settled(page);
  const blank = () =>
    page.evaluate(() => {
      const c = document.querySelector<HTMLCanvasElement>('canvas.board')!;
      const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
      let n = 0;
      for (let i = 3; i < d.length; i += 4) if (d[i] === 0) n++;
      return n / (d.length / 4);
    });
  const before = await blank();
  await page.evaluate(() => {
    const c = document.querySelector<HTMLCanvasElement>('canvas.board')!;
    c.getContext('2d')!.reset?.();
    c.getContext('2d')!.clearRect(0, 0, c.width, c.height);
    c.dispatchEvent(new Event('contextrestored'));
  });
  await settled(page);
  expect(await blank()).toBeCloseTo(before, 3);
  expect(await page.evaluate(() => window.__kevphare.pulseDiff())).toBe(0);
});

test('décor caché par une fenêtre : ses animations s’arrêtent, et reprennent à la fermeture', async ({ page }) => {
  // État des animations sans fin du décor de l'île (vagues, nuages, fumée, faisceaux...).
  const etats = () =>
    page.evaluate(() => {
      const anim = [...document.querySelectorAll('.scene *')].filter((e) => getComputedStyle(e).animationName !== 'none' && getComputedStyle(e).animationIterationCount === 'infinite');
      return { n: anim.length, paused: anim.filter((e) => getComputedStyle(e).animationPlayState === 'paused').length };
    });
  await newGame(page, '', false);
  const libre = await etats();
  expect(libre.n).toBeGreaterThan(3);
  expect(libre.paused).toBe(0);
  // « Allumer » pulse sans fin : jamais « stable » pour un clic normal.
  await page.getByTestId('play-next').click({ force: true });
  await expect(page.getByTestId('intro-play')).toBeVisible();
  expect(await etats()).toEqual({ n: libre.n, paused: libre.n });
  await page.getByTestId('intro-back').click();
  await expect(page.locator('.modal')).toHaveCount(0);
  expect(await etats()).toEqual({ n: libre.n, paused: 0 });
});
