import { Board, isMatchable } from './board';
import { hasMove, matchAt } from './moves';
import type { Rng } from './rng';

export type GoalDef =
  | { kind: 'collect'; color: number; count: number }
  | { kind: 'sand' }
  | { kind: 'crate' }
  | { kind: 'net' };

export interface LevelDef {
  id: number;
  chapter: number;
  /**
   * Plan de la grille, une chaîne par ligne :
   * `.` case normale · `#` trou · `s`/`S` sable 1/2 couches · `c`/`C` caisse 1/2 PV · `n` tuile sous filet
   * · `m` sable + filet.
   */
  layout: string[];
  colors: number;
  goals: GoalDef[];
  /** Nombre de coups de base, avant calibrage par le bot. */
  moves: number;
  /** Petite phrase d'introduction du niveau (facultative). */
  tip?: string;
}

/** Un niveau prêt à jouer : coups et paliers d'étoiles calibrés. */
export interface PlayableLevel extends LevelDef {
  stars: [number, number];
}

const VALID = new Set(['.', '#', 's', 'S', 'c', 'C', 'n', 'm']);

export function validateLayout(def: LevelDef): string[] {
  const errors: string[] = [];
  const w = def.layout[0]?.length ?? 0;
  if (w < 5 || w > 9) errors.push(`niveau ${def.id} : largeur ${w} hors limites`);
  if (def.layout.length < 5 || def.layout.length > 10) errors.push(`niveau ${def.id} : hauteur hors limites`);
  def.layout.forEach((row, y) => {
    if (row.length !== w) errors.push(`niveau ${def.id} : ligne ${y} de longueur ${row.length}`);
    for (const ch of row) if (!VALID.has(ch)) errors.push(`niveau ${def.id} : caractère « ${ch} » inconnu`);
  });
  if (def.colors < 3 || def.colors > 6) errors.push(`niveau ${def.id} : ${def.colors} couleurs`);
  if (def.goals.length === 0) errors.push(`niveau ${def.id} : aucun objectif`);
  const text = def.layout.join('');
  for (const g of def.goals) {
    if (g.kind === 'collect' && (g.color < 0 || g.color >= def.colors)) errors.push(`niveau ${def.id} : couleur ${g.color} absente`);
    if (g.kind === 'sand' && !/[sSm]/.test(text)) errors.push(`niveau ${def.id} : objectif sable sans sable`);
    if (g.kind === 'crate' && !/[cC]/.test(text)) errors.push(`niveau ${def.id} : objectif caisse sans caisse`);
    if (g.kind === 'net' && !/[nm]/.test(text)) errors.push(`niveau ${def.id} : objectif filet sans filet`);
  }
  return errors;
}

/** Construit la grille initiale : aucune ligne toute faite, au moins un coup possible. */
export function buildBoard(def: LevelDef, rng: Rng): Board {
  const w = def.layout[0]?.length ?? 0;
  const h = def.layout.length;
  for (let attempt = 0; attempt < 200; attempt++) {
    const b = new Board(w, h);
    const cells = def.layout.map((row, y) =>
      [...row].map((ch, x) => ({
        x,
        y,
        void: ch === '#',
        tile: null,
        sand: ch === 's' || ch === 'm' ? 1 : ch === 'S' ? 2 : 0,
        crate: ch === 'c' ? 1 : ch === 'C' ? 2 : 0,
        net: ch === 'n' || ch === 'm' ? 1 : 0,
      })),
    );
    cells.flat().forEach((c, i) => {
      b.cells[i] = c;
    });
    for (const c of b.cells) {
      if (c.void || c.crate > 0) continue;
      const i = b.idx(c.x, c.y);
      const order = rng.shuffle([...Array(def.colors).keys()]);
      for (const color of order) {
        c.tile = b.makeTile(color);
        if (!matchAt(b, i)) break;
        b.nextId--;
        c.tile = null;
      }
      if (!c.tile) c.tile = b.makeTile(order[0] as number);
    }
    const clean = b.cells.every((c, i) => !isMatchable(c) || !matchAt(b, i));
    if (clean && hasMove(b)) return b;
  }
  throw new Error(`Impossible de générer le niveau ${def.id}`);
}
