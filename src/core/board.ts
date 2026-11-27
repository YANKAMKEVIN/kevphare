import type { Cell, Pos, Special, Tile } from './types';

/** Grille de jeu. Les cellules sont stockées ligne par ligne (index = y * w + x). */
export class Board {
  readonly cells: Cell[];
  nextId: number;

  constructor(
    readonly w: number,
    readonly h: number,
    cells?: Cell[],
    nextId = 1,
  ) {
    this.cells = cells ?? Board.emptyCells(w, h);
    this.nextId = nextId;
    if (this.cells.length !== w * h) throw new Error('Taille de grille incohérente');
  }

  private static emptyCells(w: number, h: number): Cell[] {
    const out: Cell[] = [];
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) out.push({ x, y, void: false, tile: null, sand: 0, crate: 0, net: 0 });
    }
    return out;
  }

  inside(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.w && y < this.h;
  }

  idx(x: number, y: number): number {
    return y * this.w + x;
  }

  pos(idx: number): Pos {
    return { x: idx % this.w, y: Math.floor(idx / this.w) };
  }

  at(x: number, y: number): Cell | undefined {
    return this.inside(x, y) ? this.cells[this.idx(x, y)] : undefined;
  }

  get(idx: number): Cell {
    const c = this.cells[idx];
    if (!c) throw new Error(`Case hors grille : ${idx}`);
    return c;
  }

  makeTile(color: number, special: Special = 'none'): Tile {
    return { id: this.nextId++, color, special };
  }

  clone(): Board {
    const cells = this.cells.map((c) => ({ ...c, tile: c.tile ? { ...c.tile } : null }));
    return new Board(this.w, this.h, cells, this.nextId);
  }

  /** Nombre total d'éléments d'un type d'obstacle restant. */
  count(kind: 'sand' | 'crate' | 'net'): number {
    let n = 0;
    for (const c of this.cells) n += c[kind];
    return n;
  }
}

/** La case peut recevoir une tuile (ni trou, ni caisse). */
export function canHoldTile(c: Cell): boolean {
  return !c.void && c.crate === 0;
}

/** La tuile de la case peut être échangée ou tomber. */
export function isMovable(c: Cell): boolean {
  return !c.void && c.crate === 0 && c.net === 0 && c.tile !== null;
}

/** La case bloque la chute des tuiles situées au-dessus. */
export function blocksFall(c: Cell): boolean {
  return c.crate > 0 || (c.net > 0 && c.tile !== null);
}

export function isMatchable(c: Cell): boolean {
  return !c.void && c.crate === 0 && c.tile !== null && c.tile.color >= 0;
}
