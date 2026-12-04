import type { PlayableLevel } from '../core/level';
import { LEVEL_COUNT } from '../data/levels';
import type { SaveData, Settings } from '../save/schema';
import { isLevelUnlocked } from '../meta/progress';
import { h } from './dom';
import { feu, plaque, VERBE } from './faience';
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
  const title = card.querySelector<HTMLElement>('.plaque-rue');
  if (title) {
    title.id = `modal-title-${++modalCount}`;
    el.setAttribute('aria-labelledby', title.id);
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
        plaque(`Niveau ${level.id}`),
        h('div', { class: 'stars-row small', role: 'img', 'aria-label': `${best} étoile${best > 1 ? 's' : ''} sur 3` }, ...[1, 2, 3].map((i) => h('span', { class: i <= best ? 'on' : '', 'aria-hidden': 'true' }, '★'))),
        h('h3', {}, 'Objectifs'),
        h('ul', { class: 'intro-goals' }, ...goals),
        h('p', { class: 'intro-moves' }, h('b', {}, String(level.moves)), ' coups'),
        level.tip ? h('p', { class: 'tip' }, level.tip) : '',
        h('div', { class: 'col' }, h('button', { class: 'btn primary big', type: 'button', 'data-testid': 'intro-play', onclick: () => finish(true) }, feu(), VERBE.premier), btn('Retour', 'ghost', 'intro-back', () => finish(false))),
      ],
      { onEscape: () => finish(false) },
    );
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
        plaque('Pause'),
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
  const m = modal(root, 'settings-card', [plaque('Réglages'), settingsList(settings, onToggle), reset, btn('Fermer', 'primary', 'settings-close', () => m.close())], { onEscape: () => m.close() });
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
  const m = modal(root, 'levels-card', [plaque('Niveaux'), h('p', { class: 'tip' }, 'Rejoue un niveau pour décrocher plus d’étoiles.'), grid, btn('Fermer', 'primary', 'levels-close', () => m.close())], {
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
