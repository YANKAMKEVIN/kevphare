import type { PlayableLevel } from '../core/level';
import type { GoalProgress } from '../core/game';
import { LEVEL_COUNT } from '../data/levels';
import type { SaveData, Settings } from '../save/schema';
import { isLevelUnlocked } from '../meta/progress';
import { h } from './dom';
import { holdFocus } from './focus';
import { goalIcon, goalLabel } from './icons';

/** Fenêtres modales : présentation d'un niveau, résultat, pause, réglages, carte des niveaux. */

let modalCount = 0;

/**
 * Ouvre une fenêtre. Le contenu est donné d'un bloc pour que le focus puisse entrer dans la fenêtre
 * dès son ouverture ; `onEscape` est l'action d'annulation (Échap), `initial` l'élément focalisé.
 */
export function modal(
  root: HTMLElement,
  cls: string,
  content: (Node | string)[],
  opts: { onEscape?: () => void; initial?: HTMLElement | null } = {},
): { el: HTMLElement; close: () => void } {
  const card = h('div', { class: `modal-card ${cls}` }, ...content);
  const el = h('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true' }, card);
  const ribbon = card.querySelector<HTMLElement>('.ribbon');
  if (ribbon) {
    ribbon.id = `modal-title-${++modalCount}`;
    el.setAttribute('aria-labelledby', ribbon.id);
  }
  root.append(el);
  requestAnimationFrame(() => el.classList.add('in'));
  const release = holdFocus(el, opts);
  return {
    el,
    close: () => {
      release();
      el.removeAttribute('data-testid');
      if (document.documentElement.classList.contains('fast')) {
        el.remove();
        return;
      }
      el.classList.remove('in');
      el.classList.add('out');
      window.setTimeout(() => el.remove(), 200);
    },
  };
}

const btn = (label: string, cls: string, testid: string, onclick: () => void) =>
  h('button', { class: `btn ${cls}`, type: 'button', 'data-testid': testid, onclick }, label);

export function levelIntro(root: HTMLElement, level: PlayableLevel, best: number): Promise<boolean> {
  return new Promise((resolve) => {
    const finish = (go: boolean) => {
      m.close();
      resolve(go);
    };
    const goals = level.goals.map((g) => h('li', { class: 'intro-goal' }, h('img', { src: goalIcon(g), alt: '', width: 44, height: 44 }), h('span', {}, goalLabel(g))));
    const m = modal(
      root,
      'intro',
      [
        h('div', { class: 'ribbon' }, `Niveau ${level.id}`),
        h('div', { class: 'stars-row small', role: 'img', 'aria-label': `${best} étoile${best > 1 ? 's' : ''} sur 3` }, ...[1, 2, 3].map((i) => h('span', { class: i <= best ? 'on' : '', 'aria-hidden': 'true' }, '★'))),
        h('h3', {}, 'Objectifs'),
        h('ul', { class: 'intro-goals' }, ...goals),
        h('p', { class: 'intro-moves' }, h('b', {}, String(level.moves)), ' coups'),
        level.tip ? h('p', { class: 'tip' }, level.tip) : '',
        h('div', { class: 'row' }, btn('Retour', 'ghost', 'intro-back', () => finish(false)), btn('Jouer', 'primary', 'intro-play', () => finish(true))),
      ],
      { onEscape: () => finish(false) },
    );
  });
}

export function resultModal(
  root: HTMLElement,
  r: { won: boolean; stars: number; score: number; level: number; goals: GoalProgress[]; newBest: boolean },
  onStar: (i: number) => void,
): Promise<'next' | 'retry' | 'home'> {
  return new Promise((resolve) => {
    const done = (v: 'next' | 'retry' | 'home') => {
      m.close();
      resolve(v);
    };
    const stars = h('div', { class: 'stars-row big', role: 'img', 'aria-label': `${r.stars} étoile${r.stars > 1 ? 's' : ''} sur 3` }, ...[0, 1, 2].map(() => h('span', { 'aria-hidden': 'true' }, '★')));
    const body: (Node | string)[] = r.won
      ? [h('div', { class: 'ribbon gold' }, 'Bravo !'), stars, h('p', { class: 'score-line' }, 'Score ', h('b', { 'data-testid': 'final-score' }, r.score.toLocaleString('fr-FR'))), r.newBest ? h('p', { class: 'best' }, 'Nouveau record !') : '']
      : [
          h('div', { class: 'ribbon dusk' }, 'Plus de coups…'),
          h('p', { class: 'lose-text' }, 'Il te manquait :'),
          h('ul', { class: 'intro-goals' }, ...r.goals.filter((g) => !g.complete).map((g) => h('li', { class: 'intro-goal' }, h('img', { src: goalIcon(g.goal), alt: '', width: 40, height: 40 }), h('span', {}, `encore ${g.target - g.done}`)))),
        ];
    const row = r.won
      ? h('div', { class: 'row' }, btn('Rejouer', 'ghost', 'result-retry', () => done('retry')), btn('Continuer', 'primary', 'result-next', () => done('next')))
      : h('div', { class: 'row' }, btn('L’île', 'ghost', 'result-home', () => done('home')), btn('Réessayer', 'primary', 'result-retry', () => done('retry')));
    const m = modal(root, r.won ? 'result win' : 'result lose', [...body, row]);
    m.el.dataset.testid = r.won ? 'result-win' : 'result-lose';
    if (r.won) {
      [...stars.children].forEach((s, i) => {
        if (i < r.stars)
          window.setTimeout(() => {
            s.classList.add('on');
            onStar(i);
          }, 350 + i * 380);
      });
    }
  });
}

export function pauseModal(root: HTMLElement, settings: Settings, onToggle: (k: keyof Settings) => void): Promise<'resume' | 'quit' | 'retry'> {
  return new Promise((resolve) => {
    const done = (v: 'resume' | 'quit' | 'retry') => {
      m.close();
      resolve(v);
    };
    const m = modal(
      root,
      'pause',
      [
        h('div', { class: 'ribbon' }, 'Pause'),
        settingsList(settings, onToggle),
        h(
          'div',
          { class: 'col' },
          btn('Reprendre', 'primary', 'pause-resume', () => done('resume')),
          btn('Recommencer', 'ghost', 'pause-retry', () => done('retry')),
          btn('Quitter le niveau', 'ghost', 'pause-quit', () => done('quit')),
        ),
      ],
      { onEscape: () => done('resume') },
    );
  });
}

export function settingsList(settings: Settings, onToggle: (k: keyof Settings) => void): HTMLElement {
  const item = (k: keyof Settings, label: string) => {
    const input = h('input', { type: 'checkbox', role: 'switch' }) as HTMLInputElement;
    input.checked = settings[k];
    input.addEventListener('change', () => onToggle(k));
    return h('label', { class: 'switch' }, h('span', {}, label), input, h('i', { 'aria-hidden': 'true' }));
  };
  return h('div', { class: 'settings' }, item('sound', 'Effets sonores'), item('music', 'Musique'), item('reducedMotion', 'Mouvements réduits'));
}

export function settingsModal(root: HTMLElement, settings: Settings, onToggle: (k: keyof Settings) => void, onReset: () => void): void {
  let confirm = false;
  const reset = btn('Effacer la progression', 'danger', 'reset', () => {
    if (!confirm) {
      confirm = true;
      reset.textContent = 'Toucher encore pour confirmer';
      return;
    }
    m.close();
    onReset();
  });
  const m = modal(root, 'settings-card', [h('div', { class: 'ribbon' }, 'Réglages'), settingsList(settings, onToggle), reset, btn('Fermer', 'primary', 'settings-close', () => m.close())], { onEscape: () => m.close() });
}

export function levelGrid(root: HTMLElement, save: SaveData, onPick: (id: number) => void): void {
  const grid = h('div', { class: 'level-grid' });
  for (let id = 1; id <= LEVEL_COUNT; id++) {
    const open = isLevelUnlocked(save, id);
    const stars = save.levels[String(id)]?.stars ?? 0;
    grid.append(
      h(
        'button',
        {
          class: `lvl${open ? '' : ' locked'}${stars ? ' done' : ''}`,
          type: 'button',
          disabled: !open,
          'data-testid': `lvl-${id}`,
          onclick: () => {
            m.close();
            onPick(id);
          },
        },
        h('b', {}, String(id)),
        h('span', { class: 'mini-stars' }, '★'.repeat(stars) + '☆'.repeat(3 - stars)),
      ),
    );
  }
  // Le focus part du dernier niveau ouvert : c'est presque toujours celui que l'on veut rejouer.
  const open = grid.querySelectorAll<HTMLElement>('.lvl:not([disabled])');
  const m = modal(root, 'levels-card', [h('div', { class: 'ribbon' }, 'Niveaux'), h('p', { class: 'tip' }, 'Rejoue un niveau pour décrocher plus d’étoiles.'), grid, btn('Fermer', 'primary', 'levels-close', () => m.close())], {
    onEscape: () => m.close(),
    initial: open[open.length - 1] ?? null,
  });
}

export function toast(root: HTMLElement, text: string): void {
  const t = h('div', { class: 'toast', role: 'status' }, text);
  root.append(t);
  window.setTimeout(() => t.classList.add('out'), 2200);
  window.setTimeout(() => t.remove(), 2600);
}
