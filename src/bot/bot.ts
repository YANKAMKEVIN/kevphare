import { Game } from '../core/game';
import type { PlayableLevel } from '../core/level';
import { listMoves } from '../core/moves';
import { hashSeed } from '../core/rng';
import type { Move } from '../core/types';

/**
 * Bot joueur : simule chaque coup possible sur une copie de la partie (avec un aléa
 * de remplissage différent du vrai, pour ne pas « tricher ») et choisit le meilleur.
 */

const GOAL_WEIGHT = { collect: 12, sand: 30, crate: 34, net: 24 } as const;

function specialValue(g: Game): number {
  let v = 0;
  for (const c of g.board.cells) {
    const s = c.tile?.special;
    if (s === 'phare') v += 45;
    else if (s === 'bomb') v += 22;
    else if (s === 'rocketH' || s === 'rocketV') v += 16;
  }
  return v;
}

export function evaluate(before: Game, after: Game): number {
  if (after.status === 'won') return 1_000_000 + after.movesLeft * 1000 + after.score * 0.01;
  let v = 0;
  const pre = before.goals();
  after.goals().forEach((goal, i) => {
    const prev = pre[i];
    if (!prev) return;
    const useful = Math.min(goal.done, goal.target) - Math.min(prev.done, prev.target);
    v += useful * GOAL_WEIGHT[goal.goal.kind];
    if (goal.complete && !prev.complete) v += 60;
  });
  v += specialValue(after) - specialValue(before);
  v += (after.score - before.score) * 0.004;
  return v;
}

export function chooseMove(game: Game, decisionSeed: number): Move | null {
  const moves = listMoves(game.board);
  if (moves.length === 0) return null;
  let best: Move | null = null;
  let bestV = -Infinity;
  moves.forEach((m, k) => {
    for (const [a, b] of [
      [m.a, m.b],
      [m.b, m.a],
    ] as const) {
      const sim = game.clone(hashSeed(decisionSeed, k));
      const r = sim.play(a, b);
      if (!r.valid) continue;
      // Petit bonus aux coups bas : plus de chances de cascades.
      const v = evaluate(game, sim) + (a.y + b.y) * 0.05;
      if (v > bestV) {
        bestV = v;
        best = { a, b };
      }
    }
  });
  return best;
}

export interface BotRun {
  won: boolean;
  score: number;
  stars: number;
  movesUsed: number;
}

/** Joue un niveau entier, bouquet final compris. */
export function playLevel(level: PlayableLevel, seed: number): BotRun {
  const game = new Game(level, seed);
  let turn = 0;
  while (game.status === 'playing') {
    const m = chooseMove(game, hashSeed(seed, 'bot', turn++));
    if (!m) throw new Error(`Bot bloqué au niveau ${level.id}`);
    game.play(m.a, m.b);
  }
  if (game.status === 'won') game.finale();
  return { won: game.status === 'won', score: game.score, stars: game.starsFor(), movesUsed: game.movesUsed };
}
