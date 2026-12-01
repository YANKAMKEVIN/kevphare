import type { Move } from '../core/types';
import { h } from './dom';

/** Ce que la main doit connaître du plateau : la taille d'une case et le centre d'une case à l'écran. */
export interface CoachBoard {
  readonly cell: number;
  clientCenter(x: number, y: number): { x: number; y: number };
}

const HAND =
  '<svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true"><path d="M22 6c-3 0-5 2-5 5v24l-4-4c-2-2-6-2-8 0s-2 6 0 8l14 16c3 4 7 6 12 6h8c9 0 15-6 15-15V31c0-3-2-5-5-5s-5 2-5 5v-3c0-3-2-5-5-5s-5 2-5 5v-2c0-3-2-5-5-5-1 0-2 0-2 1V11c0-3-2-5-5-5z" fill="#fff8e8" stroke="#3a2006" stroke-width="3" stroke-linejoin="round"/></svg>';

/**
 * Premier niveau appris en jouant : une main fantôme refait le geste, les deux cases du coup
 * restent éclairées et le reste de l'écran s'assombrit. Rien ne bloque le doigt : tout autre coup
 * valide reste permis, et la main disparaît dès le premier coup réussi.
 */
export class Coach {
  readonly el: HTMLElement;
  private hole = h('div', { class: 'coach-hole' });
  private hand = h('div', { class: 'coach-hand', html: HAND });
  private tip: HTMLElement;

  constructor(
    private readonly host: HTMLElement,
    private readonly board: CoachBoard,
    private readonly move: Move,
    text: string,
  ) {
    this.tip = h('p', { class: 'coach-tip', role: 'status', 'data-testid': 'coach-tip' }, text);
    this.el = h('div', { class: 'coach', 'data-testid': 'coach' }, this.hole, this.hand, this.tip);
    host.append(this.el);
    this.place();
  }

  /** Recale la main et la zone éclairée sur le plateau (au démarrage et quand l'écran change de taille). */
  place(): void {
    const o = this.host.getBoundingClientRect();
    const c = this.board.cell;
    const a = this.board.clientCenter(this.move.a.x, this.move.a.y);
    const b = this.board.clientCenter(this.move.b.x, this.move.b.y);
    const left = Math.min(a.x, b.x) - c / 2 - o.left;
    const top = Math.min(a.y, b.y) - c / 2 - o.top;
    const s = this.hole.style;
    s.left = `${left}px`;
    s.top = `${top}px`;
    s.width = `${Math.abs(a.x - b.x) + c}px`;
    s.height = `${Math.abs(a.y - b.y) + c}px`;
    const hs = this.hand.style;
    hs.left = `${a.x - o.left}px`;
    hs.top = `${a.y - o.top}px`;
    hs.setProperty('--dx', `${b.x - a.x}px`);
    hs.setProperty('--dy', `${b.y - a.y}px`);
    // La consigne se place au-dessus du plateau quand il y a la place, sinon en dessous.
    const first = this.board.clientCenter(0, 0).y - c / 2 - o.top;
    this.tip.style.top = first > 96 ? `${first - 84}px` : '';
    this.tip.classList.toggle('below', first <= 96);
  }

  remove(): void {
    this.el.classList.add('out');
    window.setTimeout(() => this.el.remove(), 250);
  }
}
