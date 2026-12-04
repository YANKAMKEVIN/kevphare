import { expect, type Page } from '@playwright/test';

declare global {
  interface Window {
    __kevphare: {
      screen: () => string;
      save: () => { levels: Record<string, { stars: number; score: number }>; tasks: string[]; seen: string[] };
      level: () => { id: number; status: string; moves: number; score: number } | null;
      busy: () => boolean;
      coaching: () => boolean;
      celebration: () => number;
      looping: () => boolean;
      ticking: () => boolean;
      botMove: () => Promise<boolean>;
      botMoveEnds: () => boolean;
      worstMove: () => Promise<boolean>;
      setSpeed: (v: number) => void;
      validMove: () => { a: { x: number; y: number }; b: { x: number; y: number } } | null;
      validCells: () => { a: { x: number; y: number }; b: { x: number; y: number } } | null;
      cursor: () => { x: number; y: number } | null;
      special: (x: number, y: number, kind: 'rocketH' | 'rocketV' | 'bomb' | 'phare') => boolean;
      drawn: () => { full: number; pulse: number; share: number } | null;
      pulseDiff: () => number;
      work: () => { frames: number; p50: number; p95: number };
      resetWork: () => void;
    };
  }
}

export async function newGame(page: Page, extra = '', fast = true): Promise<void> {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`/?reset${fast ? '&fast' : ''}&seed=4242${extra}`);
  await page.getByTestId('title-play').click();
  // Premier lancement : « Allumer » mène droit au niveau 1. Les parcours partent de l'île : on quitte ce niveau.
  await expect(page.locator('[data-screen=play]')).toBeVisible();
  await page.getByTestId('pause').click();
  await page.getByTestId('pause-quit').click();
  await skipDialogues(page);
  await expect(page.locator('[data-screen=home]')).toBeVisible();
  (page as unknown as { __errors: string[] }).__errors = errors;
}

export async function skipDialogues(page: Page): Promise<void> {
  for (let i = 0; i < 6; i++) {
    const skip = page.getByTestId('dlg-skip');
    if (!(await skip.count())) return;
    await skip.first().click({ timeout: 3000 }).catch(() => undefined);
    await page.waitForTimeout(30);
  }
}

/** Joue le niveau ouvert avec le bot jusqu'à la fenêtre de résultat. */
export async function botPlayLevel(page: Page): Promise<'win' | 'lose'> {
  await expect(page.locator('[data-screen=play]')).toBeVisible();
  for (let guard = 0; guard < 200; guard++) {
    if (await page.getByTestId('result-win').count()) return 'win';
    if (await page.getByTestId('result-lose').count()) return 'lose';
    await page.evaluate(() => window.__kevphare.botMove());
  }
  throw new Error('Le niveau ne se termine pas');
}

export function pageErrors(page: Page): string[] {
  return (page as unknown as { __errors: string[] }).__errors;
}

/** Ouvre le prochain niveau depuis la carte de l'île. */
export async function openNextLevel(page: Page): Promise<void> {
  await page.getByTestId('play-next').click();
  await page.getByTestId('intro-play').click();
  await expect(page.locator('[data-screen=play]')).toBeVisible();
}
