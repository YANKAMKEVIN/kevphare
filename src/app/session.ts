import { chooseMove } from '../bot/bot';
import { Game } from '../core/game';
import type { PlayableLevel } from '../core/level';
import { listMoves } from '../core/moves';
import { hashSeed } from '../core/rng';
import type { Pos } from '../core/types';
import type { Sound } from '../audio/sound';
import { BoardView } from '../render/boardView';
import { attachInput } from '../render/input';
import { attachKeyboard } from '../render/keyboard';
import { h } from '../ui/dom';
import { Hud } from '../ui/hud';

export interface SessionEnd {
  won: boolean;
  score: number;
  stars: number;
  game: Game;
}

/** Une partie à l'écran : relie le moteur, le rendu, les entrées et le HUD. */
export class Session {
  readonly game: Game;
  readonly view: BoardView;
  readonly hud: Hud;
  readonly el: HTMLElement;
  private busy = false;
  private ended = false;
  private destroyed = false;
  private hintTimer = 0;
  private detach: () => void;
  private resizeObs: ResizeObserver;
  private layoutFrame = 0;

  constructor(
    level: PlayableLevel,
    seed: number,
    private readonly sound: Sound,
    private readonly opts: { speed: number; backdrop: string; backdropLayers: HTMLElement[]; onEnd: (r: SessionEnd) => void; onPause: () => void },
  ) {
    this.game = new Game(level, seed);
    const pause = () => this.requestPause();
    const canvas = h('canvas', {
      class: 'board',
      'data-testid': 'board',
      'data-autofocus': true,
      tabindex: 0,
      role: 'application',
      'aria-roledescription': 'plateau',
      'aria-label': 'Plateau de jeu. Flèches : déplacer le curseur. Entrée ou Espace : prendre une pièce, puis une flèche pour l’échanger. Échap ou P : pause.',
    });
    const stage = h('div', { class: 'stage' }, canvas);
    this.hud = new Hud(this.game, pause);
    this.el = h('section', { class: 'screen play', 'data-screen': 'play' }, h('div', { class: 'play-backdrop', 'aria-hidden': 'true', html: opts.backdrop }, ...opts.backdropLayers), this.hud.el, stage);
    this.view = new BoardView(canvas, this.game.board);
    this.view.speed = opts.speed;
    this.view.onSfx = (s, c) => sound.sfx(s, c);
    this.view.sync();
    const detachPointer = attachInput(this.view, (a, b) => void this.trySwap(a, b), () => this.resetHint());
    const detachKeys = attachKeyboard(this.view, (a, b) => void this.trySwap(a, b), pause, () => this.resetHint());
    this.detach = () => {
      detachPointer();
      detachKeys();
    };
    // Mise en page à l'image suivante : redimensionner le plateau dans le rappel même relançait
    // l'observateur (« ResizeObserver loop limit exceeded » en tournant le téléphone).
    this.resizeObs = new ResizeObserver(() => {
      cancelAnimationFrame(this.layoutFrame);
      this.layoutFrame = requestAnimationFrame(() => this.layout(stage));
    });
    this.resizeObs.observe(stage);
  }

  private layout(stage: HTMLElement): void {
    const r = stage.getBoundingClientRect();
    if (r.width < 10 || r.height < 10) return;
    this.view.resize(r.width - 8, r.height - 8);
    this.view.draw();
  }

  start(): void {
    this.view.start();
    this.resetHint();
  }

  /** Le niveau est en cours (ni gagné, ni perdu, ni quitté) : la pause est possible. */
  get canPause(): boolean {
    return !this.ended && !this.destroyed && this.game.status === 'playing';
  }

  /**
   * Ouvre la pause (bouton du HUD, Échap, P, bouton retour d'Android) si le niveau est en cours.
   * Pas de pause une fois les objectifs atteints ou les coups épuisés : sinon « Quitter »
   * pendant le feu d'artifice perdait la victoire, et le résultat s'ouvrait par-dessus la pause.
   */
  requestPause(): void {
    if (this.canPause) this.opts.onPause();
  }

  get isBusy(): boolean {
    return this.busy;
  }

  private resetHint(): void {
    this.view.hint = null;
    window.clearTimeout(this.hintTimer);
    if (this.ended) return;
    this.hintTimer = window.setTimeout(() => {
      if (this.busy || this.game.status !== 'playing') return;
      const m = listMoves(this.game.board)[0];
      this.view.hint = m ?? null;
    }, 6000);
  }

  /** Point d'entrée unique d'un coup (doigt, souris ou bot de test). */
  async trySwap(a: Pos, b: Pos): Promise<boolean> {
    if (this.busy || this.ended || this.destroyed || this.game.status !== 'playing') return false;
    this.busy = true;
    this.resetHint();
    try {
      const r = this.game.play(a, b);
      await this.view.play(r.events);
      if (this.destroyed) return r.valid;
      this.hud.update();
      if (this.game.status !== 'playing') await this.finish();
      return r.valid;
    } finally {
      this.busy = false;
      this.resetHint();
    }
  }

  private nextBotMove() {
    return chooseMove(this.game, hashSeed('ui-bot', this.game.movesUsed, this.game.score));
  }

  /** Coup choisi par le bot (tests de bout en bout et démonstration). */
  async botMove(): Promise<boolean> {
    if (this.busy || this.ended) return false;
    const m = this.nextBotMove();
    if (!m) return false;
    return this.trySwap(m.a, m.b);
  }

  /** Le prochain coup du bot finirait-il la partie ? Simulé sur une copie (tests de bout en bout). */
  botMoveEnds(): boolean {
    const m = this.nextBotMove();
    if (!m) return false;
    const sim = this.game.clone();
    sim.play(m.a, m.b);
    return sim.status !== 'playing';
  }

  private async finish(): Promise<void> {
    this.ended = true;
    window.clearTimeout(this.hintTimer);
    const won = this.game.status === 'won';
    if (won) {
      this.sound.sfx('win');
      this.view.fx.text('Objectifs atteints !', this.view.canvas.clientWidth / 2, this.view.canvas.clientHeight / 2, this.view.cell * 0.85, '#ffd27a');
      await this.view.tweens.wait(700);
      const events = this.game.finale();
      if (events.length) {
        this.view.fx.text('Feu d’artifice !', this.view.canvas.clientWidth / 2, this.view.canvas.clientHeight * 0.3, this.view.cell * 0.8, '#9fe3ff');
        await this.view.play(events);
        this.hud.update();
      }
      await this.view.tweens.wait(400);
    } else {
      this.sound.sfx('lose');
      // Défaite avec des coups restants : la grille est bloquée (sortie de secours du remélange).
      if (this.game.movesLeft > 0) this.view.fx.text('Grille bloquée', this.view.canvas.clientWidth / 2, this.view.canvas.clientHeight / 2, this.view.cell * 0.8, '#9fe3ff');
      await this.view.tweens.wait(500);
    }
    if (this.destroyed) return;
    this.opts.onEnd({ won, score: this.game.score, stars: this.game.starsFor(), game: this.game });
  }

  destroy(): void {
    this.destroyed = true;
    window.clearTimeout(this.hintTimer);
    this.detach();
    this.resizeObs.disconnect();
    cancelAnimationFrame(this.layoutFrame);
    this.view.stop();
    this.el.remove();
  }
}
