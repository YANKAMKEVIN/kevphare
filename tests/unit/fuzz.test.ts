import { describe, expect, it } from 'vitest';
import { Game } from '../../src/core/game';
import { hasAnyMatch, hasMove, listMoves } from '../../src/core/moves';
import { Rng } from '../../src/core/rng';
import { getLevel, LEVEL_DEFS } from '../../src/data/levels';

/**
 * Parties aléatoires sur tous les niveaux : après chaque coup, la grille doit être stable
 * (pleine, sans alignement en attente, avec au moins un coup si la partie continue).
 */
function checkStable(g: Game): void {
  for (const c of g.board.cells) {
    if (c.void || c.crate > 0) expect(c.tile).toBeNull();
    else expect(c.tile, `case ${c.x},${c.y} vide`).not.toBeNull();
  }
  expect(hasAnyMatch(g.board)).toBe(false);
  if (g.status === 'playing') expect(hasMove(g.board)).toBe(true);
}

describe('parties aléatoires (invariants du moteur)', () => {
  for (const def of LEVEL_DEFS) {
    it(`niveau ${def.id}`, () => {
      for (let s = 0; s < 3; s++) {
        const rng = new Rng(def.id * 1000 + s);
        const g = new Game(getLevel(def.id), def.id * 7 + s);
        const ids = new Set<number>();
        checkStable(g);
        while (g.status === 'playing') {
          const moves = listMoves(g.board);
          const m = moves[rng.int(moves.length)]!;
          const r = rng.next() < 0.5 ? g.play(m.a, m.b) : g.play(m.b, m.a);
          expect(r.valid).toBe(true);
          checkStable(g);
        }
        if (g.status === 'won') {
          g.finale();
          for (const c of g.board.cells) if (c.tile) { expect(ids.has(c.tile.id)).toBe(false); ids.add(c.tile.id); }
          expect(g.board.cells.some((c) => c.tile && c.tile.special !== 'none')).toBe(false);
        }
      }
    });
  }
});
