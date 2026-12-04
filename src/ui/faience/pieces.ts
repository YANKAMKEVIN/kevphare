import { h } from '../dom';
import { carreauSvg, feuSvg, fresqueSvg, MOTIFS, phareSvg } from './motifs';

/** Pièces d'habillage en faïence : plaques émaillées, fresque de carreaux, faisceau du phare. */

export type Email = 'bleu' | 'jaune' | 'rouge';

/** Plaque de rue émaillée (titre d'une fenêtre, nom d'un quartier) : rivets et liseré blanc. */
export function plaque(texte: string, email: Email = 'bleu', attrs: Record<string, string> = {}): HTMLElement {
  return h('div', { class: `plaque-rue ${email}`, ...attrs }, texte);
}

/** Contenu du bouton principal : un carreau qui porte le feu du phare, puis le verbe. */
export function feu(): HTMLElement {
  return h('i', { class: 'btn-feu', 'aria-hidden': 'true', html: feuSvg() });
}

/**
 * Fresque de carreaux bleus : le phare, la mer en écailles, et le faisceau qui balaie tout l'écran.
 * Le faisceau est un petit calque agrandi et tourné par `transform` seul : aucun repeint par image.
 */
export function fresque(): HTMLElement {
  return h(
    'div',
    { class: 'fresque', 'aria-hidden': 'true' },
    h('div', { html: fresqueSvg() }).firstElementChild,
    h('div', { class: 'fresque-phare', html: phareSvg() }),
    h('div', { class: 'fresque-joints' }),
    h('div', { class: 'faisceau', 'data-testid': 'faisceau' }),
    h('div', { class: 'faisceau-halo' }),
    h('div', { class: 'frise' }),
  );
}

/** Rangée de carreaux décorés posée dans le mur, aux motifs des pièces du jeu. */
export function rangeeDeCarreaux(): HTMLElement {
  return h('div', { class: 'carreaux', 'aria-hidden': 'true' }, ...MOTIFS.map((m) => h('span', { class: 'carreau', html: carreauSvg(m) })));
}

/** Bande marinière (plinthe rayée) avec une petite étiquette émaillée. */
export function mariniere(etiquette: string): HTMLElement {
  return h('footer', { class: 'mariniere' }, h('p', { class: 'credit' }, etiquette));
}
