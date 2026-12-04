import { expect, type Page, test } from '@playwright/test';
import { VICTORY_TITLES } from '../../src/meta/titles';
import { contrast, type Rgb } from '../support/vision';
import { botPlayLevel, skipDialogues } from './helpers';

/**
 * Grille « top 10 des jeux mobiles » : ce que les meilleurs jeux du magasin font tous, vérifié à
 * chaque changement. Premier geste rapide, peu d'écrans, aucune cible trop petite, textes lisibles,
 * bouton principal sous le pouce, victoire courte et parlante.
 */
test.skip(({ isMobile }) => !isMobile, 'Grille mesurée sur un téléphone tenu debout');

const MIN_TARGET = 44;

interface Target {
  label: string;
  w: number;
  h: number;
  fg: string;
  bgs: string[] | null;
  size: number;
  bold: boolean;
}

/** Boutons et plaques de titre visibles, avec leur taille, leur couleur de texte et les couleurs de leur fond. */
function targets(page: Page): Promise<Target[]> {
  return page.evaluate(() => {
    const colors = (v: string) => v.match(/rgba?\([^)]+\)/g) ?? [];
    const alpha = (c: string) => {
      const p = c.match(/[\d.]+/g) ?? [];
      return p.length > 3 ? Number(p[3]) : 1;
    };
    const background = (el: Element): string[] | null => {
      for (let e: Element | null = el; e; e = e.parentElement) {
        const cs = getComputedStyle(e);
        if (cs.backgroundImage.includes('url(')) return null;
        const stops = colors(cs.backgroundImage);
        if (stops.length) return stops.every((c) => alpha(c) === 1) ? stops : null;
        if (alpha(cs.backgroundColor) === 1) return [cs.backgroundColor];
        if (alpha(cs.backgroundColor) > 0) return null;
      }
      return null;
    };
    const top = document.querySelector('.modal:not(.out), .dialogue:not(.out)') ?? document.querySelector('#screen');
    return [...(top?.querySelectorAll<HTMLElement>('button, .plaque-rue') ?? [])]
      .filter((e) => e.offsetParent !== null)
      .map((e) => {
        const r = e.getBoundingClientRect();
        const cs = getComputedStyle(e);
        return {
          label: `${e.dataset.testid ?? e.className} « ${(e.textContent ?? '').trim().slice(0, 24)} »`,
          w: Math.round(r.width),
          h: Math.round(r.height),
          fg: cs.color,
          bgs: e.textContent?.trim() ? background(e) : null,
          size: parseFloat(cs.fontSize),
          bold: Number(cs.fontWeight) >= 700,
        };
      });
  });
}

const rgb = (c: string): Rgb => (c.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number) as Rgb;

/** Cibles d'au moins 44 px, et texte lisible sur son fond (4,5:1, ou 3:1 pour un grand texte gras). */
async function checkScreen(page: Page, name: string): Promise<void> {
  const list = await targets(page);
  expect(list.length, `${name} : au moins un bouton`).toBeGreaterThan(0);
  for (const t of list) {
    if (!t.label.includes('plaque-rue')) {
      expect(t.w, `${name} · ${t.label} : largeur`).toBeGreaterThanOrEqual(MIN_TARGET);
      expect(t.h, `${name} · ${t.label} : hauteur`).toBeGreaterThanOrEqual(MIN_TARGET);
    }
    if (!t.bgs) continue;
    const need = t.size >= 24 || (t.size >= 18.66 && t.bold) ? 3 : 4.5;
    for (const bg of t.bgs) expect(contrast(rgb(t.fg), rgb(bg)), `${name} · ${t.label} : contraste de ${t.fg} sur ${bg}`).toBeGreaterThanOrEqual(need);
  }
}

/** Bouton principal : large, haut, et placé vers les trois quarts de l'écran. */
async function checkPrimary(page: Page, testid: string): Promise<void> {
  const box = await page.getByTestId(testid).boundingBox();
  const vh = page.viewportSize()!.height;
  expect(box, testid).not.toBeNull();
  expect(box!.width, `${testid} : largeur`).toBeGreaterThanOrEqual(240);
  expect(box!.height, `${testid} : hauteur`).toBeGreaterThanOrEqual(52);
  const center = (box!.y + box!.height / 2) / vh;
  expect(center, `${testid} : hauteur du centre`).toBeGreaterThanOrEqual(0.72);
  expect(center, `${testid} : hauteur du centre`).toBeLessThanOrEqual(0.79);
}

async function drag(page: Page, a: { x: number; y: number }, b: { x: number; y: number }): Promise<void> {
  const cdp = await page.context().newCDPSession(page);
  const point = (x: number, y: number) => [{ x, y, id: 1 }];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: point(a.x, a.y) });
  for (let k = 1; k <= 4; k++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: point(a.x + ((b.x - a.x) * k) / 4, a.y + ((b.y - a.y) * k) / 4) });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

test('premier lancement : un seul toucher avant de jouer, premier coup en moins de 10 s, la main montre le geste', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const t0 = Date.now();
  await page.goto('/?reset&seed=4242');
  await expect(page.getByTestId('title-play')).toBeVisible();
  expect(Date.now() - t0, 'écran titre jouable').toBeLessThan(4000);
  // Les écrans traversés sont notés : le titre, puis le plateau. Ni histoire, ni carte, ni fenêtre avant de jouer.
  await page.evaluate(() => {
    const seen = ((window as unknown as { __seen: string[] }).__seen = [document.querySelector<HTMLElement>('#screen')?.dataset.current ?? '']);
    new MutationObserver(() => {
      const cur = document.querySelector<HTMLElement>('#screen')?.dataset.current ?? '';
      if (seen[seen.length - 1] !== cur) seen.push(cur);
      if (document.querySelector('.modal, .dialogue')) seen.push('fenêtre');
    }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-current'] });
  });
  await page.getByTestId('title-play').tap();
  await expect(page.getByTestId('coach')).toBeVisible();
  await expect(page.getByTestId('coach-tip')).toContainText('coquillages');
  expect(await page.evaluate(() => window.__kevphare.coaching())).toBe(true);
  // La main ne capte aucun toucher : le coup se joue au travers.
  const hole = await page.locator('.coach-hole').boundingBox();
  const m = await page.evaluate(() => window.__kevphare.validMove());
  expect(hole!.width * hole!.height).toBeGreaterThan(44 * 88 - 1);
  const before = await page.getByTestId('moves').textContent();
  await drag(page, m!.a, m!.b);
  await expect(page.getByTestId('moves')).not.toHaveText(before ?? '');
  expect(Date.now() - t0, 'premier coup joué').toBeLessThan(10_000);
  await expect.poll(() => page.evaluate(() => window.__kevphare.coaching())).toBe(false);
  expect(await page.evaluate(() => (window as unknown as { __seen: string[] }).__seen)).toEqual(['title', 'play']);
  expect(errors).toEqual([]);
});

test('cibles d’au moins 44 px et textes lisibles sur tous les écrans, bouton principal sous le pouce', async ({ page }) => {
  await page.goto('/?reset&fast&seed=4242');
  await checkScreen(page, 'titre');
  await checkPrimary(page, 'title-play');
  await page.getByTestId('title-settings').tap();
  await checkScreen(page, 'réglages');
  await page.getByTestId('settings-close').tap();
  await page.getByTestId('title-play').tap();
  await expect(page.locator('[data-screen=play]')).toBeVisible();
  await checkScreen(page, 'plateau');
  // Chaque case du plateau est une cible assez grande pour le doigt.
  const cells = await page.evaluate(() => {
    const a = window.__kevphare.validMove();
    return a ? Math.max(Math.abs(a.a.x - a.b.x), Math.abs(a.a.y - a.b.y)) : 0;
  });
  expect(cells, 'taille d’une case').toBeGreaterThanOrEqual(MIN_TARGET);
  await page.getByTestId('pause').tap();
  await checkScreen(page, 'pause');
  await page.getByTestId('pause-resume').tap();
  expect(await botPlayLevel(page)).toBe('win');
  await checkScreen(page, 'victoire');
  await checkPrimary(page, 'result-next');
  await page.getByTestId('result-next').tap();
  await expect(page.getByTestId('dialogue')).toBeVisible();
  await checkScreen(page, 'dialogue');
  await skipDialogues(page);
  await expect(page.locator('[data-screen=home]')).toBeVisible();
  await checkScreen(page, 'île');
  await page.getByTestId('open-levels').tap();
  await checkScreen(page, 'carte des niveaux');
  await page.getByTestId('levels-close').tap();
  await page.getByTestId('play-next').tap();
  await checkScreen(page, 'présentation du niveau');
  await checkPrimary(page, 'intro-play');
});

test('victoire : titre qui varie, performance nommée, prochaine récompense en dernier, fête courte', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?reset&seed=4242');
  await page.getByTestId('title-play').tap();
  await expect(page.locator('[data-screen=play]')).toBeVisible();
  // Coups ordinaires sans animation ; le dernier à vitesse normale, pour mesurer la vraie fête.
  for (let guard = 0; guard < 60; guard++) {
    if (await page.evaluate(() => window.__kevphare.botMoveEnds())) break;
    await page.evaluate(() => {
      window.__kevphare.setSpeed(0);
      return window.__kevphare.botMove();
    });
  }
  await page.evaluate(() => {
    window.__kevphare.setSpeed(1);
    void window.__kevphare.botMove();
  });
  await expect(page.getByTestId('result-win')).toBeVisible({ timeout: 20_000 });
  // Du dernier coup résolu à la fenêtre : 2,5 s au plus, même avec beaucoup de coups d'avance.
  const party = await page.evaluate(() => window.__kevphare.celebration());
  expect(party, 'durée de la fête').toBeGreaterThan(300);
  expect(party, 'durée de la fête').toBeLessThanOrEqual(2500);
  expect(VICTORY_TITLES).toContain(await page.getByTestId('result-title').textContent());
  await expect(page.getByTestId('result-feat')).toContainText(/coup|étoiles|record/);
  await expect(page.getByTestId('result-reward')).toContainText('Réparer le ponton');
  // La récompense à venir est le dernier élément avant les boutons, et les boutons répondent sans attendre.
  expect(await page.evaluate(() => document.querySelector('.result-actions')?.previousElementSibling?.getAttribute('data-testid'))).toBe('result-reward');
  await expect(page.getByTestId('final-score')).toHaveText(String((await page.evaluate(() => window.__kevphare.level()?.score ?? 0)).toLocaleString('fr-FR')));
  await page.getByTestId('result-next').tap();
  await expect(page.locator('[data-screen=home]')).toBeVisible();
});

test('défaite : la raison est montrée et un seul toucher relance le niveau', async ({ page }) => {
  await page.goto('/?reset&fast&seed=4242');
  await page.getByTestId('title-play').tap();
  await expect(page.locator('[data-screen=play]')).toBeVisible();
  // On gaspille les coups : des échanges valides choisis sans chercher l'objectif finissent par manquer de coups ou gagner.
  let lost = false;
  for (let attempt = 0; attempt < 8 && !lost; attempt++) {
    for (let guard = 0; guard < 60; guard++) {
      if (await page.locator('[data-testid=result-win], [data-testid=result-lose]').count()) break;
      const m = await page.evaluate(() => window.__kevphare.worstMove());
      if (!m) break;
    }
    lost = (await page.getByTestId('result-lose').count()) > 0;
    if (!lost) await page.getByTestId('result-retry').tap();
  }
  expect(lost, 'une défaite obtenue en jouant mal').toBe(true);
  await expect(page.getByTestId('result-title')).toHaveText('Plus de coups…');
  await expect(page.locator('.result.lose .intro-goal')).toContainText('encore');
  await checkScreen(page, 'défaite');
  await checkPrimary(page, 'result-retry');
  await page.getByTestId('result-retry').tap();
  await expect(page.getByTestId('result-lose')).toHaveCount(0);
  expect(await page.evaluate(() => window.__kevphare.level()?.status)).toBe('playing');
});
