import { type Board, blocksFall, canHoldTile, isMovable } from './board';
import type { FallEvent } from './events';
import type { Rng } from './rng';
import type { Pos } from './types';

/**
 * Fait tomber les tuiles, glisse en diagonale sous les obstacles et remplit par le haut.
 * Retourne un événement qui décrit chaque déplacement (départ → arrivée finale).
 */
export function applyGravity(b: Board, rng: Rng, colors: number): FallEvent {
  const origin = new Map<number, Pos>();
  const spawns: FallEvent['spawns'] = [];
  const spawnedInCol = new Array<number>(b.w).fill(0);

  const moveTile = (fromIdx: number, toIdx: number) => {
    const from = b.get(fromIdx);
    const to = b.get(toIdx);
    const tile = from.tile;
    if (!tile) return;
    if (!origin.has(tile.id)) origin.set(tile.id, b.pos(fromIdx));
    to.tile = tile;
    from.tile = null;
  };

  let changed = true;
  let guard = 0;
  while (changed) {
    if (++guard > 500) throw new Error('Gravité : boucle infinie');
    changed = false;
    // 1. Chute verticale et apparition en haut des colonnes libres.
    for (let x = 0; x < b.w; x++) {
      for (let y = b.h - 1; y >= 0; y--) {
        const cell = b.get(b.idx(x, y));
        if (!canHoldTile(cell) || cell.tile) continue;
        let k = y - 1;
        let source = -1;
        let blocked = false;
        for (; k >= 0; k--) {
          const above = b.get(b.idx(x, k));
          if (above.void) continue;
          if (blocksFall(above)) {
            blocked = true;
            break;
          }
          if (above.tile) {
            source = b.idx(x, k);
            break;
          }
        }
        if (source >= 0) {
          moveTile(source, b.idx(x, y));
          changed = true;
        } else if (!blocked) {
          const tile = b.makeTile(rng.int(colors));
          cell.tile = tile;
          const n = spawnedInCol[x] ?? 0;
          spawnedInCol[x] = n + 1;
          spawns.push({ tile, to: { x, y }, fromY: -1 - n });
          changed = true;
        }
      }
    }
    if (changed) continue;
    // 2. Glissement diagonal pour les cases coincées sous un obstacle.
    for (let y = b.h - 1; y > 0 && !changed; y--) {
      for (let x = 0; x < b.w && !changed; x++) {
        const cell = b.get(b.idx(x, y));
        if (!canHoldTile(cell) || cell.tile) continue;
        for (const dx of [-1, 1]) {
          const src = b.at(x + dx, y - 1);
          const below = b.at(x + dx, y);
          if (!src || !isMovable(src)) continue;
          if (below && canHoldTile(below) && !below.tile) continue;
          moveTile(b.idx(x + dx, y - 1), b.idx(x, y));
          changed = true;
          break;
        }
      }
    }
  }

  const moves: FallEvent['moves'] = [];
  const spawnedIds = new Set(spawns.map((s) => s.tile.id));
  b.cells.forEach((c, i) => {
    if (!c.tile || spawnedIds.has(c.tile.id)) return;
    const from = origin.get(c.tile.id);
    if (from) moves.push({ id: c.tile.id, from, to: b.pos(i) });
  });
  return { kind: 'fall', moves, spawns };
}
