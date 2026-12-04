import { paintedImg, portraitUrl } from '../art/images';
import { portraitSvg } from '../art/portraits';
import type { GoalProgress } from '../core/game';
import type { NextReward } from '../meta/praise';
import { h } from './dom';
import { plaque } from './faience';
import { goalIcon } from './icons';
import { modal } from './modals';

export interface ResultView {
  won: boolean;
  stars: number;
  score: number;
  goals: GoalProgress[];
  /** Titre de la victoire (il varie) et phrase qui nomme la performance. */
  title: string;
  line: string;
  /** Prochaine rénovation, montrée en dernier. */
  reward: NextReward | null;
}

export type ResultChoice = 'next' | 'retry' | 'home';

/** Les éléments arrivent en file, un toutes les 300 ms ; les boutons, eux, répondent tout de suite. */
const step = (i: number, el: HTMLElement): HTMLElement => {
  el.classList.add('seq');
  el.style.setProperty('--i', String(i));
  return el;
};

const instant = () => document.documentElement.classList.contains('fast') || document.documentElement.classList.contains('reduced');

/** Fait défiler le score de 0 à sa valeur. */
function countUp(el: HTMLElement, to: number, startMs: number): void {
  const show = (v: number) => (el.textContent = Math.round(v).toLocaleString('fr-FR'));
  if (instant()) {
    show(to);
    return;
  }
  show(0);
  const dur = 600;
  window.setTimeout(() => {
    const t0 = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / dur);
      show(to * (1 - (1 - p) * (1 - p)));
      if (p < 1 && el.isConnected) requestAnimationFrame(tick);
      else show(to);
    };
    requestAnimationFrame(tick);
  }, startMs);
}

function winBody(r: ResultView, onStar: (i: number) => void): HTMLElement[] {
  const stars = h('div', { class: 'stars-row big', role: 'img', 'aria-label': `${r.stars} étoile${r.stars > 1 ? 's' : ''} sur 3` }, ...[0, 1, 2].map(() => h('span', { 'aria-hidden': 'true' }, '★')));
  const gap = instant() ? 0 : 300;
  [...stars.children].forEach((s, i) => {
    if (i < r.stars)
      window.setTimeout(() => {
        if (!s.isConnected) return;
        s.classList.add('on');
        onStar(i);
      }, gap * (i + 1));
  });
  const score = h('b', { 'data-testid': 'final-score' });
  countUp(score, r.score, gap * 4);
  const tidou = h('span', { class: 'feat-who', html: portraitSvg('tidou', 44) });
  tidou.append(paintedImg(portraitUrl('tidou'), 'portrait-img'));
  const body = [
    plaque(r.title, 'jaune', { 'data-testid': 'result-title' }),
    stars,
    step(4, h('p', { class: 'score-line' }, 'Score ', score)),
    step(5, h('p', { class: 'feat', 'data-testid': 'result-feat' }, tidou, h('span', {}, r.line))),
  ];
  if (r.reward)
    body.push(
      step(
        6,
        h(
          'p',
          { class: `reward${r.reward.ready ? ' ready' : ''}`, 'data-testid': 'result-reward' },
          h('small', {}, 'Prochaine rénovation'),
          h('b', {}, r.reward.task.name),
          h('span', {}, r.reward.detail),
        ),
      ),
    );
  return body;
}

function loseBody(r: ResultView): HTMLElement[] {
  const missing = r.goals.filter((g) => !g.complete);
  return [
    plaque(r.title, 'rouge', { 'data-testid': 'result-title' }),
    h('p', { class: 'lose-text' }, r.line),
    h('ul', { class: 'intro-goals' }, ...missing.map((g) => h('li', { class: 'intro-goal' }, h('img', { src: goalIcon(g.goal), alt: '', width: 40, height: 40 }), h('span', {}, `encore ${g.target - g.done}`)))),
  ];
}

/** Fenêtre de fin de niveau : un gros bouton pour la suite, l'autre choix en dessous. */
export function resultModal(root: HTMLElement, r: ResultView, onStar: (i: number) => void): Promise<ResultChoice> {
  return new Promise((resolve) => {
    const done = (v: ResultChoice) => {
      m.close();
      resolve(v);
    };
    const btn = (label: string, cls: string, testid: string, v: ResultChoice) => h('button', { class: `btn ${cls}`, type: 'button', 'data-testid': testid, onclick: () => done(v) }, label);
    const actions = r.won
      ? h('div', { class: 'col result-actions' }, btn('Continuer', 'primary big', 'result-next', 'next'), btn('Rejouer', 'ghost', 'result-retry', 'retry'))
      : h('div', { class: 'col result-actions' }, btn('Réessayer', 'primary big', 'result-retry', 'retry'), btn('Retour à l’île', 'ghost', 'result-home', 'home'));
    const m = modal(root, r.won ? 'result win' : 'result lose', [...(r.won ? winBody(r, onStar) : loseBody(r)), actions]);
    m.el.dataset.testid = r.won ? 'result-win' : 'result-lose';
  });
}
