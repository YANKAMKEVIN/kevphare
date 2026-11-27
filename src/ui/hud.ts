import type { Game } from '../core/game';
import { h } from './dom';
import { goalIcon } from './icons';

/** Barre du haut pendant un niveau : coups, objectifs, jauge de score et étoiles. */
export class Hud {
  readonly el: HTMLElement;
  private moves = h('div', { class: 'hud-moves-n', 'data-testid': 'moves' });
  private goals = h('div', { class: 'hud-goals' });
  private fill = h('div', { class: 'hud-bar-fill' });
  private score = h('div', { class: 'hud-score', 'data-testid': 'score' });
  private marks: HTMLElement[] = [];

  constructor(
    private readonly game: Game,
    onPause: () => void,
  ) {
    const [s2, s3] = game.level.stars;
    const max = s3 * 1.12;
    const bar = h('div', { class: 'hud-bar' }, this.fill);
    for (const [i, v] of [s2 * 0.45, s2, s3].entries()) {
      const m = h('span', { class: 'hud-star', style: `left:${(v / max) * 100}%` }, '★');
      m.dataset.i = String(i);
      this.marks.push(m);
      bar.append(m);
    }
    this.el = h(
      'header',
      { class: 'hud' },
      h('button', { class: 'icon-btn hud-pause', type: 'button', 'aria-label': 'Pause', 'data-testid': 'pause', onclick: onPause }, '❚❚'),
      h('div', { class: 'hud-level' }, h('small', {}, 'Niveau'), h('b', {}, String(game.level.id))),
      h('div', { class: 'hud-moves' }, this.moves, h('small', {}, 'coups')),
      this.goals,
      h('div', { class: 'hud-scorebox' }, bar, this.score),
    );
    this.bar = { max, thresholds: [s2 * 0.45, s2, s3] };
    this.renderGoals();
    this.update();
  }

  private bar: { max: number; thresholds: number[] };

  private renderGoals(): void {
    this.goals.replaceChildren(
      ...this.game.goals().map((g, i) =>
        h('div', { class: 'goal', 'data-goal': String(i) }, h('img', { src: goalIcon(g.goal), alt: '', width: 34, height: 34 }), h('span', { class: 'goal-n' }), h('span', { class: 'goal-ok', 'aria-hidden': 'true' }, '✓')),
      ),
    );
  }

  update(): void {
    const g = this.game;
    this.moves.textContent = String(g.movesLeft);
    this.moves.classList.toggle('low', g.movesLeft <= 5);
    g.goals().forEach((p, i) => {
      const el = this.goals.children[i] as HTMLElement | undefined;
      if (!el) return;
      const left = Math.max(0, p.target - p.done);
      (el.querySelector('.goal-n') as HTMLElement).textContent = String(left);
      if (p.complete && !el.classList.contains('done')) el.classList.add('done', 'bump');
    });
    this.score.textContent = g.score.toLocaleString('fr-FR');
    this.fill.style.width = `${Math.min(100, (g.score / this.bar.max) * 100)}%`;
    this.marks.forEach((m, i) => m.classList.toggle('on', g.score >= (this.bar.thresholds[i] ?? Infinity)));
  }
}
