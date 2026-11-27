import { TILE_TONES, type TileTone } from '../art/palette';
import type { Special } from '../core/types';

/**
 * Pièces dessinées procéduralement puis mises en cache dans des canvas hors écran :
 * le rendu de chaque image ne fait ensuite que des drawImage (rapide sur mobile).
 */

type Ctx = CanvasRenderingContext2D;

function shapePath(color: number, s: number): Path2D {
  const p = new Path2D();
  const c = s / 2;
  const r = s * 0.4;
  switch (color) {
    case 0: {
      // Coquillage Saint-Jacques : éventail à côtes.
      p.moveTo(c, c + r * 0.98);
      p.lineTo(c - r * 0.32, c + r * 0.62);
      p.bezierCurveTo(c - r * 1.15, c + r * 0.35, c - r * 1.1, c - r * 0.95, c, c - r * 0.92);
      p.bezierCurveTo(c + r * 1.1, c - r * 0.95, c + r * 1.15, c + r * 0.35, c + r * 0.32, c + r * 0.62);
      p.closePath();
      break;
    }
    case 1: {
      // Étoile de mer à branches arrondies.
      const pts = 5;
      for (let i = 0; i <= pts * 2; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / pts;
        const rr = i % 2 === 0 ? r * 1.02 : r * 0.47;
        const x = c + Math.cos(a) * rr;
        const y = c + 0.04 * s + Math.sin(a) * rr;
        if (i === 0) p.moveTo(x, y);
        else {
          const pa = -Math.PI / 2 + ((i - 0.5) * Math.PI) / pts;
          const pr = r * 0.74;
          p.quadraticCurveTo(c + Math.cos(pa) * pr, c + 0.04 * s + Math.sin(pa) * pr, x, y);
        }
      }
      p.closePath();
      break;
    }
    case 2: {
      // Feuille d'algue en amande.
      p.moveTo(c, c - r * 1.02);
      p.bezierCurveTo(c + r * 1.05, c - r * 0.45, c + r * 0.8, c + r * 0.75, c, c + r * 1.02);
      p.bezierCurveTo(c - r * 0.8, c + r * 0.75, c - r * 1.05, c - r * 0.45, c, c - r * 1.02);
      p.closePath();
      break;
    }
    case 3: {
      // Goutte d'eau.
      p.moveTo(c, c - r * 1.05);
      p.bezierCurveTo(c + r * 0.35, c - r * 0.5, c + r * 0.92, c + r * 0.05, c + r * 0.9, c + r * 0.38);
      p.arc(c, c + r * 0.38, r * 0.9, 0, Math.PI, false);
      p.bezierCurveTo(c - r * 0.92, c + r * 0.05, c - r * 0.35, c - r * 0.5, c, c - r * 1.05);
      p.closePath();
      break;
    }
    case 4: {
      // Cristal de nacre : losange aux angles adoucis.
      const k = r * 1.0;
      p.moveTo(c, c - k);
      p.quadraticCurveTo(c + k * 0.18, c - k * 0.18, c + k * 0.86, c);
      p.quadraticCurveTo(c + k * 0.18, c + k * 0.18, c, c + k);
      p.quadraticCurveTo(c - k * 0.18, c + k * 0.18, c - k * 0.86, c);
      p.quadraticCurveTo(c - k * 0.18, c - k * 0.18, c, c - k);
      p.closePath();
      break;
    }
    default: {
      p.arc(c, c, r * 0.86, 0, Math.PI * 2);
    }
  }
  return p;
}

function details(ctx: Ctx, color: number, s: number, tone: TileTone): void {
  const c = s / 2;
  const r = s * 0.4;
  ctx.save();
  ctx.lineCap = 'round';
  switch (color) {
    case 0:
      ctx.strokeStyle = tone.dark + 'aa';
      ctx.lineWidth = s * 0.028;
      for (let i = -3; i <= 3; i++) {
        ctx.beginPath();
        ctx.moveTo(c + i * r * 0.07, c + r * 0.75);
        ctx.quadraticCurveTo(c + i * r * 0.28, c, c + i * r * 0.27, c - r * 0.78);
        ctx.stroke();
      }
      break;
    case 1:
      ctx.fillStyle = tone.light + 'cc';
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
        for (let k = 1; k <= 2; k++) {
          ctx.beginPath();
          ctx.arc(c + Math.cos(a) * r * 0.3 * k, c + 0.04 * s + Math.sin(a) * r * 0.3 * k, s * 0.022, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.beginPath();
      ctx.arc(c, c + 0.04 * s, s * 0.03, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 2:
      ctx.strokeStyle = tone.dark + 'bb';
      ctx.lineWidth = s * 0.03;
      ctx.beginPath();
      ctx.moveTo(c, c - r * 0.8);
      ctx.lineTo(c, c + r * 0.85);
      ctx.stroke();
      ctx.lineWidth = s * 0.02;
      for (let i = -1; i <= 1; i++) {
        for (const dir of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(c, c + i * r * 0.38);
          ctx.quadraticCurveTo(c + dir * r * 0.3, c + i * r * 0.38 - r * 0.1, c + dir * r * 0.5, c + i * r * 0.38 - r * 0.32);
          ctx.stroke();
        }
      }
      break;
    case 3:
      ctx.fillStyle = tone.light + '55';
      ctx.beginPath();
      ctx.ellipse(c + r * 0.15, c + r * 0.5, r * 0.45, r * 0.22, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 4:
      ctx.strokeStyle = tone.light + 'aa';
      ctx.lineWidth = s * 0.02;
      ctx.beginPath();
      ctx.moveTo(c, c - r * 0.95);
      ctx.lineTo(c, c + r * 0.95);
      ctx.moveTo(c - r * 0.8, c);
      ctx.lineTo(c + r * 0.8, c);
      ctx.stroke();
      break;
    default: {
      const g = ctx.createRadialGradient(c + r * 0.3, c + r * 0.35, 0, c + r * 0.3, c + r * 0.35, r * 0.6);
      g.addColorStop(0, '#f7d9e8aa');
      g.addColorStop(1, '#f7d9e800');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(c, c, r * 0.85, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawBase(ctx: Ctx, color: number, s: number, scale = 1): void {
  const tone = TILE_TONES[color] as TileTone;
  const c = s / 2;
  const r = s * 0.4;
  ctx.save();
  ctx.translate(c, c);
  ctx.scale(scale, scale);
  ctx.translate(-c, -c);
  const path = shapePath(color, s);
  // Ombre douce sous la pièce.
  ctx.save();
  ctx.translate(0, s * 0.045);
  ctx.fillStyle = 'rgba(3, 10, 20, 0.45)';
  ctx.fill(path);
  ctx.restore();
  // Corps : dégradé radial éclairé en haut à gauche.
  const g = ctx.createRadialGradient(c - r * 0.45, c - r * 0.55, r * 0.1, c, c, r * 1.25);
  g.addColorStop(0, tone.light);
  g.addColorStop(0.42, tone.base);
  g.addColorStop(1, tone.dark);
  ctx.fillStyle = g;
  ctx.fill(path);
  details(ctx, color, s, tone);
  // Contour.
  ctx.lineWidth = Math.max(1.5, s * 0.035);
  ctx.strokeStyle = tone.dark;
  ctx.lineJoin = 'round';
  ctx.stroke(path);
  // Reflet brillant.
  ctx.save();
  ctx.clip(path);
  const hl = ctx.createLinearGradient(0, c - r, 0, c);
  hl.addColorStop(0, 'rgba(255,255,255,0.75)');
  hl.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = hl;
  ctx.beginPath();
  ctx.ellipse(c - r * 0.18, c - r * 0.5, r * 0.55, r * 0.3, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.beginPath();
  ctx.arc(c - r * 0.42, c - r * 0.5, s * 0.035, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawRocket(ctx: Ctx, s: number, horizontal: boolean): void {
  const c = s / 2;
  ctx.save();
  ctx.translate(c, c);
  if (!horizontal) ctx.rotate(Math.PI / 2);
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  for (const dy of [-0.13, 0.13]) ctx.fillRect(-s / 2, dy * s - s * 0.035, s, s * 0.07);
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#fff8e6';
  ctx.strokeStyle = 'rgba(40,20,10,0.55)';
  ctx.lineWidth = s * 0.02;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(dir * s * 0.47, 0);
    ctx.lineTo(dir * s * 0.33, -s * 0.09);
    ctx.lineTo(dir * s * 0.33, s * 0.09);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawBomb(ctx: Ctx, s: number, tone: TileTone): void {
  const c = s / 2;
  ctx.save();
  const g = ctx.createRadialGradient(c, c, s * 0.2, c, c, s * 0.5);
  g.addColorStop(0, tone.glow + '00');
  g.addColorStop(0.7, tone.glow + '66');
  g.addColorStop(1, tone.glow + '00');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  ctx.strokeStyle = '#ffe9b0';
  ctx.lineWidth = s * 0.045;
  ctx.setLineDash([s * 0.08, s * 0.06]);
  ctx.beginPath();
  ctx.arc(c, c, s * 0.44, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawPhare(ctx: Ctx, s: number): void {
  const c = s / 2;
  const r = s * 0.4;
  ctx.save();
  const halo = ctx.createRadialGradient(c, c, r * 0.2, c, c, s * 0.52);
  halo.addColorStop(0, 'rgba(255,240,190,0.9)');
  halo.addColorStop(1, 'rgba(255,200,90,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, s, s);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.strokeStyle = `hsla(${i * 30}, 90%, 70%, 0.55)`;
    ctx.lineWidth = s * 0.03;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(a) * r * 0.75, c + Math.sin(a) * r * 0.75);
    ctx.lineTo(c + Math.cos(a) * r * 1.2, c + Math.sin(a) * r * 1.2);
    ctx.stroke();
  }
  const body = ctx.createRadialGradient(c - r * 0.3, c - r * 0.35, r * 0.05, c, c, r * 0.85);
  body.addColorStop(0, '#fffdf2');
  body.addColorStop(0.5, '#ffd25e');
  body.addColorStop(1, '#c9781a');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(c, c, r * 0.78, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,60,10,0.6)';
  ctx.lineWidth = s * 0.018;
  for (const k of [0.62, 0.45, 0.28]) {
    ctx.beginPath();
    ctx.arc(c, c, r * k, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.lineWidth = s * 0.035;
  ctx.strokeStyle = '#8a4a0e';
  ctx.beginPath();
  ctx.arc(c, c, r * 0.78, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(c - r * 0.3, c - r * 0.32, s * 0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function tileKey(color: number, special: Special): string {
  return special === 'phare' ? 'phare' : `${color}:${special}`;
}

function makeCanvas(px: number): [HTMLCanvasElement, Ctx] {
  const cv = document.createElement('canvas');
  cv.width = px;
  cv.height = px;
  return [cv, cv.getContext('2d') as Ctx];
}

/** Dessine une pièce sur un canvas de `px` pixels de côté. */
export function renderTile(color: number, special: Special, px: number): HTMLCanvasElement {
  const [cv, ctx] = makeCanvas(px);
  if (special === 'phare') {
    drawPhare(ctx, px);
    return cv;
  }
  const tone = TILE_TONES[color] as TileTone;
  if (special === 'bomb') drawBomb(ctx, px, tone);
  const layer = special === 'rocketH' || special === 'rocketV' ? makeCanvas(px) : null;
  if (layer) {
    drawBase(layer[1], color, px);
    drawRocket(layer[1], px, special === 'rocketH');
    ctx.drawImage(layer[0], 0, 0);
  } else {
    drawBase(ctx, color, px, special === 'bomb' ? 0.8 : 1);
  }
  return cv;
}

/** Cache de toutes les pièces à une taille donnée. */
export class TileAtlas {
  private cache = new Map<string, HTMLCanvasElement>();
  constructor(readonly px: number) {}

  get(color: number, special: Special): HTMLCanvasElement {
    const key = tileKey(color, special);
    let cv = this.cache.get(key);
    if (!cv) {
      cv = renderTile(color, special, this.px);
      this.cache.set(key, cv);
    }
    return cv;
  }
}
