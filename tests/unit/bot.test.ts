import { describe, expect, it } from 'vitest';
import { chooseMove, playLevel } from '../../src/bot/bot';
import { Game } from '../../src/core/game';
import { getLevel } from '../../src/data/levels';

describe('bot', () => {
  it('choisit toujours un coup valide', () => {
    const g = new Game(getLevel(4), 1);
    const m = chooseMove(g, 1)!;
    expect(g.canSwap(m.a, m.b)).toBe(true);
  });
  it('termine le niveau 1', () => {
    const r = playLevel(getLevel(1), 123);
    expect(r.won).toBe(true);
    expect(r.stars).toBeGreaterThanOrEqual(1);
  });
});
