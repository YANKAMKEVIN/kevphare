import type { Board } from '../core/board';
import type { Move, Pos, Special } from '../core/types';
import { BoardAtlas, drawCursor, drawSelection, renderBoardBackground } from './boardArt';
import { Fx } from './fx';
import { PulseClip, type Redraw } from './pulse';
import { TileAtlas } from './tileArt';
import { Tweens } from './tween';

/** Pièce affichée (position en cases, fractionnaire pendant une animation). */
export interface Sprite {
  id: number;
  color: number;
  special: Special;
  x: number;
  y: number;
  scale: number;
  alpha: number;
}

/**
 * Canvas du plateau : taille, état affiché (pièces, sable, caisses, filets, sélection, curseur,
 * indice) et dessin, complet ou limité aux cases qui battent. Les animations des coups sont dans
 * BoardView.
 */
export abstract class BoardCanvas {
  readonly ctx: CanvasRenderingContext2D;
  readonly tweens = new Tweens();
  readonly fx = new Fx();
  board: Board;
  cell = 40;
  protected ox = 0;
  protected oy = 0;
  protected dpr = 1;
  protected cssW = 0;
  protected cssH = 0;
  protected tiles: TileAtlas | null = null;
  protected art: BoardAtlas | null = null;
  protected bg: HTMLCanvasElement | null = null;
  protected sprites = new Map<number, Sprite>();
  protected sand: number[] = [];
  protected crate: number[] = [];
  protected net: number[] = [];
  protected shake = 0;
  protected time = 0;
  protected dirty = true;
  protected readonly pulse = new PulseClip();
  /** Images dessinées en entier / seulement sur les cases qui battent (mesures et tests). */
  readonly drawn = { full: 0, pulse: 0 };
  protected sel: Pos | null = null;
  protected cur: Pos | null = null;
  protected hintMove: Move | null = null;

  constructor(
    readonly canvas: HTMLCanvasElement,
    board: Board,
  ) {
    this.ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
    this.board = board;
    // Contexte du canvas perdu puis rendu (appli passée derrière sur Android, pilote graphique
    // relancé) : il revient vide, et au repos seules les cases qui battent seraient repeintes.
    canvas.addEventListener('contextrestored', () => this.invalidate());
  }

  get selected(): Pos | null {
    return this.sel;
  }

  set selected(p: Pos | null) {
    this.sel = p;
    this.invalidate();
  }

  /** Curseur du clavier (null quand on joue au doigt ou à la souris). */
  get cursor(): Pos | null {
    return this.cur;
  }

  set cursor(p: Pos | null) {
    this.cur = p;
    this.invalidate();
  }

  get hint(): Move | null {
    return this.hintMove;
  }

  set hint(m: Move | null) {
    this.hintMove = m;
    this.invalidate();
  }

  get speed(): number {
    return this.tweens.speed;
  }

  set speed(v: number) {
    this.tweens.speed = v;
  }

  /** Adapte la taille du canvas et la taille des cases à l'espace disponible. */
  resize(cssW: number, cssH: number): void {
    const b = this.board;
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.cell = Math.max(24, Math.floor(Math.min(cssW / (b.w + 0.4), cssH / (b.h + 0.4))));
    this.cssW = Math.round(this.cell * (b.w + 0.4));
    this.cssH = Math.round(this.cell * (b.h + 0.4));
    this.ox = this.cell * 0.2;
    this.oy = this.cell * 0.2;
    this.canvas.width = Math.round(this.cssW * this.dpr);
    this.canvas.height = Math.round(this.cssH * this.dpr);
    this.canvas.style.width = `${this.cssW}px`;
    this.canvas.style.height = `${this.cssH}px`;
    const px = Math.round(this.cell * this.dpr);
    this.tiles = new TileAtlas(px);
    this.art = new BoardAtlas(px);
    this.bg = renderBoardBackground(b, this.art, this.canvas.width, this.canvas.height, this.dpr, this.cell, this.ox);
    this.invalidate();
  }

  /** Recopie exactement l'état de la grille (après chaque coup, par sécurité). */
  sync(board: Board = this.board): void {
    this.board = board;
    this.sprites.clear();
    board.cells.forEach((c) => {
      if (c.tile) this.sprites.set(c.tile.id, { id: c.tile.id, color: c.tile.color, special: c.tile.special, x: c.x, y: c.y, scale: 1, alpha: 1 });
    });
    this.sand = board.cells.map((c) => c.sand);
    this.crate = board.cells.map((c) => c.crate);
    this.net = board.cells.map((c) => c.net);
    this.invalidate();
  }

  /** Case sous un point de l'écran (coordonnées client), ou null. */
  cellAt(clientX: number, clientY: number): Pos | null {
    const r = this.canvas.getBoundingClientRect();
    const x = Math.floor((clientX - r.left - this.ox) / this.cell);
    const y = Math.floor((clientY - r.top - this.oy) / this.cell);
    const c = this.board.at(x, y);
    return c && !c.void ? { x, y } : null;
  }

  /** Centre d'une case en coordonnées client (tests de bout en bout). */
  clientCenter(x: number, y: number): { x: number; y: number } {
    const r = this.canvas.getBoundingClientRect();
    const [cx, cy] = this.center(x, y);
    return { x: r.left + cx, y: r.top + cy };
  }

  protected center(x: number, y: number): [number, number] {
    return [this.ox + (x + 0.5) * this.cell, this.oy + (y + 0.5) * this.cell];
  }

  /**
   * Que redessiner ? Pendant une animation : tout, plus une image après sa fin (dernière position,
   * dernières particules). Au repos : seulement les cases qui battent (objets spéciaux, indice), ou
   * rien du tout : le canvas garde sa dernière image et le téléphone économise sa batterie.
   */
  protected needsDraw(): Redraw {
    if (this.tweens.active || this.fx.active || this.shake > 0.3) {
      this.dirty = true;
      return 'full';
    }
    if (this.dirty) {
      this.dirty = false;
      return 'full';
    }
    if (this.hint) return 'pulse';
    for (const s of this.sprites.values()) if (s.special !== 'none') return 'pulse';
    return 'none';
  }

  /** Redessine seulement les cases qui battent : le reste du canvas est déjà à jour. */
  drawPulses(): void {
    const p = this.pulse;
    const { cell: c, ox, oy, dpr } = this;
    p.reset();
    for (const s of this.sprites.values()) if (s.special !== 'none' && s.alpha > 0) p.add(ox + s.x * c, oy + s.y * c, c, dpr);
    if (this.hint) {
      p.add(ox + this.hint.a.x * c, oy + this.hint.a.y * c, c, dpr);
      p.add(ox + this.hint.b.x * c, oy + this.hint.b.y * c, c, dpr);
    }
    if (p.count === 0) return;
    this.ctx.save();
    p.clip(this.ctx);
    this.paint();
    this.ctx.restore();
    this.drawn.pulse++;
  }

  /** Surface repeinte à la dernière image partielle, en part du canvas (mesures et tests). */
  get pulseShare(): number {
    return this.pulse.area() / Math.max(1, this.canvas.width * this.canvas.height);
  }

  /** Demande un rendu à la prochaine image (sélection, redimensionnement…). */
  invalidate(): void {
    this.dirty = true;
    this.wake();
  }

  /** Relance la boucle d'images si elle dort (voir BoardView). */
  protected wake(): void {}

  draw(): void {
    this.paint();
    this.drawn.full++;
  }

  protected paint(): void {
    const { ctx, cell: c } = this;
    if (!this.tiles || !this.art || !this.bg) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    const sx = this.shake > 0.3 ? (Math.random() - 0.5) * this.shake : 0;
    const sy = this.shake > 0.3 ? (Math.random() - 0.5) * this.shake : 0;
    // Le fond a déjà la taille du canvas : recopié pixel pour pixel, sans rééchantillonnage.
    ctx.setTransform(1, 0, 0, 1, sx * this.dpr, sy * this.dpr);
    ctx.drawImage(this.bg, 0, 0);
    ctx.setTransform(this.dpr, 0, 0, this.dpr, sx * this.dpr, sy * this.dpr);
    const b = this.board;
    for (let i = 0; i < b.cells.length; i++) {
      const x = this.ox + (i % b.w) * c;
      const y = this.oy + Math.floor(i / b.w) * c;
      const sand = this.sand[i] ?? 0;
      if (sand > 0) ctx.drawImage(this.art.sand[Math.min(2, sand) - 1] as HTMLCanvasElement, x, y, c, c);
      const crate = this.crate[i] ?? 0;
      if (crate > 0) ctx.drawImage(this.art.crate[Math.min(2, crate) - 1] as HTMLCanvasElement, x, y, c, c);
    }
    if (this.sel) drawSelection(ctx, this.ox + this.sel.x * c, this.oy + this.sel.y * c, c);
    const hintOn = this.hint ? Math.sin(this.time * 6) * 0.5 + 0.5 : 0;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, this.oy - c * 0.1, this.cssW, this.cssH);
    ctx.clip();
    for (const s of this.sprites.values()) {
      if (s.alpha <= 0 || s.scale <= 0) continue;
      let scale = s.scale;
      if (this.hint && ((Math.round(s.x) === this.hint.a.x && Math.round(s.y) === this.hint.a.y) || (Math.round(s.x) === this.hint.b.x && Math.round(s.y) === this.hint.b.y))) {
        scale *= 1 + hintOn * 0.12;
      }
      if (s.special !== 'none') scale *= 1 + Math.sin(this.time * 4 + s.id) * 0.03;
      const img = this.tiles.get(s.color, s.special);
      // Pas de tableau temporaire par pièce et par image : calcul en ligne du centre.
      const px = this.ox + (s.x + 0.5) * c;
      const py = this.oy + (s.y + 0.5) * c;
      const size = c * scale;
      ctx.globalAlpha = s.alpha;
      ctx.drawImage(img, px - size / 2, py - size / 2, size, size);
    }
    ctx.restore();
    ctx.globalAlpha = 1;
    for (let i = 0; i < b.cells.length; i++) {
      if ((this.net[i] ?? 0) > 0) ctx.drawImage(this.art.net, this.ox + (i % b.w) * c, this.oy + Math.floor(i / b.w) * c, c, c);
    }
    if (this.cur) drawCursor(ctx, this.ox + this.cur.x * c, this.oy + this.cur.y * c, c);
    this.fx.draw(ctx, this.cssW, this.cssH, c);
  }
}
