import { listMoves } from '../core/moves';
import type { App } from './app';

/** Accroches pour les tests de bout en bout (Playwright) : lecture d'état et coups du bot. */
export function installDebug(app: App): void {
  const api = {
    screen: () => document.querySelector<HTMLElement>('#screen')?.dataset.current ?? '',
    save: () => structuredClone(app.save),
    level: () => (app.session ? { id: app.session.game.level.id, status: app.session.game.status, moves: app.session.game.movesLeft, score: app.session.game.score } : null),
    busy: () => app.session?.isBusy ?? false,
    looping: () => app.session?.view.looping ?? false,
    botMove: async () => (app.session ? app.session.botMove() : false),
    botMoveEnds: () => app.session?.botMoveEnds() ?? false,
    /** Vitesse des animations du plateau (0 = instantané, 1 = normale). */
    setSpeed: (v: number) => {
      if (app.session) app.session.view.speed = v;
    },
    validMove: () => {
      const s = app.session;
      const m = s ? listMoves(s.game.board)[0] : undefined;
      return s && m ? { a: s.view.clientCenter(m.a.x, m.a.y), b: s.view.clientCenter(m.b.x, m.b.y) } : null;
    },
    /** Coup valide en cases de la grille (jeu au clavier). */
    validCells: () => {
      const m = app.session ? listMoves(app.session.game.board)[0] : undefined;
      return m ? { a: m.a, b: m.b } : null;
    },
    /** Curseur clavier du plateau (null quand on joue au doigt ou à la souris). */
    cursor: () => app.session?.view.cursor ?? null,
    swap: async (ax: number, ay: number, bx: number, by: number) => (app.session ? app.session.trySwap({ x: ax, y: ay }, { x: bx, y: by }) : false),
  };
  (window as unknown as { __kevphare: typeof api }).__kevphare = api;
}
