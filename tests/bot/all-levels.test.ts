import { describe, expect, it } from 'vitest';
import { playLevel } from '../../src/bot/bot';
import { hashSeed } from '../../src/core/rng';
import { getLevel, LEVEL_DEFS } from '../../src/data/levels';

/**
 * Le bot doit terminer TOUS les niveaux, sur des graines jamais vues au calibrage,
 * avec un taux de victoire minimal. Garantit qu'aucun niveau n'est impossible.
 */
const SEEDS = 10;
const MIN_RATE = 0.7;

describe('le bot termine chaque niveau', () => {
  for (const def of LEVEL_DEFS) {
    it(`niveau ${def.id}`, () => {
      const level = getLevel(def.id);
      let wins = 0;
      for (let s = 0; s < SEEDS; s++) if (playLevel(level, hashSeed('ci', def.id, s)).won) wins++;
      expect(wins / SEEDS, `victoires ${wins}/${SEEDS}`).toBeGreaterThanOrEqual(MIN_RATE);
    });
  }
});
