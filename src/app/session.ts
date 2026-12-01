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
import { Coach } from '../ui/coach';
import { h } from '../ui/dom';
import { Hud } from '../ui/hud';

export interface SessionEnd {
  won: boolean;
  score: number;
  stars: number;
  /** Coups qu'il restait à l'instant où les objectifs ont été atteints (avant le feu d'artifice). */
  movesSpared: number;
  game: Game;
}

/** Durée maximale du bouquet final : la fête entière (annonce, bouquet, pause) reste sous 2,5 s. */
const FINALE_MS = 1500;

/** Une partie à l'écran : relie le moteur, le rendu, les entrées et le HUD. */
export class Session {
  readonly game: Game;
  readonly view: BoardView;
  readonly hud: Hud;
  readonly el: HTMLElement;
  private busy = false;
  private ended = false;
  /** Durée de la fête de fin de niveau, du dernier coup résolu à la fenêtre de résultat (ms). */
  celebrationMs = 0;
  private destroyed = false;
  private hintTimer = 0;
  private detach: () => void;
  private resizeObs: ResizeObserver;
  private layoutFrame = 0;
  private coach: Coach | null = null;

  constructor(
    level: PlayableLevel,
    seed: number,
    private readonly sound: Sound,
    private readonly opts: { speed: number; backdrop: string; backdropLayers: HTMLElement[]; onEnd: (r: SessionEnd) => void; onPause: () => void; coach?: string },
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
    if (this.opts.coach && !this.coach && !this.ended && this.game.movesUsed === 0) this.startCoach(this.opts.coach);
    this.coach?.place();
  }

  start(): void {
    this.view.start();
    this.resetHint();
  }

  /** Coup montré par la main : un coup qui déplace une pièce de l'objectif et le fait avancer. */
  private coachMove() {
    const moves = listMoves(this.game.board);
    const wanted = new Set(this.game.level.goals.flatMap((g) => (g.kind === 'collect' ? [g.color] : [])));
    const color = (p: Pos) => this.game.board.at(p.x, p.y)?.tile?.color ?? -1;
    const helps = (m: { a: Pos; b: Pos }) => {
      const sim = this.game.clone();
      sim.play(m.a, m.b);
      return sim.goals().some((g) => g.done > 0);
    };
    return moves.find((m) => (wanted.has(color(m.a)) || wanted.has(color(m.b))) && helps(m)) ?? moves.find(helps) ?? moves[0];
  }

  private startCoach(text: string): void {
    const m = this.coachMove();
    if (m) this.coach = new Coach(this.el, this.view, m, text);
  }

  private endCoach(): void {
    this.coach?.remove();
    this.coach = null;
  }

  /** La main fantôme du premier niveau est-elle affichée ? (tests de bout en bout) */
  get coaching(): boolean {
    return this.coach !== null;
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
      if (r.valid) this.endCoach();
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
    const t0 = performance.now();
    window.clearTimeout(this.hintTimer);
    const won = this.game.status === 'won';
    const movesSpared = this.game.movesLeft;
    if (won) {
      this.sound.sfx('win');
      this.view.fx.text('Objectifs atteints !', this.view.canvas.clientWidth / 2, this.view.canvas.clientHeight / 2, this.view.cell * 0.85, '#ffd27a');
      // La fête est courte et n'attend pas le joueur : un toucher l'abrège, et le bouquet accélère
      // pour tenir en moins de deux secondes (avec 13 coups d'avance, il durait plus de 13 s).
      const hurry = () => {
        this.view.speed = 0;
        this.view.tweens.flush();
      };
      this.el.addEventListener('pointerdown', hurry);
      await this.view.tweens.wait(450);
      const events = this.game.finale();
      if (events.length) {
        this.view.fx.text('Feu d’artifice !', this.view.canvas.clientWidth / 2, this.view.canvas.clientHeight * 0.3, this.view.cell * 0.8, '#9fe3ff');
        await this.view.play(events, FINALE_MS);
        this.hud.update();
      }
      await this.view.tweens.wait(250);
      this.el.removeEventListener('pointerdown', hurry);
    } else {
      this.sound.sfx('lose');
      // Défaite avec des coups restants : la grille est bloquée (sortie de secours du remélange).
      if (this.game.movesLeft > 0) this.view.fx.text('Grille bloquée', this.view.canvas.clientWidth / 2, this.view.canvas.clientHeight / 2, this.view.cell * 0.8, '#9fe3ff');
      await this.view.tweens.wait(500);
    }
    if (this.destroyed) return;
    this.celebrationMs = performance.now() - t0;
    this.opts.onEnd({ won, score: this.game.score, stars: this.game.starsFor(), movesSpared, game: this.game });
  }

  destroy(): void {
    this.destroyed = true;
    this.coach?.el.remove();
    window.clearTimeout(this.hintTimer);
    this.detach();
    this.resizeObs.disconnect();
    cancelAnimationFrame(this.layoutFrame);
    this.view.stop();
    this.el.remove();
  }
}
