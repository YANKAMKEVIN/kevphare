import type { Board } from './board';
import type { ClearEvent, GameEvent } from './events';
import { applyGravity } from './gravity';
import { findGroups, planSpecial, type SpecialPlan } from './matches';
import type { Rng } from './rng';
import { type Blast, triggerBlast } from './specials';
import { POINTS, type Stats } from './stats';

export interface ClearRequest {
  /** Cases touchées (alignements ou explosions). */
  hits: number[];
  /** Cases issues d'un alignement : elles abîment les caisses voisines. */
  matchCells: number[];
  /** Tuiles retirées sans déclencher leur effet (objets combinés). */
  consumed: number[];
  /** Objets spéciaux à créer après l'effacement. */
  create: SpecialPlan[];
  blasts: Blast[];
}

export interface ResolveCtx {
  board: Board;
  rng: Rng;
  colors: number;
  stats: Stats;
}

const NEIGHBORS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;

/** Applique un effacement (avec réactions en chaîne des objets spéciaux) et renvoie l'événement. */
export function applyClear(ctx: ResolveCtx, req: ClearRequest, cascade: number): ClearEvent {
  const { board: b, stats } = ctx;
  const mult = 1 + cascade * 0.5;
  const ev: ClearEvent = {
    kind: 'clear',
    cascade,
    removed: [],
    created: [],
    crates: [],
    sand: [],
    nets: [],
    blasts: [...req.blasts],
    scoreGain: 0,
  };
  const matchSet = new Set(req.matchCells);
  const hit = new Set<number>();
  const crateHit = new Set<number>();
  let gain = 0;

  const damageCrate = (idx: number) => {
    const c = b.get(idx);
    if (c.crate <= 0 || crateHit.has(idx)) return;
    crateHit.add(idx);
    c.crate--;
    gain += POINTS.crateHit;
    if (c.crate === 0) {
      stats.cratesBroken++;
      gain += POINTS.crateBroken;
    }
    ev.crates.push({ ...b.pos(idx), hp: c.crate });
  };

  const removeTile = (idx: number, byMatch: boolean): void => {
    const c = b.get(idx);
    const t = c.tile;
    if (!t) return;
    c.tile = null;
    ev.removed.push({ id: t.id, ...b.pos(idx), color: t.color, special: t.special, byMatch });
    if (t.color >= 0) stats.collected[t.color] = (stats.collected[t.color] ?? 0) + 1;
    gain += (byMatch ? POINTS.matchTile : POINTS.blastTile) * mult;
    if (c.net > 0) {
      c.net--;
      stats.netsBroken++;
      gain += POINTS.net;
      ev.nets.push({ ...b.pos(idx), layers: c.net });
    }
    if (c.sand > 0) {
      c.sand--;
      stats.sandCleared++;
      gain += POINTS.sandLayer;
      ev.sand.push({ ...b.pos(idx), layers: c.sand });
    }
  };

  for (const idx of req.consumed) {
    hit.add(idx);
    removeTile(idx, false);
  }

  const queue = [...req.hits];
  while (queue.length > 0) {
    const idx = queue.shift() as number;
    if (hit.has(idx)) continue;
    hit.add(idx);
    const c = b.get(idx);
    if (c.void) continue;
    if (c.crate > 0) {
      damageCrate(idx);
      continue;
    }
    const t = c.tile;
    if (!t) continue;
    removeTile(idx, matchSet.has(idx));
    if (t.special !== 'none') {
      stats.specialsTriggered++;
      const blast = triggerBlast(b, idx, t.special);
      if (blast) {
        ev.blasts.push(blast);
        for (const target of blast.targets ?? []) if (!hit.has(target)) queue.push(target);
      }
    }
  }

  for (const idx of matchSet) {
    const { x, y } = b.pos(idx);
    for (const [dx, dy] of NEIGHBORS) {
      const n = b.at(x + dx, y + dy);
      if (n && n.crate > 0) damageCrate(b.idx(x + dx, y + dy));
    }
  }

  for (const plan of req.create) {
    const c = b.get(plan.idx);
    if (c.tile || c.void || c.crate > 0) continue;
    const tile = b.makeTile(plan.color, plan.special);
    c.tile = tile;
    stats.specialsCreated++;
    gain += POINTS.specialCreated;
    ev.created.push({ ...b.pos(plan.idx), tile });
  }

  ev.scoreGain = Math.round(gain);
  stats.score += ev.scoreGain;
  return ev;
}

/** Transforme les alignements présents en demande d'effacement. */
export function matchRequest(b: Board, preferred: readonly number[]): ClearRequest | null {
  const groups = findGroups(b);
  if (groups.length === 0) return null;
  const hits: number[] = [];
  const create: SpecialPlan[] = [];
  for (const g of groups) {
    hits.push(...g.cells);
    const plan = planSpecial(g, preferred);
    if (plan) create.push(plan);
  }
  return { hits, matchCells: [...hits], consumed: [], create, blasts: [] };
}

/**
 * Boucle de résolution : effacement → gravité → nouveaux alignements… jusqu'à stabilité.
 */
export function resolveChain(ctx: ResolveCtx, first: ClearRequest, events: GameEvent[]): void {
  let req: ClearRequest | null = first;
  let cascade = 0;
  while (req) {
    if (cascade > 200) throw new Error('Résolution : trop de cascades');
    events.push(applyClear(ctx, req, cascade));
    events.push(applyGravity(ctx.board, ctx.rng, ctx.colors));
    ctx.stats.maxCascade = Math.max(ctx.stats.maxCascade, cascade);
    cascade++;
    req = matchRequest(ctx.board, []);
  }
}
