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

describe('remélange : sortie de secours quand aucun mélange ne marche', () => {
  const phares = (b: ReturnType<typeof fromRows>) => b.cells.filter((c) => c.tile?.special === 'phare').length;

  it('deux tuiles seules ne peuvent jamais s’aligner : l’une devient un Phare, qui s’échange toujours', () => {
    const b = fromRows(['0 1']);
    const ev = shuffleBoard(b, new Rng(1), 4);
    expect(ev.stuck).toBeUndefined();
    expect(hasMove(b)).toBe(true);
    expect(hasAnyMatch(b)).toBe(false);
    expect(phares(b)).toBe(1);
    expect(ev.recolored.filter((r) => r.special === 'phare')).toHaveLength(1);
  });
  it('trois tuiles sur une ligne : l’alignement est cassé par recoloration, puis un Phare donne un coup', () => {
    const b = fromRows(['0 0 0']);
    shuffleBoard(b, new Rng(2), 2);
    expect(hasAnyMatch(b)).toBe(false);
    expect(hasMove(b)).toBe(true);
    expect(phares(b)).toBe(1);
  });
  it('une seule couleur : les tuiles qu’aucune couleur ne sauve deviennent des Phares', () => {
    const b = fromRows(['0 0 0 0 0']);
    shuffleBoard(b, new Rng(4), 1);
    expect(hasAnyMatch(b)).toBe(false);
    expect(hasMove(b)).toBe(true);
    expect(phares(b)).toBeGreaterThanOrEqual(2);
  });
  it('les objets spéciaux pris dans un alignement sont recolorés sans perdre leur pouvoir', () => {
    const b = fromRows(['0h 0 0']);
    shuffleBoard(b, new Rng(5), 3);
    expect(hasAnyMatch(b)).toBe(false);
    expect(b.cells.some((c) => c.tile?.special === 'rocketH')).toBe(true);
  });
  it('aucune paire de tuiles mobiles voisines : grille signalée bloquée, sans exception ni Phare', () => {
    const b = fromRows(['0 c1 1', 'c1 # c1']);
    const ev = shuffleBoard(b, new Rng(6), 4);
    expect(ev.stuck).toBe(true);
    expect(hasMove(b)).toBe(false);
    expect(phares(b)).toBe(0);
    expect(b.get(b.idx(0, 0)).tile).not.toBeNull();
    expect(b.get(b.idx(2, 0)).tile).not.toBeNull();
    expect(ev.moves).toHaveLength(2);
  });
});

