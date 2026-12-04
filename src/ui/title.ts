import { artUrl, paintedImg } from '../art/images';
import { h } from './dom';
import { feu, fresque, mariniere, rangeeDeCarreaux, VERBE } from './faience';

/** Écran titre : un mur de faïence. La fresque du phare en haut, la plaque de rue du jeu, les plaques du menu. */
export function titleScreen(hasProgress: boolean, onPlay: () => void, onSettings: () => void): HTMLElement {
  return h(
    'section',
    { class: 'screen title', 'data-screen': 'title' },
    fresque(),
    h('header', { class: 'enseigne' }, h('h1', { class: 'plaque-rue logo' }, 'Île ', h('span', {}, 'Lumière')), h('p', { class: 'tagline' }, 'Rallume le phare d’Île Lumière')),
    rangeeDeCarreaux(),
    h(
      'div',
      { class: 'title-actions' },
      h('button', { type: 'button', class: 'btn primary big', 'data-testid': 'title-play', onclick: onPlay }, feu(), hasProgress ? VERBE.reprise : VERBE.premier),
      h('button', { type: 'button', class: 'btn ghost', 'data-testid': 'title-settings', onclick: onSettings }, 'Réglages'),
    ),
    mariniere('Un jeu original de Kevin Creations'),
  );
}

/** Écran de fin : l'illustration du phare restauré, encadrée de carreaux, au-dessus des remerciements. */
export function endingScreen(onBack: () => void): HTMLElement {
  return h(
    'section',
    { class: 'screen ending', 'data-screen': 'ending' },
    h('div', { class: 'tableau', 'aria-hidden': 'true' }, paintedImg(artUrl('phare_neuf'), 'paint'), h('div', { class: 'frise' })),
    h(
      'header',
      { class: 'enseigne' },
      h('h1', { class: 'plaque-rue logo small' }, 'Fin'),
      h('p', { class: 'tagline' }, 'Le phare des Lueurs veille de nouveau sur la mer. Merci d’avoir joué !'),
      h('div', { class: 'credits' }, h('p', {}, 'Conception, code et direction artistique : Kevin Creations'), h('p', {}, 'Musique et sons synthétisés en direct')),
    ),
    h('div', { class: 'title-actions' }, h('button', { type: 'button', class: 'btn primary big', 'data-testid': 'ending-back', onclick: onBack }, 'Retour à l’île')),
    mariniere('Île Lumière'),
  );
}
