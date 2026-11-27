import { type Board, isMatchable } from './board';
import type { Special } from './types';

export interface Run {
  dir: 'h' | 'v';
  cells: number[];
}

export interface MatchGroup {
  color: number;
  cells: number[];
  runs: Run[];
}

export interface SpecialPlan {
  idx: number;
  special: Special;
  color: number;
}

function colorAt(b: Board, x: number, y: number): number {
  const c = b.at(x, y);
  return c && isMatchable(c) && c.tile ? c.tile.color : -2;
}

/** Toutes les lignes de 3 tuiles identiques ou plus, horizontales et verticales. */
export function findRuns(b: Board): Run[] {
  const runs: Run[] = [];
  const scan = (dir: 'h' | 'v') => {
    const outer = dir === 'h' ? b.h : b.w;
    const inner = dir === 'h' ? b.w : b.h;
    for (let o = 0; o < outer; o++) {
      let start = 0;
      for (let i = 1; i <= inner; i++) {
        const cur = i < inner ? (dir === 'h' ? colorAt(b, i, o) : colorAt(b, o, i)) : -3;
        const first = dir === 'h' ? colorAt(b, start, o) : colorAt(b, o, start);
        if (cur !== first || first < 0) {
          if (first >= 0 && i - start >= 3) {
            const cells: number[] = [];
            for (let k = start; k < i; k++) cells.push(dir === 'h' ? b.idx(k, o) : b.idx(o, k));
            runs.push({ dir, cells });
          }
          start = i;
        }
      }
    }
  };
  scan('h');
  scan('v');
  return runs;
}

/** Regroupe les lignes qui partagent des cases (formes en L, T, +). */
export function findGroups(b: Board): MatchGroup[] {
  const runs = findRuns(b);
  const parent = runs.map((_, i) => i);
  const find = (i: number): number => {
    while (parent[i] !== i) i = parent[i] = parent[parent[i] as number] as number;
    return i;
  };
  const owner = new Map<number, number>();
  runs.forEach((run, i) => {
    for (const cell of run.cells) {
      const o = owner.get(cell);
      if (o === undefined) owner.set(cell, i);
      else parent[find(i)] = find(o);
    }
  });
  const byRoot = new Map<number, MatchGroup>();
  runs.forEach((run, i) => {
    const root = find(i);
    let g = byRoot.get(root);
    if (!g) {
      const first = run.cells[0] as number;
      g = { color: b.get(first).tile?.color ?? -1, cells: [], runs: [] };
      byRoot.set(root, g);
    }
    g.runs.push(run);
    for (const cell of run.cells) if (!g.cells.includes(cell)) g.cells.push(cell);
  });
  return [...byRoot.values()];
}

/**
 * Décide quel objet spécial naît d'un groupe :
 * 5 en ligne → Phare ; L/T → Bombe ; 4 en ligne → Fusée (dans l'axe de la ligne).
 * `preferred` : cases à privilégier (là où le joueur a déplacé une tuile).
 */
export function planSpecial(g: MatchGroup, preferred: readonly number[]): SpecialPlan | null {
  const maxLen = Math.max(...g.runs.map((r) => r.cells.length));
  const hasH = g.runs.some((r) => r.dir === 'h');
  const hasV = g.runs.some((r) => r.dir === 'v');
  let special: Special;
  if (maxLen >= 5) special = 'phare';
  else if (hasH && hasV) special = 'bomb';
  else if (maxLen === 4) special = g.runs[0]?.dir === 'h' ? 'rocketH' : 'rocketV';
  else return null;

  let idx = preferred.find((p) => g.cells.includes(p));
  if (idx === undefined) {
    if (hasH && hasV) {
      const h = new Set(g.runs.filter((r) => r.dir === 'h').flatMap((r) => r.cells));
      idx = g.runs.filter((r) => r.dir === 'v').flatMap((r) => r.cells).find((c) => h.has(c));
    }
    if (idx === undefined) {
      const longest = g.runs.reduce((a, r) => (r.cells.length > a.cells.length ? r : a));
      idx = longest.cells[Math.floor((longest.cells.length - 1) / 2)];
    }
  }
  return { idx: idx as number, special, color: special === 'phare' ? -1 : g.color };
}
