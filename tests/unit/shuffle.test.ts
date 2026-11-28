import { describe, expect, it } from 'vitest';
import { hasAnyMatch, hasMove } from '../../src/core/moves';
import { Rng } from '../../src/core/rng';
import { shuffleBoard } from '../../src/core/shuffle';
import { fromRows } from './helpers';

describe('remélange', () => {
  it('une grille sans coup est remélangée : aucun alignement, au moins un coup, filets et caisses en place', () => {
    const b = fromRows(['0 1 2 3', '2 3n 0 1', '0 1 c1 3', '2 3 0 1']);
    expect(hasMove(b)).toBe(false);
    const netTile = b.get(b.idx(1, 1)).tile;
    const ev = shuffleBoard(b, new Rng(3), 4);
    expect(hasAnyMatch(b)).toBe(false);
    expect(hasMove(b)).toBe(true);
    expect(b.get(b.idx(1, 1)).tile).toBe(netTile);
    expect(b.get(b.idx(2, 2)).crate).toBe(1);
    expect(ev.moves.length).toBe(14);
  });
  it('si aucune permutation ne marche (une seule couleur), les tuiles normales sont recolorées', () => {
    const b = fromRows(['0 0 0', '0 0 0', '0 0 0']);
    const ev = shuffleBoard(b, new Rng(9), 4);
    expect(hasAnyMatch(b)).toBe(false);
    expect(hasMove(b)).toBe(true);
    expect(new Set(ev.recolored.map((r) => r.color)).size).toBeGreaterThan(1);
  });
});
