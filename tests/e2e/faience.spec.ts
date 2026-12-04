import { expect, type Page, test } from '@playwright/test';
import { newGame } from './helpers';

/**
 * Identité « Faïence de bord de mer » : lettrage Lilita One embarqué, verbe du jeu, faisceau qui
 * balaie le menu (et s'arrête quand il le faut), aucun bouton en pastille, rien qui déborde.
 */

const box = async (page: Page, sel: string) => {
  const b = await page.locator(sel).first().boundingBox();
  expect(b, sel).not.toBeNull();
  return b!;
};

const beam = (page: Page) =>
  page.evaluate(() => {
    const el = document.querySelector('[data-testid=faisceau]');
    const a = el?.getAnimations()[0] as CSSAnimation | undefined;
    return { nom: a?.animationName ?? null, etat: a?.playState ?? null, transform: el ? getComputedStyle(el).transform : '' };
  });

test('écran titre : plaque de rue en Lilita One, verbe « Allumer », police servie par le jeu', async ({ page }) => {
  const externes: string[] = [];
  page.on('request', (r) => {
    if (!r.url().startsWith('http://localhost')) externes.push(r.url());
  });
  await page.goto('/?reset&fast&seed=4242');
  await expect(page.getByTestId('title-play')).toHaveText('Allumer');
  await page.evaluate(() => document.fonts.load('400 40px "Lilita One"', 'Île Lumière'));
  expect(await page.evaluate(() => document.fonts.check('400 40px "Lilita One"', 'Île Lumière'))).toBe(true);
  const h1 = page.getByRole('heading', { level: 1, name: 'Île Lumière' });
  await expect(h1).toHaveClass(/plaque-rue/);
  expect(await h1.evaluate((e) => getComputedStyle(e).fontFamily)).toMatch(/^"?Lilita One/);
  expect(await page.getByTestId('title-play').evaluate((e) => getComputedStyle(e).fontFamily)).toMatch(/^"?Lilita One/);
  expect(externes, 'aucune ressource hors du jeu').toEqual([]);
});

test('le faisceau du phare balaie le menu, se fige derrière une fenêtre et respecte les mouvements réduits', async ({ page }) => {
  await page.goto('/?reset&seed=4242');
  await expect(page.getByTestId('faisceau')).toBeAttached();
  const a = await beam(page);
  expect(a.nom).toBe('balayage');
  expect(a.etat).toBe('running');
  await expect.poll(async () => (await beam(page)).transform).not.toBe(a.transform);
  // Le faisceau ne capte aucun toucher : le bouton sous lui répond.
  expect(await page.getByTestId('faisceau').evaluate((e) => getComputedStyle(e).pointerEvents)).toBe('none');
  await page.getByTestId('title-settings').click();
  await expect(page.getByTestId('settings-close')).toBeVisible();
  expect((await beam(page)).etat).toBe('paused');
  await page.getByTestId('settings-close').click();
  await expect.poll(async () => (await beam(page)).etat).toBe('running');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect((await beam(page)).nom).toBeNull();
});

for (const [nom, size] of [
  ['petit téléphone', { width: 360, height: 640 }],
  ['téléphone', { width: 390, height: 844 }],
  ['téléphone couché', { width: 844, height: 390 }],
] as const) {
  test(`écran titre sur ${nom} : rien ne déborde ni ne se chevauche`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.goto('/?reset&fast&seed=4242');
    await expect(page.getByTestId('title-play')).toBeVisible();
    const app = await box(page, '#app');
    const noms = ['.logo', '.title .tagline', '[data-testid=title-play]', '[data-testid=title-settings]', '.title .credit'];
    if (size.height > 500) noms.splice(2, 0, '.title .carreaux');
    const boxes = [];
    for (const n of noms) boxes.push({ n, b: await box(page, n) });
    for (const { n, b } of boxes) {
      expect(b.x, `${n} à gauche`).toBeGreaterThanOrEqual(app.x);
      expect(b.x + b.width, `${n} à droite`).toBeLessThanOrEqual(app.x + app.width + 0.5);
      expect(b.y, `${n} en haut`).toBeGreaterThanOrEqual(0);
      expect(b.y + b.height, `${n} en bas`).toBeLessThanOrEqual(size.height + 0.5);
    }
    // Les éléments s'empilent sans se toucher (la plaque du titre est inclinée de 2° : 6 px de marge).
    for (let i = 1; i < boxes.length; i++) {
      const [haut, bas] = [boxes[i - 1]!, boxes[i]!];
      expect(bas.b.y, `${bas.n} sous ${haut.n}`).toBeGreaterThanOrEqual(haut.b.y + haut.b.height - (i === 1 ? 6 : 0));
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
  });
}

test('aucun bouton en pastille : des carreaux et des plaques, sur le titre, les réglages et l’île', async ({ page }) => {
  const rayons = () =>
    page.evaluate(() => {
      const top = document.querySelector('.modal:not(.out)') ?? document.querySelector('#screen');
      return [...(top?.querySelectorAll<HTMLElement>('button') ?? [])].filter((e) => e.offsetParent !== null).map((e) => ({ id: e.dataset.testid ?? e.className, r: parseFloat(getComputedStyle(e).borderTopLeftRadius), h: e.getBoundingClientRect().height }));
    });
  const check = async (ecran: string) => {
    const list = await rayons();
    expect(list.length, ecran).toBeGreaterThan(0);
    for (const b of list) expect(b.r, `${ecran} · ${b.id}`).toBeLessThanOrEqual(10);
  };
  await page.goto('/?reset&fast&seed=4242');
  await check('titre');
  await page.getByTestId('title-settings').click();
  await check('réglages');
  await page.getByTestId('settings-close').click();
  await newGame(page);
  await check('île');
  await page.getByTestId('open-levels').click();
  await check('niveaux');
  // Le carrelage des niveaux : six carreaux par rang, tous assez grands pour le doigt.
  const lvl = await box(page, '[data-testid=lvl-7]');
  const first = await box(page, '[data-testid=lvl-1]');
  expect(lvl.x).toBeCloseTo(first.x, 0);
  expect(Math.min(lvl.width, lvl.height)).toBeGreaterThanOrEqual(44);
});
