import { describe, expect, it } from 'vitest';
import { applyGravity, canRefill, feedDistance } from '../../src/core/gravity';
import { Rng } from '../../src/core/rng';
import { colorsOf, fromRows } from './helpers';

describe('gravité', () => {
  it('fait tomber les tuiles et remplit par le haut', () => {
    const b = fromRows(['1 2', '_ 3', '_ 4']);
    const ev = applyGravity(b, new Rng(1), 5);
    expect(colorsOf(b)[2]?.[0]).toBe('1');
    expect(ev.moves).toContainEqual(expect.objectContaining({ from: { x: 0, y: 0 }, to: { x: 0, y: 2 } }));
    expect(ev.spawns).toHaveLength(2);
    expect(ev.spawns.map((s) => s.fromY).sort((p, q) => p - q)).toEqual([-2, -1]);
    expect(b.cells.every((c) => c.tile)).toBe(true);
  });
  it('les tuiles traversent les trous', () => {
    const b = fromRows(['1', '#', '_']);
    applyGravity(b, new Rng(1), 5);
    expect(colorsOf(b)[1]).toBe('#');
    expect(b.get(2).tile?.color).toBe(1);
  });
  it('une caisse bloque la chute ; la case dessous est remplie en diagonale', () => {
    const b = fromRows(['1 2 3', '4 c1 5', '0 _ 1']);
    const ev = applyGravity(b, new Rng(2), 5);
    expect(b.get(b.idx(1, 2)).tile).not.toBeNull();
    expect(b.get(b.idx(1, 1)).crate).toBe(1);
    expect(b.cells.filter((c) => !c.crate).every((c) => c.tile)).toBe(true);
    expect(ev.moves.length).toBeGreaterThan(0);
  });
  it('un filet retient sa tuile', () => {
    const b = fromRows(['1n', '_']);
    applyGravity(b, new Rng(3), 5);
    expect(b.get(0).tile?.color).toBe(1);
    expect(b.get(1).tile).toBeNull();
  });
  it('une case enfermée sous deux caisses (coin) est remplie par sa voisine', () => {
    const b = fromRows(['c2 c2 1 2', '_ 3 4 0', '1 2 3 4']);
    expect(canRefill(b, 0, 1)).toBe(false);
    applyGravity(b, new Rng(4), 5);
    expect(b.cells.filter((c) => !c.crate).every((c) => c.tile)).toBe(true);
  });
  it('une case sous une rangée de filets est remplie de proche en proche', () => {
    const b = fromRows(['1 2 3 4 0 1', '2 3n 4n 0n 1n 2', '3 4 _ _ 2 3']);
    expect(feedDistance(b).slice(12)).toEqual([0, 0, 1, 1, 0, 0]);
    applyGravity(b, new Rng(5), 5);
    expect(b.cells.every((c) => c.tile)).toBe(true);
    expect(b.get(b.idx(2, 1)).tile?.color).toBe(4);
  });
  it('une ligne entièrement coupée reste vide sans boucle infinie', () => {
    const b = fromRows(['c1 c1 c1', '_ _ 1']);
    applyGravity(b, new Rng(6), 5);
    expect(feedDistance(b).slice(3)).toEqual([Infinity, Infinity, Infinity]);
  });
});
