import { TILE_TONES } from '../art/palette';
import { glowSprite } from './boardArt';

/** Particules, faisceaux et textes flottants (pool fixe, pas d'allocation en jeu). */

interface Particle {
  alive: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  size: number;
  sprite: number;
  gravity: number;
}

interface Beam {
  kind: 'row' | 'col' | 'ring' | 'ray';
  x: number;
  y: number;
  x2: number;
  y2: number;
  life: number;
  max: number;
  color: string;
  radius: number;
}

export interface FloatText {
  text: string;
  x: number;
  y: number;
  life: number;
  max: number;
  size: number;
  color: string;
}

const POOL = 360;

/** Retire sur place les éléments éteints (pas de nouveau tableau à chaque image). */
export function compact<T extends { life: number }>(list: T[]): void {
  let n = 0;
  for (let i = 0; i < list.length; i++) {
    const item = list[i] as T;
    if (item.life > 0) list[n++] = item;
  }
  list.length = n;
}

export class Fx {
  private parts: Particle[] = Array.from({ length: POOL }, () => ({ alive: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, size: 1, sprite: 0, gravity: 0 }));
  private beams: Beam[] = [];
  texts: FloatText[] = [];
  private sprites: HTMLCanvasElement[];
  private cursor = 0;
  /** Multiplicateur de densité (mouvements réduits / appareils modestes). */
  density = 1;
  /** Appelée à chaque nouvel effet (réveille la boucle d'images). */
  onAdd: () => void = () => undefined;

  constructor() {
    this.sprites = [...TILE_TONES.map((t) => glowSprite(32, t.glow)), glowSprite(32, '#ffd27a'), glowSprite(32, '#e6c48c')];
  }

  /** Index de sprite : 0..5 couleurs, 6 or, 7 sable. */
  burst(x: number, y: number, sprite: number, n: number, speed: number, size: number): void {
    const count = Math.round(n * this.density);
    for (let i = 0; i < count; i++) {
      const p = this.parts[this.cursor] as Particle;
      this.cursor = (this.cursor + 1) % POOL;
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.4 + Math.random() * 0.8);
      p.alive = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(a) * v;
      p.vy = Math.sin(a) * v - speed * 0.3;
      p.max = p.life = 0.45 + Math.random() * 0.4;
      p.size = size * (0.5 + Math.random() * 0.8);
      p.sprite = sprite;
      p.gravity = speed * 1.6;
    }
    if (count > 0) this.onAdd();
  }

  beam(kind: Beam['kind'], x: number, y: number, x2: number, y2: number, color: string, radius = 0): void {
    this.beams.push({ kind, x, y, x2, y2, life: 0.38, max: 0.38, color, radius });
    this.onAdd();
  }

  text(text: string, x: number, y: number, size: number, color = '#fff6dc'): void {
    this.texts.push({ text, x, y, life: 0.9, max: 0.9, size, color });
    this.onAdd();
  }

  get active(): boolean {
    if (this.beams.length > 0 || this.texts.length > 0) return true;
    for (const p of this.parts) if (p.alive) return true;
    return false;
  }

  clear(): void {
    for (const p of this.parts) p.alive = false;
    this.beams = [];
    this.texts = [];
  }

  update(dt: number): void {
    for (const p of this.parts) {
      if (!p.alive) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.alive = false;
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    for (const b of this.beams) b.life -= dt;
    compact(this.beams);
    for (const t of this.texts) {
      t.life -= dt;
      t.y -= 40 * dt;
    }
    compact(this.texts);
  }

  draw(ctx: CanvasRenderingContext2D, w: number, h: number, cell: number): void {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const b of this.beams) {
      const k = b.life / b.max;
      ctx.globalAlpha = k;
      if (b.kind === 'row' || b.kind === 'col') {
        const thick = cell * (0.25 + 0.6 * k);
        const g = b.kind === 'row' ? ctx.createLinearGradient(0, b.y - thick, 0, b.y + thick) : ctx.createLinearGradient(b.x - thick, 0, b.x + thick, 0);
        g.addColorStop(0, b.color + '00');
        g.addColorStop(0.5, '#ffffff');
        g.addColorStop(1, b.color + '00');
        ctx.fillStyle = g;
        if (b.kind === 'row') ctx.fillRect(0, b.y - thick, w, thick * 2);
        else ctx.fillRect(b.x - thick, 0, thick * 2, h);
      } else if (b.kind === 'ring') {
        ctx.strokeStyle = b.color;
        ctx.lineWidth = cell * 0.35 * k;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius * (1.15 - k * 0.6), 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.strokeStyle = b.color;
        ctx.lineWidth = cell * 0.12 * k;
        ctx.beginPath();
        ctx.moveTo(b.x, b.y);
        ctx.lineTo(b.x2, b.y2);
        ctx.stroke();
      }
    }
    for (const p of this.parts) {
      if (!p.alive) continue;
      const k = p.life / p.max;
      ctx.globalAlpha = Math.min(1, k * 1.5);
      const s = p.size * (0.6 + 0.4 * k);
      ctx.drawImage(this.sprites[p.sprite] as HTMLCanvasElement, p.x - s / 2, p.y - s / 2, s, s);
    }
    ctx.restore();
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const t of this.texts) {
      const k = t.life / t.max;
      ctx.globalAlpha = Math.min(1, k * 2);
      const scale = 1 + (1 - k) * 0.15;
      ctx.font = `800 ${Math.round(t.size * scale)}px "Nunito Variable", Nunito, system-ui, sans-serif`;
      ctx.lineWidth = Math.max(3, t.size * 0.18);
      ctx.strokeStyle = 'rgba(8, 20, 35, 0.85)';
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.restore();
  }
}
