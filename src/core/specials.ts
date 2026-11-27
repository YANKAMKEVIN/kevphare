import { type Board, isMatchable } from './board';
import type { Special } from './types';

export type BlastKind = 'row' | 'col' | 'area' | 'color' | 'all';

export interface Blast {
  kind: BlastKind;
  x: number;
  y: number;
  radius?: number;
  color?: number;
  targets?: number[];
}

export function rowCells(b: Board, y: number): number[] {
  const out: number[] = [];
  if (y < 0 || y >= b.h) return out;
  for (let x = 0; x < b.w; x++) if (!b.get(b.idx(x, y)).void) out.push(b.idx(x, y));
  return out;
}

export function colCells(b: Board, x: number): number[] {
  const out: number[] = [];
  if (x < 0 || x >= b.w) return out;
  for (let y = 0; y < b.h; y++) if (!b.get(b.idx(x, y)).void) out.push(b.idx(x, y));
  return out;
}

export function areaCells(b: Board, cx: number, cy: number, r: number): number[] {
  const out: number[] = [];
  for (let y = cy - r; y <= cy + r; y++) {
    for (let x = cx - r; x <= cx + r; x++) {
      const c = b.at(x, y);
      if (c && !c.void) out.push(b.idx(x, y));
    }
  }
  return out;
}

export function colorCells(b: Board, color: number): number[] {
  const out: number[] = [];
  b.cells.forEach((c, i) => {
    if (isMatchable(c) && c.tile?.color === color) out.push(i);
  });
  return out;
}

export function allCells(b: Board): number[] {
  const out: number[] = [];
  b.cells.forEach((c, i) => {
    if (!c.void) out.push(i);
  });
  return out;
}

/** Couleur la plus présente (égalité : la plus petite), ou -1 s'il n'y en a aucune. */
export function mostCommonColor(b: Board): number {
  const counts = new Map<number, number>();
  for (const c of b.cells) {
    if (isMatchable(c) && c.tile) counts.set(c.tile.color, (counts.get(c.tile.color) ?? 0) + 1);
  }
  let best = -1;
  let bestN = 0;
  for (const [color, n] of [...counts.entries()].sort((a, z) => a[0] - z[0])) {
    if (n > bestN) {
      best = color;
      bestN = n;
    }
  }
  return best;
}

/** Cases touchées quand un objet spécial se déclenche seul. */
export function triggerBlast(b: Board, idx: number, special: Special): Blast | null {
  const { x, y } = b.pos(idx);
  switch (special) {
    case 'rocketH':
      return { kind: 'row', x, y, targets: rowCells(b, y) };
    case 'rocketV':
      return { kind: 'col', x, y, targets: colCells(b, x) };
    case 'bomb':
      return { kind: 'area', x, y, radius: 1, targets: areaCells(b, x, y, 1) };
    case 'phare': {
      const color = mostCommonColor(b);
      return { kind: 'color', x, y, color, targets: color >= 0 ? colorCells(b, color) : [] };
    }
    default:
      return null;
  }
}

export function isRocket(s: Special): boolean {
  return s === 'rocketH' || s === 'rocketV';
}
