import { describe, expect, it } from 'vitest';
import type { ClearEvent } from '../../src/core/events';
import { Game } from '../../src/core/game';
import { hasAnyMatch, hasMove, listMoves } from '../../src/core/moves';
import { fromRows, testLevel } from './helpers';

const clears = (evs: { kind: string }[]) => evs.filter((e): e is ClearEvent => e.kind === 'clear');

describe('Game : coups de base', () => {
  it('génère une grille propre avec au moins un coup', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const g = new Game(testLevel(), seed);
      expect(hasAnyMatch(g.board)).toBe(false);
      expect(hasMove(g.board)).toBe(true);
    }
  });
  it('refuse un échange sans alignement et ne consomme pas de coup', () => {
    const g = Game.fromBoard(testLevel(), fromRows(['0 1 2', '3 4 0', '1 2 3']), 1);
    const r = g.play({ x: 0, y: 0 }, { x: 1, y: 0 });
    expect(r.valid).toBe(false);
    expect(r.events).toEqual([{ kind: 'swap', a: { x: 0, y: 0 }, b: { x: 1, y: 0 }, valid: false }]);
    expect(g.movesLeft).toBe(20);
    expect(g.play({ x: 0, y: 0 }, { x: 2, y: 2 }).events).toEqual([]);
  });
  it('un alignement simple efface, compte et fait tomber', () => {
    const g = Game.fromBoard(testLevel(), fromRows(['1 2 3 4', '0 0 1 0', '2 3 4 1']), 5);
    const r = g.play({ x: 3, y: 1 }, { x: 2, y: 1 });
    expect(r.valid).toBe(true);
    expect(g.movesLeft).toBe(19);
    expect(g.stats.collected[0]).toBeGreaterThanOrEqual(3);
    expect(r.events[1]?.kind).toBe('clear');
    expect(r.events[2]?.kind).toBe('fall');
    expect(g.score).toBeGreaterThan(0);
  });
  it('4 en ligne crée une fusée là où la tuile arrive', () => {
    const g = Game.fromBoard(testLevel(), fromRows(['1 1 2 1', '3 4 1 5', '4 5 3 4']), 2);
    const r = g.play({ x: 2, y: 1 }, { x: 2, y: 0 });
    const first = clears(r.events)[0]!;
    expect(first.created).toHaveLength(1);
    expect(first.created[0]).toMatchObject({ x: 2, y: 0 });
    expect(first.created[0]?.tile.special).toBe('rocketH');
  });
});

describe('Game : objets spéciaux et combinaisons', () => {
  it('une fusée horizontale déclenchée par un alignement efface sa ligne', () => {
    const g = Game.fromBoard(testLevel(), fromRows(['0h 0 3 0 4 5', '1 2 4 3 5 1', '2 3 5 4 1 2']), 3);
    const r = g.play({ x: 3, y: 0 }, { x: 2, y: 0 });
    const first = clears(r.events)[0]!;
    expect(first.blasts.some((b) => b.kind === 'row')).toBe(true);
    expect(first.removed.filter((t) => t.y === 0)).toHaveLength(6);
  });
  it('phare + tuile normale efface toute la couleur', () => {
    const g = Game.fromBoard(testLevel(), fromRows(['P 2 1 2', '3 4 2 4', '2 1 3 1']), 4);
    const r = g.play({ x: 0, y: 0 }, { x: 1, y: 0 });
    const first = clears(r.events)[0]!;
    expect(first.removed.filter((t) => t.color === 2)).toHaveLength(4);
    expect(first.removed.some((t) => t.special === 'phare')).toBe(true);
  });
  it('phare + fusée transforme la couleur en fusées', () => {
    const g = Game.fromBoard(testLevel(), fromRows(['P 2h 1 3', '3 4 2 4', '2 1 3 1']), 4);
    const r = g.play({ x: 1, y: 0 }, { x: 0, y: 0 });
    expect(r.events.some((e) => e.kind === 'convert')).toBe(true);
    expect(g.stats.specialsTriggered).toBeGreaterThanOrEqual(3);
  });
  it('phare + phare vide tout le plateau', () => {
    const g = Game.fromBoard(testLevel(), fromRows(['P P 1', '3 4 2', '2 1 3']), 4);
    const r = g.play({ x: 0, y: 0 }, { x: 1, y: 0 });
    expect(clears(r.events)[0]!.removed).toHaveLength(9);
  });
  it('fusée + fusée : une croix', () => {
    const g = Game.fromBoard(testLevel(), fromRows(['1 2 3 4', '2 0h 1v 3', '3 4 2 1', '4 1 3 2']), 6);
    const r = g.play({ x: 1, y: 1 }, { x: 2, y: 1 });
    const first = clears(r.events)[0]!;
    expect(first.blasts.map((b) => b.kind).sort()).toEqual(['col', 'row']);
    expect(first.removed.length).toBe(7);
  });
  it('fusée + bombe : trois lignes et trois colonnes', () => {
    const g = Game.fromBoard(testLevel(), fromRows(['1 2 3 4 0', '2 0h 1b 3 1', '3 4 2 1 2', '4 1 3 2 3', '0 1 2 3 4']), 6);
    const r = g.play({ x: 1, y: 1 }, { x: 2, y: 1 });
    expect(clears(r.events)[0]!.blasts.length).toBe(6);
  });
  it('bombe + bombe : grande explosion 5×5', () => {
    const rows = ['1 2 3 4 0 1', '2 3 0b 1b 2 3', '3 4 2 1 2 4', '4 1 3 2 3 0', '0 1 2 3 4 1', '2 3 4 0 1 2'];
    const g = Game.fromBoard(testLevel(), fromRows(rows), 6);
    const r = g.play({ x: 2, y: 1 }, { x: 3, y: 1 });
    expect(clears(r.events)[0]!.removed.length).toBe(20);
  });
  it('une bombe déclenchée efface 3×3 en réaction en chaîne', () => {
    const g = Game.fromBoard(testLevel(), fromRows(['1 2 3 0', '2 0b 0 4', '3 4 1 2', '4 1 3 2']), 6);
    const r = g.play({ x: 3, y: 0 }, { x: 3, y: 1 });
    const first = clears(r.events)[0]!;
    expect(first.blasts.some((b) => b.kind === 'area')).toBe(true);
    expect(first.removed.length).toBeGreaterThanOrEqual(10);
  });
});

describe('Game : obstacles et objectifs', () => {
  it('les caisses voisines d’un alignement perdent un PV, le sable disparaît', () => {
    const lvl = testLevel({ goals: [{ kind: 'crate' }, { kind: 'sand' }] });
    const g = Game.fromBoard(lvl, fromRows(['c2 3 c1 4', '0s 0s 1s 0', '2 3 4 1']), 7);
    const r = g.play({ x: 3, y: 1 }, { x: 2, y: 1 });
    const first = clears(r.events)[0]!;
    expect(first.crates).toEqual([
      { x: 0, y: 0, hp: 1 },
      { x: 2, y: 0, hp: 0 },
    ]);
    expect(first.sand).toHaveLength(3);
    expect(g.board.count('sand')).toBe(0);
    const goals = g.goals();
    expect(goals[0]?.done).toBeGreaterThanOrEqual(1);
    expect(goals[1]?.complete).toBe(true);
  });
  it('une tuile sous filet ne bouge pas mais s’aligne', () => {
    const lvl = testLevel({ goals: [{ kind: 'net' }] });
    const g = Game.fromBoard(lvl, fromRows(['0n 0 1 0', '2 3 4 1', '3 4 1 2']), 8);
    expect(g.canSwap({ x: 0, y: 0 }, { x: 0, y: 1 })).toBe(false);
    g.play({ x: 3, y: 0 }, { x: 2, y: 0 });
    expect(g.board.count('net')).toBe(0);
    expect(g.status).toBe('won');
  });
  it('victoire puis bouquet final qui rapporte des points', () => {
    const lvl = testLevel({ goals: [{ kind: 'collect', color: 0, count: 3 }] });
    const g = Game.fromBoard(lvl, fromRows(['1 2 3 4 1', '0 0 1 0 2', '2 3 4 1 3', '3 4 1 2 4']), 9);
    g.play({ x: 3, y: 1 }, { x: 2, y: 1 });
    expect(g.status).toBe('won');
    const before = g.score;
    const evs = g.finale();
    expect(evs.some((e) => e.kind === 'convert')).toBe(true);
    expect(g.score).toBeGreaterThan(before + 1900);
    expect(g.movesLeft).toBe(0);
    expect(g.starsFor()).toBeGreaterThanOrEqual(1);
  });
  it('défaite quand les coups sont épuisés', () => {
    const lvl = testLevel({ moves: 1, goals: [{ kind: 'collect', color: 0, count: 50 }] });
    const g = Game.fromBoard(lvl, fromRows(['1 2 3 4', '0 0 1 0', '2 3 4 1']), 10);
    g.play({ x: 3, y: 1 }, { x: 2, y: 1 });
    expect(g.status).toBe('lost');
    expect(g.starsFor()).toBe(0);
    expect(g.finale()).toEqual([]);
    expect(g.play({ x: 0, y: 0 }, { x: 1, y: 0 }).valid).toBe(false);
  });
  it('mélange automatique quand plus aucun coup n’existe', () => {
    let shuffled = false;
    for (let seed = 1; seed < 400 && !shuffled; seed++) {
      const g = new Game(testLevel({ colors: 6, layout: Array(5).fill('.....'), moves: 99, goals: [{ kind: 'collect', color: 0, count: 999 }] }), seed);
      for (let k = 0; k < 30 && g.status === 'playing'; k++) {
        const m = listMoves(g.board)[0]!;
        const r = g.play(m.a, m.b);
        if (r.events.some((e) => e.kind === 'shuffle')) shuffled = true;
        expect(hasMove(g.board)).toBe(true);
      }
    }
    expect(shuffled).toBe(true);
  });
  it('sortie de secours : si aucun mélange ne donne de coup, un Phare apparaît et la partie continue', () => {
    // Après le coup, il ne reste que 3 tuiles mobiles sur une ligne : aucun mélange ne donne de coup.
    const lvl = testLevel({ colors: 2, goals: [{ kind: 'collect', color: 0, count: 999 }] });
    const g = Game.fromBoard(lvl, fromRows(['1n 1 1']), 1);
    const r = g.play({ x: 1, y: 0 }, { x: 2, y: 0 });
    expect(r.valid).toBe(true);
    const sh = r.events.find((e) => e.kind === 'shuffle');
    expect(sh).toBeDefined();
    expect(g.status).toBe('playing');
    expect(g.board.cells.some((c) => c.tile?.special === 'phare')).toBe(true);
    expect(hasMove(g.board)).toBe(true);
    expect(hasAnyMatch(g.board)).toBe(false);
  });
  it('grille définitivement bloquée après un coup : défaite propre au lieu d’un plantage', () => {
    const lvl = testLevel({ colors: 2, goals: [{ kind: 'collect', color: 0, count: 999 }] });
    const g = Game.fromBoard(lvl, fromRows(['# # 1n c2', '1n 0n c1 c2', 'c1 0n 0 0']), 1);
    const r = g.play({ x: 2, y: 2 }, { x: 3, y: 2 });
    expect(r.valid).toBe(true);
    expect(r.events.some((e) => e.kind === 'shuffle' && e.stuck)).toBe(true);
    expect(g.status).toBe('lost');
    expect(g.movesLeft).toBeGreaterThan(0);
    expect(g.play({ x: 2, y: 2 }, { x: 3, y: 2 }).valid).toBe(false);
  });
  it('clone est indépendant de l’original', () => {
    const g = new Game(testLevel(), 11);
    const c = g.clone(99);
    const m = listMoves(c.board)[0]!;
    c.play(m.a, m.b);
    expect(g.movesLeft).toBe(20);
    expect(c.movesLeft).toBe(19);
  });
});
