import { paintedImg, portraitUrl } from '../art/images';
import { portraitSvg } from '../art/portraits';
import { CHARACTERS, type Line } from '../data/story';
import { h } from './dom';
import { holdFocus } from './focus';

/**
 * Affiche une suite de répliques. Toucher : termine la ligne en cours, puis passe à la suivante.
 * Au clavier : Entrée, Espace ou flèche droite/bas font de même (le focus est sur la bulle).
 * `instant` : texte affiché d'un coup (tests automatisés, mouvements réduits).
 */
export function playDialogue(root: HTMLElement, lines: readonly Line[], opts: { instant: boolean; onLine?: () => void }): Promise<void> {
  return new Promise((resolve) => {
    if (lines.length === 0) {
      resolve();
      return;
    }
    let i = 0;
    let typing = 0;
    const portrait = h('div', { class: 'dlg-portrait' });
    const name = h('div', { class: 'dlg-name' });
    const role = h('div', { class: 'dlg-role' });
    const text = h('p', { class: 'dlg-text', 'aria-live': 'polite' });
    const next = h('div', { class: 'dlg-next', 'aria-hidden': 'true' }, '▾');
    const skip = h('button', { class: 'dlg-skip', type: 'button', 'data-testid': 'dlg-skip' }, 'Passer');
    const box = h('div', { class: 'dlg-box', tabindex: 0, 'aria-keyshortcuts': 'Enter Space', 'data-testid': 'dlg-box' }, h('div', { class: 'dlg-head' }, portrait), h('div', { class: 'dlg-id' }, name, role), text, next);
    const wrap = h('div', { class: 'dialogue', role: 'dialog', 'aria-label': 'Dialogue', 'data-testid': 'dialogue' }, skip, box);

    const show = () => {
      const line = lines[i] as Line;
      const ch = CHARACTERS[line.who];
      portrait.innerHTML = portraitSvg(line.who, 72);
      portrait.append(paintedImg(portraitUrl(line.who), 'portrait-img', ch.name));
      name.textContent = ch.name;
      role.textContent = ch.role;
      box.dataset.who = line.who;
      box.classList.remove('pop');
      void box.offsetWidth;
      box.classList.add('pop');
      opts.onLine?.();
      window.clearInterval(typing);
      if (opts.instant) {
        text.textContent = line.text;
        return;
      }
      let n = 0;
      text.textContent = '';
      typing = window.setInterval(() => {
        n += 2;
        text.textContent = line.text.slice(0, n);
        if (n >= line.text.length) window.clearInterval(typing);
      }, 22);
    };
    let release: () => void = () => undefined;
    const finish = () => {
      window.clearInterval(typing);
      release();
      if (opts.instant) wrap.remove();
      else {
        wrap.classList.add('out');
        window.setTimeout(() => wrap.remove(), 220);
      }
      resolve();
    };
    const advance = () => {
      const line = lines[i] as Line;
      if (text.textContent !== line.text) {
        window.clearInterval(typing);
        text.textContent = line.text;
        return;
      }
      i++;
      if (i >= lines.length) finish();
      else show();
    };
    box.addEventListener('click', advance);
    box.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ' && e.key !== 'ArrowRight' && e.key !== 'ArrowDown') return;
      e.preventDefault();
      if (!e.repeat) advance();
    });
    skip.addEventListener('click', (e) => {
      e.stopPropagation();
      finish();
    });
    root.append(wrap);
    release = holdFocus(wrap, { initial: box });
    show();
  });
}
