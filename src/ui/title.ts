import { lighthouseSvg } from '../art/portraits';
import { artUrl, paintedImg } from '../art/images';
import { h } from './dom';

export function titleScreen(hasProgress: boolean, onPlay: () => void, onSettings: () => void): HTMLElement {
  return h(
    'section',
    { class: 'screen title', 'data-screen': 'title' },
    h('div', { class: 'title-sky', 'aria-hidden': 'true' }, paintedImg(artUrl('titre'), 'title-paint')),
    h('div', { class: 'title-art', html: lighthouseSvg(true) }),
    h('h1', { class: 'logo' }, h('span', {}, 'Kev'), 'phare'),
    h('p', { class: 'tagline' }, 'Rallume le phare de l’île aux Lueurs'),
    h('div', { class: 'title-actions' }, h('button', { type: 'button', class: 'btn primary big', 'data-testid': 'title-play', onclick: onPlay }, hasProgress ? 'Continuer' : 'Jouer'), h('button', { type: 'button', class: 'btn ghost', 'data-testid': 'title-settings', onclick: onSettings }, 'Réglages')),
    h('p', { class: 'credit' }, 'Un jeu original de Kevin Creations'),
    h('div', { class: 'title-sea', 'aria-hidden': 'true' }),
  );
}

export function endingScreen(onBack: () => void): HTMLElement {
  return h(
    'section',
    { class: 'screen ending', 'data-screen': 'ending' },
    h('div', { class: 'title-sky', 'aria-hidden': 'true' }, paintedImg(artUrl('phare_neuf'), 'title-paint')),
    h('div', { class: 'title-art', html: lighthouseSvg(true) }),
    h('h1', { class: 'logo small' }, 'Fin'),
    h('p', { class: 'tagline' }, 'Le phare des Lueurs veille de nouveau sur la mer. Merci d’avoir joué !'),
    h('div', { class: 'credits' }, h('p', {}, 'Conception, code et direction artistique : Kevin Creations'), h('p', {}, 'Musique et sons synthétisés en direct')),
    h('button', { type: 'button', class: 'btn primary big', 'data-testid': 'ending-back', onclick: onBack }, 'Retour à l’île'),
    h('div', { class: 'title-sea', 'aria-hidden': 'true' }),
  );
}
