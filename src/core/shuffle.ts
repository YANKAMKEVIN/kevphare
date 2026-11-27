import { type Board, isMovable } from './board';
import type { ShuffleEvent } from './events';
import { hasAnyMatch, hasMove } from './moves';
import type { Rng } from './rng';
import type { Tile } from './types';

/**
 * Mélange les tuiles mobiles jusqu'à obtenir une grille sans alignement et avec au moins un coup.
 * En dernier recours, recolore les tuiles normales.
 */
export function shuffleBoard(b: Board, rng: Rng, colors: number): ShuffleEvent {
  const slots: number[] = [];
  b.cells.forEach((c, i) => {
    if (isMovable(c)) slots.push(i);
  });
  const original = new Map<number, number>();
  for (const i of slots) original.set((b.get(i).tile as Tile).id, i);
  const tiles = slots.map((i) => b.get(i).tile as Tile);
  const recolored: ShuffleEvent['recolored'] = [];

  let ok = false;
  for (let attempt = 0; attempt < 300 && !ok; attempt++) {
    rng.shuffle(tiles);
    slots.forEach((slot, k) => {
      b.get(slot).tile = tiles[k] as Tile;
    });
    if (attempt > 150) {
      for (const t of tiles) {
        if (t.special === 'none') {
          t.color = rng.int(colors);
        }
      }
    }
    ok = !hasAnyMatch(b) && hasMove(b);
  }
  if (!ok) throw new Error('Mélange impossible');
  for (const t of tiles) recolored.push({ id: t.id, color: t.color });

  const moves: ShuffleEvent['moves'] = [];
  for (const slot of slots) {
    const t = b.get(slot).tile as Tile;
    const from = original.get(t.id) as number;
    moves.push({ id: t.id, from: b.pos(from), to: b.pos(slot) });
  }
  return { kind: 'shuffle', moves, recolored };
}
