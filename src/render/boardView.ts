import { TILE_TONES } from '../art/palette';
import type { Board } from '../core/board';
import type { ClearEvent, ConvertEvent, FallEvent, GameEvent, ShuffleEvent, SwapEvent } from '../core/events';
import type { Move, Pos, Special } from '../core/types';
import { BoardAtlas, drawCursor, drawSelection, renderBoardBackground } from './boardArt';
import { Fx } from './fx';
import { FrameLoop } from './loop';
import { TileAtlas } from './tileArt';
import { ease, Tweens } from './tween';

/** Sons demandés par le rendu (branchés sur le moteur audio par l'application). */
export type Sfx = 'swap' | 'nope' | 'pop' | 'rocket' | 'bomb' | 'phare' | 'crate' | 'sand' | 'land' | 'special' | 'shuffle';

interface Sprite {
  id: number;
  color: number;
  special: Special;
  x: number;
  y: number;
  scale: number;
  alpha: number;
}

const PRAISE = ['', '', 'Bien !', 'Superbe !', 'Magnifique !', 'Lumineux !'];

export class BoardView {
  readonly ctx: CanvasRenderingContext2D;
  readonly tweens = new Tweens();
  readonly fx = new Fx();
  board: Board;
  cell = 40;
  private ox = 0;
  private oy = 0;
  private dpr = 1;
  private cssW = 0;
  private cssH = 0;
  private tiles: TileAtlas | null = null;
  private art: BoardAtlas | null = null;
  private bg: HTMLCanvasElement | null = null;
  private sprites = new Map<number, Sprite>();
  private sand: number[] = [];
  private crate: number[] = [];
  private net: number[] = [];
  private shake = 0;
  private time = 0;
  private dirty = true;
  private readonly loop = new FrameLoop((now, dt) => {
    this.time += dt;
    this.tweens.update(now);
    this.fx.update(dt);
    this.shake *= Math.pow(0.002, dt);
    if (this.needsDraw()) this.draw();
  });
  private sel: Pos | null = null;
  private cur: Pos | null = null;
  private hintMove: Move | null = null;
  onSfx: (s: Sfx, cascade?: number) => void = () => undefined;

  constructor(
    readonly canvas: HTMLCanvasElement,
    board: Board,
  ) {
    this.ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
    this.board = board;
  }

  get selected(): Pos | null {
    return this.sel;
  }

  set selected(p: Pos | null) {
    this.sel = p;
    this.dirty = true;
  }

  /** Curseur du clavier (null quand on joue au doigt ou à la souris). */
  get cursor(): Pos | null {
    return this.cur;
  }

  set cursor(p: Pos | null) {
    this.cur = p;
    this.dirty = true;
  }

  get hint(): Move | null {
    return this.hintMove;
  }

  set hint(m: Move | null) {
    this.hintMove = m;
    this.dirty = true;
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
    this.dirty = true;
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
    this.dirty = true;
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

  private center(x: number, y: number): [number, number] {
    return [this.ox + (x + 0.5) * this.cell, this.oy + (y + 0.5) * this.cell];
  }

  private spriteAt(p: Pos): Sprite | undefined {
    for (const s of this.sprites.values()) if (Math.round(s.x) === p.x && Math.round(s.y) === p.y && s.alpha > 0) return s;
    return undefined;
  }

  async play(events: GameEvent[]): Promise<void> {
    for (const ev of events) {
      if (ev.kind === 'swap') await this.animSwap(ev);
      else if (ev.kind === 'clear') await this.animClear(ev);
      else if (ev.kind === 'fall') await this.animFall(ev);
      else if (ev.kind === 'shuffle') await this.animShuffle(ev);
      else await this.animConvert(ev);
    }
    this.sync();
  }

  private async animSwap(ev: SwapEvent): Promise<void> {
    const sa = this.spriteAt(ev.a);
    const sb = this.spriteAt(ev.b);
    if (!sa || !sb) return;
    const move = (dur: number, from: [Pos, Pos], to: [Pos, Pos]) =>
      this.tweens.add(dur, (p) => {
        sa.x = from[0].x + (to[0].x - from[0].x) * p;
        sa.y = from[0].y + (to[0].y - from[0].y) * p;
        sb.x = from[1].x + (to[1].x - from[1].x) * p;
        sb.y = from[1].y + (to[1].y - from[1].y) * p;
      });
    this.onSfx(ev.valid ? 'swap' : 'nope');
    await move(140, [ev.a, ev.b], [ev.b, ev.a]);
    if (!ev.valid) await move(160, [ev.b, ev.a], [ev.a, ev.b]);
  }

  private async animClear(ev: ClearEvent): Promise<void> {
    const c = this.cell;
    let cx = 0;
    let cy = 0;
    for (const r of ev.removed) {
      const s = this.sprites.get(r.id);
      const [px, py] = this.center(r.x, r.y);
      cx += px;
      cy += py;
      this.fx.burst(px, py, r.color >= 0 ? r.color : 6, r.special === 'none' ? 6 : 14, c * 3.2, c * 0.45);
      if (s) {
        void this.tweens.add(200, (p) => {
          s.scale = p < 0.35 ? 1 + p * 0.7 : Math.max(0, 1.25 * (1 - (p - 0.35) / 0.65));
          s.alpha = 1 - p * p;
        }).then(() => this.sprites.delete(r.id));
      }
    }
    let big = false;
    for (const bl of ev.blasts) {
      const [bx, by] = this.center(bl.x, bl.y);
      const tone = bl.color !== undefined && bl.color >= 0 ? (TILE_TONES[bl.color]?.glow ?? '#ffd27a') : '#ffd27a';
      if (bl.kind === 'row') this.fx.beam('row', 0, by, 0, 0, '#ffd27a');
      else if (bl.kind === 'col') this.fx.beam('col', bx, 0, 0, 0, '#ffd27a');
      else if (bl.kind === 'area') {
        this.fx.beam('ring', bx, by, 0, 0, '#ffb46b', c * ((bl.radius ?? 1) + 0.8));
        big = true;
      } else {
        for (const t of bl.targets ?? []) {
          const p = this.board.pos(t);
          const [tx, ty] = this.center(p.x, p.y);
          this.fx.beam('ray', bx, by, tx, ty, tone);
        }
        this.fx.beam('ring', bx, by, 0, 0, '#fff3c4', c * 3);
        big = true;
      }
      this.onSfx(bl.kind === 'row' || bl.kind === 'col' ? 'rocket' : bl.kind === 'area' ? 'bomb' : 'phare');
    }
    if (big) this.shake = Math.max(this.shake, c * 0.18);
    for (const k of ev.crates) {
      const [px, py] = this.center(k.x, k.y);
      this.fx.burst(px, py, 7, 10, c * 2.6, c * 0.4);
      this.crate[this.board.idx(k.x, k.y)] = k.hp;
      this.onSfx('crate');
    }
    for (const sd of ev.sand) {
      const [px, py] = this.center(sd.x, sd.y);
      this.fx.burst(px, py, 7, 7, c * 1.8, c * 0.35);
      this.sand[this.board.idx(sd.x, sd.y)] = sd.layers;
    }
    if (ev.sand.length) this.onSfx('sand');
    for (const n of ev.nets) this.net[this.board.idx(n.x, n.y)] = n.layers;
    if (ev.removed.length) {
      this.onSfx('pop', ev.cascade);
      const n = ev.removed.length;
      this.fx.text(`+${ev.scoreGain}`, cx / n, cy / n, c * 0.48);
      const praise = PRAISE[Math.min(PRAISE.length - 1, ev.cascade + 1)] ?? '';
      if (praise && ev.cascade >= 1) this.fx.text(praise, this.cssW / 2, this.cssH * 0.42, c * 0.9, '#ffd27a');
    }
    await this.tweens.wait(170);
    for (const cr of ev.created) {
      const s: Sprite = { id: cr.tile.id, color: cr.tile.color, special: cr.tile.special, x: cr.x, y: cr.y, scale: 0, alpha: 1 };
      this.sprites.set(s.id, s);
      const [px, py] = this.center(cr.x, cr.y);
      this.fx.burst(px, py, 6, 16, c * 2.4, c * 0.5);
      this.onSfx('special');
      void this.tweens.add(260, (p) => (s.scale = p), ease.outBack);
    }
    await this.tweens.wait(ev.created.length ? 120 : 40);
  }

  private async animFall(ev: FallEvent): Promise<void> {
    const jobs: Promise<void>[] = [];
    const fallDur = (d: number) => 110 + 60 * Math.sqrt(Math.max(0.1, d));
    for (const m of ev.moves) {
      const s = this.sprites.get(m.id);
      if (!s) continue;
      const fx = s.x;
      const fy = s.y;
      jobs.push(
        this.tweens.add(fallDur(m.to.y - fy), (p) => {
          s.x = fx + (m.to.x - fx) * p;
          s.y = fy + (m.to.y - fy) * p;
        }, ease.outBounce),
      );
    }
    for (const sp of ev.spawns) {
      const s: Sprite = { id: sp.tile.id, color: sp.tile.color, special: sp.tile.special, x: sp.to.x, y: sp.fromY, scale: 1, alpha: 1 };
      this.sprites.set(s.id, s);
      const fy = s.y;
      jobs.push(this.tweens.add(fallDur(sp.to.y - fy), (p) => (s.y = fy + (sp.to.y - fy) * p), ease.outBounce));
    }
    await Promise.all(jobs);
    if (jobs.length) this.onSfx('land');
  }

  private async animShuffle(ev: ShuffleEvent): Promise<void> {
    this.onSfx('shuffle');
    this.fx.text('Mélange !', this.cssW / 2, this.cssH / 2, this.cell * 0.9, '#9fe3ff');
    const finals = new Map(ev.recolored.map((r) => [r.id, r]));
    await Promise.all(
      ev.moves.map((m) => {
        const s = this.sprites.get(m.id);
        if (!s) return Promise.resolve();
        return this.tweens.add(420, (p) => {
          s.x = m.from.x + (m.to.x - m.from.x) * p;
          s.y = m.from.y + (m.to.y - m.from.y) * p;
          s.scale = 1 - Math.sin(p * Math.PI) * 0.35;
          const f = finals.get(m.id);
          if (p > 0.5 && f) {
            s.color = f.color;
            s.special = f.special;
          }
        });
      }),
    );
  }

  private async animConvert(ev: ConvertEvent): Promise<void> {
    for (const t of ev.tiles) {
      const s = this.spriteAt(t);
      const [px, py] = this.center(t.x, t.y);
      if (ev.source) {
        const [sx, sy] = this.center(ev.source.x, ev.source.y);
        this.fx.beam('ray', sx, sy, px, py, '#ffe9a8');
      }
      this.fx.burst(px, py, 6, 8, this.cell * 2, this.cell * 0.4);
      if (s) s.special = t.tile.special;
    }
    this.onSfx('special');
    await this.tweens.wait(ev.source ? 260 : 120);
  }

  start(): void {
    this.loop.start();
  }

  /** La boucle d'animation tourne-t-elle (fausse quand l'onglet est caché) ? */
  get looping(): boolean {
    return this.loop.active;
  }

  /**
   * Faut-il redessiner ? Au repos (aucune animation, aucun objet spécial qui pulse, pas d'indice),
   * on ne redessine pas : le canvas garde sa dernière image et le téléphone économise sa batterie.
   */
  private needsDraw(): boolean {
    if (this.dirty || this.tweens.active || this.fx.active || this.shake > 0.3 || this.hint) {
      this.dirty = false;
      return true;
    }
    for (const s of this.sprites.values()) if (s.special !== 'none') return true;
    return false;
  }

  /** Demande un rendu à la prochaine image (sélection, redimensionnement…). */
  invalidate(): void {
    this.dirty = true;
  }

  stop(): void {
    this.loop.stop();
    this.tweens.halt();
    this.fx.clear();
  }

  draw(): void {
    const { ctx, cell: c } = this;
    if (!this.tiles || !this.art || !this.bg) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    const sx = this.shake > 0.3 ? (Math.random() - 0.5) * this.shake : 0;
    const sy = this.shake > 0.3 ? (Math.random() - 0.5) * this.shake : 0;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, sx * this.dpr, sy * this.dpr);
    ctx.drawImage(this.bg, 0, 0, this.cssW, this.cssH);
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
