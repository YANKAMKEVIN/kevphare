import { type Board, isMovable } from './board';
import type { ShuffleEvent } from './events';
import { hasAnyMatch, hasMove, matchAt } from './moves';
import type { Rng } from './rng';
import { PHARE_COLOR, type Tile } from './types';

/**
 * Mélange les tuiles mobiles jusqu'à obtenir une grille sans alignement et avec au moins un coup.
 * En dernier recours, recolore les tuiles normales. Si rien ne marche (grille presque
 * entièrement bloquée), sortie de secours : voir `rescue`.
 */
export function shuffleBoard(b: Board, rng: Rng, colors: number): ShuffleEvent {
  const slots: number[] = [];
  b.cells.forEach((c, i) => {
    if (isMovable(c)) slots.push(i);
  });
  const original = new Map<number, number>();
  for (const i of slots) original.set((b.get(i).tile as Tile).id, i);
  const tiles = slots.map((i) => b.get(i).tile as Tile);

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
  const stuck = ok ? false : !rescue(b, slots, colors);
  const recolored: ShuffleEvent['recolored'] = tiles.map((t) => ({ id: t.id, color: t.color, special: t.special }));

  const moves: ShuffleEvent['moves'] = [];
  for (const slot of slots) {
    const t = b.get(slot).tile as Tile;
    const from = original.get(t.id) as number;
    moves.push({ id: t.id, from: b.pos(from), to: b.pos(slot) });
  }
  return stuck ? { kind: 'shuffle', moves, recolored, stuck } : { kind: 'shuffle', moves, recolored };
}

function toPhare(t: Tile): void {
  t.color = PHARE_COLOR;
  t.special = 'phare';
}

/**
 * Sortie de secours, quand aucun mélange ni recoloration aléatoire ne convient :
 * 1. recoloration case par case pour casser les alignements (une tuile qu'aucune couleur
 *    ne sauve devient un Phare, qui ne s'aligne jamais) ; changer la tuile i ne peut pas
 *    recréer d'alignement passant par une tuile déjà traitée, puisqu'il passerait par i ;
 * 2. s'il n'y a toujours aucun coup, une tuile mobile voisine d'une autre devient un Phare
 *    (un Phare s'échange toujours).
 * Rend `false` si aucune paire de tuiles mobiles voisines n'existe : la grille est bloquée.
 */
function rescue(b: Board, slots: number[], colors: number): boolean {
  for (const i of slots) {
    const t = b.get(i).tile as Tile;
    if (!matchAt(b, i)) continue;
    let fixed = false;
    for (let c = 0; c < colors && !fixed; c++) {
      t.color = c;
      fixed = !matchAt(b, i);
    }
    if (!fixed) toPhare(t);
  }
  if (hasMove(b)) return true;
  for (const i of slots) {
    const { x, y } = b.pos(i);
    const pair = [b.at(x + 1, y), b.at(x, y + 1), b.at(x - 1, y), b.at(x, y - 1)].some((n) => !!n && isMovable(n));
    if (pair) {
      toPhare(b.get(i).tile as Tile);
      return true;
    }
  }
  return false;
}
