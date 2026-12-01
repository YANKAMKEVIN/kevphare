import { listMoves } from '../core/moves';
import type { Special } from '../core/types';
import type { App } from './app';

/** Accroches pour les tests de bout en bout (Playwright) : lecture d'état et coups du bot. */
export function installDebug(app: App): void {
  const api = {
    screen: () => document.querySelector<HTMLElement>('#screen')?.dataset.current ?? '',
    save: () => structuredClone(app.save),
    level: () => (app.session ? { id: app.session.game.level.id, status: app.session.game.status, moves: app.session.game.movesLeft, score: app.session.game.score } : null),
    busy: () => app.session?.isBusy ?? false,
    /** La main fantôme du premier niveau est-elle affichée ? */
    coaching: () => app.session?.coaching ?? false,
    /** Durée de la dernière fête de fin de niveau (ms). */
    celebration: () => app.session?.celebrationMs ?? 0,
    looping: () => app.session?.view.looping ?? false,
    /** Le plateau demande-t-il des images en ce moment ? (faux au repos, sans rien qui bat) */
    ticking: () => app.session?.view.ticking ?? false,
    botMove: async () => (app.session ? app.session.botMove() : false),
    botMoveEnds: () => app.session?.botMoveEnds() ?? false,
    /** Joue le coup valide qui fait le moins avancer les objectifs (test de la défaite). */
    worstMove: async () => {
      const s = app.session;
      if (!s) return false;
      const progress = (m: { a: { x: number; y: number }; b: { x: number; y: number } }) => {
        const sim = s.game.clone();
        sim.play(m.a, m.b);
        return sim.goals().reduce((n, g) => n + g.done, 0);
      };
      const worst = listMoves(s.game.board).sort((x, y) => progress(x) - progress(y))[0];
      return worst ? s.trySwap(worst.a, worst.b) : false;
    },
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
    /** Transforme la pièce d'une case en objet spécial (test du redessin partiel au repos). */
    special: (x: number, y: number, kind: Special) => {
      const s = app.session;
      const t = s?.game.board.at(x, y)?.tile;
      if (!s || !t) return false;
      t.special = kind;
      s.view.sync();
      return true;
    },
    /** Images du plateau dessinées en entier / seulement sur les cases qui battent. */
    drawn: () => (app.session ? { ...app.session.view.drawn, share: app.session.view.pulseShare } : null),
    /**
     * Le canvas au repos (images partielles successives) est-il identique, pixel par pixel, à un
     * dessin complet au même instant ? Renvoie le nombre d'octets qui diffèrent de plus de 2.
     */
    pulseDiff: () => {
      const v = app.session?.view;
      if (!v) return -1;
      const { width: w, height: h } = v.canvas;
      const a = v.ctx.getImageData(0, 0, w, h).data;
      v.draw();
      const b = v.ctx.getImageData(0, 0, w, h).data;
      let n = 0;
      for (let i = 0; i < a.length; i++) if (Math.abs((a[i] ?? 0) - (b[i] ?? 0)) > 2) n++;
      return n;
    },
    /** Travail du plateau par image depuis la dernière remise à zéro : images, médiane, 95e centile (ms). */
    work: () => app.session?.view.work.stats() ?? { frames: 0, p50: 0, p95: 0 },
    resetWork: () => app.session?.view.work.reset(),
    swap: async (ax: number, ay: number, bx: number, by: number) => (app.session ? app.session.trySwap({ x: ax, y: ay }, { x: bx, y: by }) : false),
  };
  (window as unknown as { __kevphare: typeof api }).__kevphare = api;
}
