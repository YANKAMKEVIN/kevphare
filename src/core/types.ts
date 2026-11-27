/** Types fondamentaux du moteur de match-3. Aucun accès au DOM ici. */

export type Special = 'none' | 'rocketH' | 'rocketV' | 'bomb' | 'phare';

/** Couleur des tuiles normales : 0..5. Le Phare (bombe couleur) n'a pas de couleur. */
export const PHARE_COLOR = -1;
export const MAX_COLORS = 6;

export interface Tile {
  readonly id: number;
  color: number;
  special: Special;
}

export interface Cell {
  readonly x: number;
  readonly y: number;
  /** Case hors plateau (trou dans la forme). */
  readonly void: boolean;
  tile: Tile | null;
  /** Couches de sable sous la tuile (0..2). */
  sand: number;
  /** Points de vie d'une caisse (0 = pas de caisse). Une caisse occupe la case. */
  crate: number;
  /** Couches de filet : la tuile ne peut ni bouger ni tomber. */
  net: number;
}

export interface Pos {
  x: number;
  y: number;
}

export interface Move {
  a: Pos;
  b: Pos;
}

export function samePos(a: Pos, b: Pos): boolean {
  return a.x === b.x && a.y === b.y;
}

export function isAdjacent(a: Pos, b: Pos): boolean {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1;
}
