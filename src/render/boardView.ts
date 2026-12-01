import { TILE_TONES } from '../art/palette';
import type { ClearEvent, ConvertEvent, FallEvent, GameEvent, ShuffleEvent, SwapEvent } from '../core/events';
import type { Pos } from '../core/types';
import { BoardCanvas, type Sprite } from './boardCanvas';
import { FrameWork } from './frameWork';
import { FrameLoop } from './loop';
import { estimateMs, paceSpeed } from './timing';
import { ease } from './tween';

/** Sons demandés par le rendu (branchés sur le moteur audio par l'application). */
export type Sfx = 'swap' | 'nope' | 'pop' | 'rocket' | 'bomb' | 'phare' | 'crate' | 'sand' | 'land' | 'special' | 'shuffle';

const PRAISE = ['', '', 'Bien !', 'Superbe !', 'Magnifique !', 'Lumineux !'];

/** Plateau animé : boucle d'images et animation des événements d'un coup. */
export class BoardView extends BoardCanvas {
  /** Travail par image (mesures de performance, parcours Android). */
  readonly work = new FrameWork();
  private readonly loop = new FrameLoop((now, dt) => {
    const t0 = performance.now();
    this.time += dt;
    this.tweens.update(now);
    this.fx.update(dt);
    this.shake *= Math.pow(0.002, dt);
    const r = this.needsDraw();
    if (r === 'full') this.draw();
    else if (r === 'pulse') this.drawPulses();
    this.work.add(performance.now() - t0);
    return r !== 'none';
  });
  onSfx: (s: Sfx, cascade?: number) => void = () => undefined;

  private spriteAt(p: Pos): Sprite | undefined {
    for (const s of this.sprites.values()) if (Math.round(s.x) === p.x && Math.round(s.y) === p.y && s.alpha > 0) return s;
    return undefined;
  }

  /**
   * Anime les événements d'un coup. Avec `budgetMs`, l'animation accélère autant qu'il faut pour
   * tenir dans ce temps (bouquet final : il ne fait jamais attendre le joueur).
   */
  async play(events: GameEvent[], budgetMs?: number): Promise<void> {
    const base = this.speed;
    const t0 = performance.now();
    let rest = budgetMs === undefined ? 0 : estimateMs(events);
    for (const ev of events) {
      if (budgetMs !== undefined) {
        // Un toucher a pu tout abréger entre-temps (vitesse 0) : on ne relance pas l'animation.
        if (this.speed > 0) this.speed = paceSpeed(base, budgetMs - (performance.now() - t0), rest);
        rest -= estimateMs([ev]);
      }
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
    this.tweens.onAdd = this.fx.onAdd = () => this.loop.wake();
    this.loop.start();
  }

  protected override wake(): void {
    this.loop.wake();
  }

  /** La boucle d'animation est-elle en service (fausse quand l'onglet est caché) ? */
  get looping(): boolean {
    return this.loop.active;
  }

  /** Une image est-elle demandée en ce moment ? (fausse au repos, sans rien qui bouge) */
  get ticking(): boolean {
    return this.loop.ticking;
  }

  stop(): void {
    this.loop.stop();
    this.tweens.halt();
    this.fx.clear();
  }
}
