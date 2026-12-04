import { expect, type Page, test } from '@playwright/test';
import { botPlayLevel, skipDialogues } from './helpers';

/**
 * Captures de référence des écrans principaux, sur téléphone et sur grand écran.
 * Elles sont enregistrées dans test-results/captures/<projet>/ (artefact « captures » de la CI)
 * pour un contrôle à l'œil. Pas de comparaison pixel à pixel : le rendu des polices change
 * d'une machine à l'autre. Le test vérifie en revanche que chaque écran est bien peint
 * (plateau non vide, pas de défilement horizontal, aucune erreur de page).
 */
test('captures de référence des écrans principaux', async ({ page }, info) => {
  test.setTimeout(90_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  // Décorations animées coupées (bouton « Allumer » qui pulse) pour des images stables.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  let n = 0;
  const shot = async (name: string) => {
    n++;
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, `${name} : défilement horizontal`).toBeLessThanOrEqual(1);
    const path = `test-results/captures/${info.project.name}/${String(n).padStart(2, '0')}-${name}.png`;
    await page.screenshot({ path, animations: 'disabled' });
    await info.attach(name, { path, contentType: 'image/png' });
  };

  await page.goto('/?reset&fast&seed=4242');
  await expect(page.getByTestId('title-play')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await shot('titre');
  await page.getByTestId('title-play').click();
  // Premier lancement : le niveau 1 s'ouvre tout de suite, avec la main qui montre le geste.
  await expect(page.getByTestId('coach')).toBeVisible();
  await shot('premier-niveau');
  await page.getByTestId('pause').click();
  await page.getByTestId('pause-quit').click();
  await expect(page.getByTestId('dialogue')).toBeVisible();
  await shot('dialogue');
  await skipDialogues(page);
  await expect(page.locator('[data-screen=home]')).toBeVisible();
  await shot('ile');
  await page.getByTestId('play-next').click();
  await expect(page.getByTestId('intro-play')).toBeVisible();
  await shot('intro-niveau');
  await page.getByTestId('intro-play').click();
  await expect(page.locator('[data-screen=play]')).toBeVisible();
  await expectPaintedBoard(page);
  await shot('plateau');
  await page.getByTestId('pause').click();
  await expect(page.getByTestId('pause-resume')).toBeVisible();
  await shot('pause');
  await page.getByTestId('pause-resume').click();
  await botPlayLevel(page);
  await expect(page.locator('[data-testid^=result-]').first()).toBeVisible();
  if (await page.getByTestId('result-win').count()) {
    // Les étoiles s'allument une à une : on attend qu'elles soient toutes là.
    const stars = await page.evaluate(() => window.__kevphare.save().levels['1']?.stars ?? 0);
    await expect(page.locator('.stars-row.big .on')).toHaveCount(stars);
  }
  await shot('resultat');
  expect(errors).toEqual([]);
});

/** Le plateau est réellement dessiné : des dizaines de couleurs différentes sur le canvas. */
async function expectPaintedBoard(page: Page): Promise<void> {
  await expect
    .poll(() =>
      page.evaluate(() => {
        const cv = document.querySelector<HTMLCanvasElement>('[data-testid=board]');
        const ctx = cv?.getContext('2d');
        if (!cv || !ctx || cv.width === 0) return 0;
        const data = ctx.getImageData(0, 0, cv.width, cv.height).data;
        const seen = new Set<number>();
        for (let i = 0; i < data.length; i += 4 * 97) seen.add((data[i]! << 16) | (data[i + 1]! << 8) | data[i + 2]!);
        return seen.size;
      }),
    )
    .toBeGreaterThan(30);
}
