import { type Board, isMatchable, isMovable } from './board';
import type { Move } from './types';

function lineLength(b: Board, idx: number): number {
  const c = b.get(idx);
  if (!isMatchable(c) || !c.tile) return 0;
  const color = c.tile.color;
  const { x, y } = b.pos(idx);
  const same = (xx: number, yy: number) => {
    const n = b.at(xx, yy);
    return !!n && isMatchable(n) && n.tile?.color === color;
  };
  let h = 1;
  for (let k = x - 1; same(k, y); k--) h++;
  for (let k = x + 1; same(k, y); k++) h++;
  let v = 1;
  for (let k = y - 1; same(x, k); k--) v++;
  for (let k = y + 1; same(x, k); k++) v++;
  return Math.max(h, v);
}

/** Une case fait partie d'une ligne de 3 ou plus. */
export function matchAt(b: Board, idx: number): boolean {
  return lineLength(b, idx) >= 3;
}

function swapTiles(b: Board, i: number, j: number): void {
  const a = b.get(i);
  const c = b.get(j);
  const t = a.tile;
  a.tile = c.tile;
  c.tile = t;
}

/** L'échange entre deux cases voisines est-il un coup valide ? */
export function isValidSwap(b: Board, i: number, j: number): boolean {
  const a = b.get(i);
  const c = b.get(j);
  if (!isMovable(a) || !isMovable(c) || !a.tile || !c.tile) return false;
  if (a.tile.special === 'phare' || c.tile.special === 'phare') return true;
  if (a.tile.special !== 'none' && c.tile.special !== 'none') return true;
  swapTiles(b, i, j);
  const ok = matchAt(b, i) || matchAt(b, j);
  swapTiles(b, i, j);
  return ok;
}

/** Liste de tous les coups valides. */
export function listMoves(b: Board): Move[] {
  const out: Move[] = [];
  for (let y = 0; y < b.h; y++) {
    for (let x = 0; x < b.w; x++) {
      const i = b.idx(x, y);
      if (x + 1 < b.w && isValidSwap(b, i, b.idx(x + 1, y))) out.push({ a: { x, y }, b: { x: x + 1, y } });
      if (y + 1 < b.h && isValidSwap(b, i, b.idx(x, y + 1))) out.push({ a: { x, y }, b: { x, y: y + 1 } });
    }
  }
  return out;
}

export function hasMove(b: Board): boolean {
  for (let y = 0; y < b.h; y++) {
    for (let x = 0; x < b.w; x++) {
      const i = b.idx(x, y);
      if (x + 1 < b.w && isValidSwap(b, i, b.idx(x + 1, y))) return true;
      if (y + 1 < b.h && isValidSwap(b, i, b.idx(x, y + 1))) return true;
    }
  }
  return false;
}

export function hasAnyMatch(b: Board): boolean {
  for (let i = 0; i < b.cells.length; i++) if (matchAt(b, i)) return true;
  return false;
}

export { swapTiles };
