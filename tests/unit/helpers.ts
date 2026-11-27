import { Board } from '../../src/core/board';
import type { PlayableLevel } from '../../src/core/level';
import type { Special } from '../../src/core/types';

/**
 * Construit une grille à partir de jetons séparés par des espaces :
 * `0`..`5` couleur · suffixes `h` `v` `b` (fusée H/V, bombe) · `n` filet · `s` sable · `P` phare
 * · `#` trou · `c1`/`c2` caisse · `_` case vide.
 */
export function fromRows(rows: string[]): Board {
  const grid = rows.map((r) => r.trim().split(/\s+/));
  const h = grid.length;
  const w = grid[0]?.length ?? 0;
  const b = new Board(w, h);
  grid.forEach((row, y) =>
    row.forEach((tok, x) => {
      const i = b.idx(x, y);
      const base = { x, y, tile: null, sand: 0, crate: 0, net: 0 };
      if (tok === '#') {
        b.cells[i] = { ...base, void: true };
        return;
      }
      const cell = { ...base, void: false } as (typeof b.cells)[number];
      b.cells[i] = cell;
      if (tok.startsWith('c')) {
        cell.crate = Number(tok.slice(1) || '1');
        return;
      }
      if (tok === '_') return;
      if (tok.startsWith('P')) {
        cell.tile = b.makeTile(-1, 'phare');
        return;
      }
      const color = Number(tok[0]);
      let special: Special = 'none';
      if (tok.includes('h')) special = 'rocketH';
      if (tok.includes('v')) special = 'rocketV';
      if (tok.includes('b')) special = 'bomb';
      if (tok.includes('n')) cell.net = 1;
      if (tok.includes('s')) cell.sand = 1;
      cell.tile = b.makeTile(color, special);
    }),
  );
  return b;
}

/** Représentation texte compacte (couleurs seulement, `.` vide, `#` trou, `X` caisse). */
export function colorsOf(b: Board): string[] {
  const out: string[] = [];
  for (let y = 0; y < b.h; y++) {
    let s = '';
    for (let x = 0; x < b.w; x++) {
      const c = b.get(b.idx(x, y));
      s += c.void ? '#' : c.crate ? 'X' : c.tile ? (c.tile.special === 'phare' ? 'P' : String(c.tile.color)) : '.';
    }
    out.push(s);
  }
  return out;
}

export function testLevel(over: Partial<PlayableLevel> = {}): PlayableLevel {
  return {
    id: 999,
    chapter: 1,
    layout: Array(8).fill('........'),
    colors: 5,
    goals: [{ kind: 'collect', color: 0, count: 10 }],
    moves: 20,
    stars: [3000, 6000],
    ...over,
  };
}
