import type { Board } from './board';
import type { ConvertEvent, GameEvent } from './events';
import type { GoalDef, PlayableLevel } from './level';
import { buildBoard } from './level';
import { hasMove, isValidSwap, swapTiles } from './moves';
import { type ClearRequest, matchRequest, type ResolveCtx, resolveChain } from './resolve';
import { Rng } from './rng';
import { shuffleBoard } from './shuffle';
import { allCells, areaCells, type Blast, colCells, colorCells, isRocket, rowCells } from './specials';
import { cloneStats, emptyStats, type Stats } from './stats';
import { isAdjacent, type Pos, type Tile } from './types';

export type GameStatus = 'playing' | 'won' | 'lost';

export interface GoalProgress {
  goal: GoalDef;
  done: number;
  target: number;
  complete: boolean;
}

export interface PlayResult {
  valid: boolean;
  events: GameEvent[];
}

/** Une partie d'un niveau : état complet, règles et objectifs. */
export class Game {
  board: Board;
  rng: Rng;
  movesLeft: number;
  movesUsed = 0;
  stats: Stats = emptyStats();
  status: GameStatus = 'playing';
  private initialCounts: Record<'sand' | 'crate' | 'net', number>;

  constructor(
    readonly level: PlayableLevel,
    seed: number,
  ) {
    this.rng = new Rng(seed);
    this.board = buildBoard(level, this.rng);
    this.movesLeft = level.moves;
    this.initialCounts = {
      sand: this.board.count('sand'),
      crate: this.countCrates(),
      net: this.board.count('net'),
    };
  }

  /** Partie sur une grille donnée (tests, outils). */
  static fromBoard(level: PlayableLevel, board: Board, seed: number): Game {
    const g = new Game({ ...level, layout: Array(5).fill('.....'), goals: level.goals.filter((x) => x.kind === 'collect') }, seed);
    Object.defineProperty(g, 'level', { value: level });
    g.board = board;
    g.initialCounts = { sand: board.count('sand'), crate: g.countCrates(), net: board.count('net') };
    return g;
  }

  private countCrates(): number {
    return this.board.cells.filter((c) => c.crate > 0).length;
  }

  get score(): number {
    return this.stats.score;
  }

  goals(): GoalProgress[] {
    return this.level.goals.map((goal) => {
      let done = 0;
      let target = 0;
      switch (goal.kind) {
        case 'collect':
          target = goal.count;
          done = Math.min(target, this.stats.collected[goal.color] ?? 0);
          break;
        case 'sand':
          target = this.initialCounts.sand;
          done = target - this.board.count('sand');
          break;
        case 'crate':
          target = this.initialCounts.crate;
          done = target - this.countCrates();
          break;
        case 'net':
          target = this.initialCounts.net;
          done = target - this.board.count('net');
          break;
      }
      return { goal, done, target, complete: done >= target };
    });
  }

  allGoalsComplete(): boolean {
    return this.goals().every((g) => g.complete);
  }

  starsFor(score = this.score): number {
    if (this.status !== 'won') return 0;
    const [s2, s3] = this.level.stars;
    return score >= s3 ? 3 : score >= s2 ? 2 : 1;
  }

  canSwap(a: Pos, b: Pos): boolean {
    if (this.status !== 'playing' || !isAdjacent(a, b)) return false;
    if (!this.board.inside(a.x, a.y) || !this.board.inside(b.x, b.y)) return false;
    return isValidSwap(this.board, this.board.idx(a.x, a.y), this.board.idx(b.x, b.y));
  }

  private ctx(): ResolveCtx {
    return { board: this.board, rng: this.rng, colors: this.level.colors, stats: this.stats };
  }

  /** Joue l'échange de `a` (tuile déplacée) vers `b`. */
  play(a: Pos, b: Pos): PlayResult {
    if (!this.canSwap(a, b)) {
      const plausible = this.status === 'playing' && isAdjacent(a, b);
      return { valid: false, events: plausible ? [{ kind: 'swap', a, b, valid: false }] : [] };
    }
    const bd = this.board;
    const ia = bd.idx(a.x, a.y);
    const ib = bd.idx(b.x, b.y);
    swapTiles(bd, ia, ib);
    const events: GameEvent[] = [{ kind: 'swap', a, b, valid: true }];
    this.movesLeft--;
    this.movesUsed++;

    const first = this.comboRequest(ib, ia, events) ?? matchRequest(bd, [ib, ia]);
    if (!first) throw new Error('Coup validé sans effet');
    resolveChain(this.ctx(), first, events);
    this.afterResolution(events);
    return { valid: true, events };
  }

  /** Effet d'un échange impliquant des objets spéciaux. `ib` = case d'arrivée de la tuile déplacée. */
  private comboRequest(ib: number, ia: number, events: GameEvent[]): ClearRequest | null {
    const bd = this.board;
    const tb = bd.get(ib).tile as Tile;
    const ta = bd.get(ia).tile as Tile;
    const { x, y } = bd.pos(ib);
    const req = (hits: number[], consumed: number[], blasts: Blast[]): ClearRequest => ({
      hits,
      matchCells: [],
      consumed,
      create: [],
      blasts,
    });

    const phareIdx = tb.special === 'phare' ? ib : ta.special === 'phare' ? ia : -1;
    if (phareIdx >= 0) {
      const otherIdx = phareIdx === ib ? ia : ib;
      const other = bd.get(otherIdx).tile as Tile;
      const pp = bd.pos(phareIdx);
      if (other.special === 'phare') {
        return req(allCells(bd), [phareIdx, otherIdx], [{ kind: 'all', ...pp }]);
      }
      const targets = colorCells(bd, other.color);
      if (other.special !== 'none') {
        const convert: ConvertEvent = { kind: 'convert', tiles: [], source: pp };
        for (const idx of targets) {
          const t = bd.get(idx).tile as Tile;
          if (t.special !== 'none' || idx === otherIdx) continue;
          t.special = isRocket(other.special) ? (this.rng.next() < 0.5 ? 'rocketH' : 'rocketV') : other.special;
          convert.tiles.push({ ...bd.pos(idx), tile: { ...t } });
        }
        events.push(convert);
      }
      return req(targets, [phareIdx], [{ kind: 'color', ...pp, color: other.color, targets }]);
    }

    if (ta.special === 'none' || tb.special === 'none') return null;
    const rockets = [ta, tb].filter((t) => isRocket(t.special)).length;
    const consumed = [ia, ib];
    if (rockets === 2) {
      const hits = [...rowCells(bd, y), ...colCells(bd, x)];
      return req(hits, consumed, [
        { kind: 'row', x, y },
        { kind: 'col', x, y },
      ]);
    }
    if (rockets === 1) {
      const hits: number[] = [];
      const blasts: Blast[] = [];
      for (let d = -1; d <= 1; d++) {
        hits.push(...rowCells(bd, y + d), ...colCells(bd, x + d));
        if (y + d >= 0 && y + d < bd.h) blasts.push({ kind: 'row', x, y: y + d });
        if (x + d >= 0 && x + d < bd.w) blasts.push({ kind: 'col', x: x + d, y });
      }
      return req(hits, consumed, blasts);
    }
    return req(areaCells(bd, x, y, 2), consumed, [{ kind: 'area', x, y, radius: 2 }]);
  }

  private afterResolution(events: GameEvent[]): void {
    if (this.allGoalsComplete()) {
      this.status = 'won';
      return;
    }
    if (this.movesLeft <= 0) {
      this.status = 'lost';
      return;
    }
    if (hasMove(this.board)) return;
    const shuffle = shuffleBoard(this.board, this.rng, this.level.colors);
    events.push(shuffle);
    // Grille définitivement bloquée (impossible avec les niveaux actuels) : la partie
    // s'arrête comme une défaite plutôt que de laisser le joueur sans aucun coup.
    if (shuffle.stuck) this.status = 'lost';
  }

  /**
   * Bouquet final après une victoire : chaque coup restant devient une fusée qui part,
   * puis les objets spéciaux restants se déclenchent. Rapporte des points.
   */
  finale(maxRockets = 12): GameEvent[] {
    const events: GameEvent[] = [];
    if (this.status !== 'won') return events;
    const bd = this.board;
    let rockets = Math.min(this.movesLeft, maxRockets);
    const bonusMoves = this.movesLeft;
    while (rockets-- > 0) {
      const candidates: number[] = [];
      bd.cells.forEach((c, i) => {
        if (c.tile && c.tile.special === 'none' && c.tile.color >= 0 && c.crate === 0) candidates.push(i);
      });
      if (candidates.length === 0) break;
      const idx = this.rng.pick(candidates);
      const t = bd.get(idx).tile as Tile;
      t.special = this.rng.next() < 0.5 ? 'rocketH' : 'rocketV';
      events.push({ kind: 'convert', tiles: [{ ...bd.pos(idx), tile: { ...t } }], source: null });
      resolveChain(this.ctx(), { hits: [idx], matchCells: [], consumed: [], create: [], blasts: [] }, events);
    }
    for (let guard = 0; guard < 30; guard++) {
      const idx = bd.cells.findIndex((c) => c.tile && c.tile.special !== 'none');
      if (idx < 0) break;
      resolveChain(this.ctx(), { hits: [idx], matchCells: [], consumed: [], create: [], blasts: [] }, events);
    }
    this.stats.score += bonusMoves * 100;
    this.movesLeft = 0;
    return events;
  }

  /** Copie indépendante (pour le bot). `seed` remplace l'aléa des futures tuiles. */
  clone(seed?: number): Game {
    const g = Object.create(Game.prototype) as Game;
    Object.assign(g, this);
    g.board = this.board.clone();
    g.rng = seed === undefined ? this.rng.clone() : new Rng(seed);
    g.stats = cloneStats(this.stats);
    g.initialCounts = { ...this.initialCounts };
    return g;
  }
}
