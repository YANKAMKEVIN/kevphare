import { type Board, blocksFall, canHoldTile, isMovable } from './board';
import type { FallEvent } from './events';
import type { Rng } from './rng';
import type { Pos } from './types';

/**
 * Une case vide peut-elle recevoir une tuile par le haut (chute verticale à travers les trous,
 * apparition en haut de colonne) ou par une diagonale du dessus ?
 */
export function canRefill(b: Board, x: number, y: number): boolean {
  let k = y - 1;
  while (k >= 0 && b.get(b.idx(x, k)).void) k--;
  if (k < 0 || !blocksFall(b.get(b.idx(x, k)))) return true;
  for (const dx of [-1, 1]) {
    const d = b.at(x + dx, y - 1);
    if (d && canHoldTile(d) && d.net === 0) return true;
  }
  return false;
}

/**
 * Distance (en cases, sur la même ligne) entre chaque case et la plus proche case
 * réalimentable par le haut. Infinity si la ligne est entièrement coupée.
 */
export function feedDistance(b: Board): number[] {
  const dist = new Array<number>(b.cells.length).fill(Infinity);
  const passable = (x: number, y: number) => {
    const c = b.get(b.idx(x, y));
    return canHoldTile(c) && c.net === 0;
  };
  for (let y = 0; y < b.h; y++) {
    for (let x = 0; x < b.w; x++) if (passable(x, y) && canRefill(b, x, y)) dist[b.idx(x, y)] = 0;
    for (let x = 1; x < b.w; x++) {
      const i = b.idx(x, y);
      if (passable(x, y)) dist[i] = Math.min(dist[i] as number, (dist[i - 1] as number) + 1);
    }
    for (let x = b.w - 2; x >= 0; x--) {
      const i = b.idx(x, y);
      if (passable(x, y)) dist[i] = Math.min(dist[i] as number, (dist[i + 1] as number) + 1);
    }
  }
  return dist;
}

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
    if (changed) continue;
    // 3. Case enfermée sous des obstacles (rien au-dessus ni en diagonale) : on y glisse
    //    la tuile d'une voisine de la même ligne plus proche d'une source. Sans cela, la case
    //    restait vide jusqu'à la destruction des caisses ou filets du dessus.
    const dist = feedDistance(b);
    for (let i = 0; i < b.cells.length && !changed; i++) {
      const cell = b.get(i);
      const d = dist[i] ?? Infinity;
      if (!canHoldTile(cell) || cell.tile || d === 0 || d === Infinity) continue;
      for (const dx of [-1, 1]) {
        const side = b.at(cell.x + dx, cell.y);
        if (!side || !isMovable(side) || (dist[b.idx(cell.x + dx, cell.y)] ?? Infinity) >= d) continue;
        moveTile(b.idx(cell.x + dx, cell.y), i);
        changed = true;
        break;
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
