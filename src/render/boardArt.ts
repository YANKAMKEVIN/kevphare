/** Sprites du plateau (cases, sable, caisses, filets), mis en cache par taille. */
import type { Board } from '../core/board';

type Ctx = CanvasRenderingContext2D;

function canvas(px: number): [HTMLCanvasElement, Ctx] {
  const cv = document.createElement('canvas');
  cv.width = px;
  cv.height = px;
  return [cv, cv.getContext('2d') as Ctx];
}

function roundRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function grains(ctx: Ctx, px: number, color: string, n: number, seed: number): void {
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  ctx.fillStyle = color;
  for (let i = 0; i < n; i++) {
    ctx.beginPath();
    ctx.arc(px * (0.1 + rnd() * 0.8), px * (0.1 + rnd() * 0.8), px * (0.01 + rnd() * 0.018), 0, Math.PI * 2);
    ctx.fill();
  }
}

export function cellSprite(px: number, alt: boolean): HTMLCanvasElement {
  const [cv, ctx] = canvas(px);
  const m = px * 0.03;
  roundRect(ctx, m, m, px - 2 * m, px - 2 * m, px * 0.16);
  ctx.fillStyle = alt ? 'rgba(120, 190, 210, 0.13)' : 'rgba(120, 190, 210, 0.07)';
  ctx.fill();
  return cv;
}

export function sandSprite(px: number, layers: number): HTMLCanvasElement {
  const [cv, ctx] = canvas(px);
  const m = px * 0.035;
  roundRect(ctx, m, m, px - 2 * m, px - 2 * m, px * 0.16);
  const g = ctx.createLinearGradient(0, 0, 0, px);
  if (layers >= 2) {
    g.addColorStop(0, '#e2b56a');
    g.addColorStop(1, '#b77e3b');
  } else {
    g.addColorStop(0, '#f6dfa6');
    g.addColorStop(1, '#ddb874');
  }
  ctx.fillStyle = g;
  ctx.fill();
  ctx.save();
  ctx.clip();
  grains(ctx, px, layers >= 2 ? 'rgba(110,60,20,0.35)' : 'rgba(150,100,40,0.28)', layers >= 2 ? 26 : 16, 7 + layers);
  ctx.strokeStyle = layers >= 2 ? 'rgba(255,230,170,0.35)' : 'rgba(255,255,255,0.35)';
  ctx.lineWidth = px * 0.025;
  for (let i = 0; i < (layers >= 2 ? 3 : 2); i++) {
    const y = px * (0.3 + i * 0.22);
    ctx.beginPath();
    ctx.moveTo(px * 0.12, y);
    ctx.quadraticCurveTo(px * 0.5, y - px * 0.08, px * 0.88, y);
    ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = layers >= 2 ? 'rgba(90,50,15,0.6)' : 'rgba(140,95,40,0.45)';
  ctx.lineWidth = px * 0.03;
  roundRect(ctx, m, m, px - 2 * m, px - 2 * m, px * 0.16);
  ctx.stroke();
  return cv;
}

export function crateSprite(px: number, hp: number): HTMLCanvasElement {
  const [cv, ctx] = canvas(px);
  const m = px * 0.06;
  const w = px - 2 * m;
  ctx.fillStyle = 'rgba(3,10,20,0.45)';
  roundRect(ctx, m, m + px * 0.04, w, w, px * 0.08);
  ctx.fill();
  const g = ctx.createLinearGradient(0, m, 0, m + w);
  g.addColorStop(0, '#c98a4b');
  g.addColorStop(1, '#8a5326');
  ctx.fillStyle = g;
  roundRect(ctx, m, m, w, w, px * 0.08);
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = 'rgba(70,35,10,0.55)';
  ctx.lineWidth = px * 0.025;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(m, m + (w * i) / 4);
    ctx.lineTo(m + w, m + (w * i) / 4);
    ctx.stroke();
  }
  ctx.strokeStyle = '#6b3b17';
  ctx.lineWidth = px * 0.09;
  ctx.beginPath();
  ctx.moveTo(m + w * 0.12, m + w * 0.12);
  ctx.lineTo(m + w * 0.88, m + w * 0.88);
  ctx.stroke();
  ctx.strokeStyle = '#d9a066';
  ctx.lineWidth = px * 0.035;
  ctx.beginPath();
  ctx.moveTo(m + w * 0.12, m + w * 0.12 - px * 0.02);
  ctx.lineTo(m + w * 0.88, m + w * 0.88 - px * 0.02);
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = '#5a2f10';
  ctx.lineWidth = px * 0.05;
  roundRect(ctx, m, m, w, w, px * 0.08);
  ctx.stroke();
  if (hp >= 2) {
    ctx.fillStyle = '#7e8a96';
    ctx.strokeStyle = '#3a434d';
    ctx.lineWidth = px * 0.02;
    for (const x of [m + w * 0.18, m + w * 0.82]) {
      ctx.fillRect(x - px * 0.05, m, px * 0.1, w);
      ctx.strokeRect(x - px * 0.05, m, px * 0.1, w);
      ctx.fillStyle = '#c7d0d8';
      for (const y of [m + w * 0.15, m + w * 0.5, m + w * 0.85]) {
        ctx.beginPath();
        ctx.arc(x, y, px * 0.025, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#7e8a96';
    }
  }
  return cv;
}

export function netSprite(px: number): HTMLCanvasElement {
  const [cv, ctx] = canvas(px);
  ctx.strokeStyle = 'rgba(40, 25, 10, 0.55)';
  ctx.lineWidth = px * 0.07;
  const lines = () => {
    for (let i = -1; i <= 3; i++) {
      const o = (i * px) / 2.6;
      ctx.beginPath();
      ctx.moveTo(o, 0);
      ctx.lineTo(o + px, px);
      ctx.moveTo(o + px, 0);
      ctx.lineTo(o, px);
      ctx.stroke();
    }
  };
  ctx.save();
  roundRect(ctx, px * 0.05, px * 0.05, px * 0.9, px * 0.9, px * 0.18);
  ctx.clip();
  lines();
  ctx.strokeStyle = '#e9d3a8';
  ctx.lineWidth = px * 0.035;
  lines();
  ctx.restore();
  ctx.strokeStyle = '#e9d3a8';
  ctx.lineWidth = px * 0.05;
  roundRect(ctx, px * 0.05, px * 0.05, px * 0.9, px * 0.9, px * 0.18);
  ctx.stroke();
  return cv;
}

export function glowSprite(px: number, color: string): HTMLCanvasElement {
  const [cv, ctx] = canvas(px);
  const g = ctx.createRadialGradient(px / 2, px / 2, 0, px / 2, px / 2, px / 2);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.25, color);
  g.addColorStop(1, color + '00');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, px, px);
  return cv;
}

export class BoardAtlas {
  readonly cell: [HTMLCanvasElement, HTMLCanvasElement];
  readonly sand: [HTMLCanvasElement, HTMLCanvasElement];
  readonly crate: [HTMLCanvasElement, HTMLCanvasElement];
  readonly net: HTMLCanvasElement;
  constructor(readonly px: number) {
    this.cell = [cellSprite(px, false), cellSprite(px, true)];
    this.sand = [sandSprite(px, 1), sandSprite(px, 2)];
    this.crate = [crateSprite(px, 1), crateSprite(px, 2)];
    this.net = netSprite(px);
  }
}

/** Fond du plateau (cadre lumineux + cases en damier), dessiné une fois par redimensionnement. */
export function renderBoardBackground(b: Board, art: BoardAtlas, width: number, height: number, dpr: number, c: number, offset: number): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  cv.width = width;
  cv.height = height;
  const ctx = cv.getContext('2d') as CanvasRenderingContext2D;
  ctx.scale(dpr, dpr);
  const shape = (pad: number, color: string) => {
    ctx.fillStyle = color;
    for (const cell of b.cells) {
      if (cell.void) continue;
      ctx.beginPath();
      ctx.roundRect(offset + cell.x * c - pad, offset + cell.y * c - pad, c + pad * 2, c + pad * 2, c * 0.22 + pad);
      ctx.fill();
    }
  };
  shape(c * 0.16, 'rgba(255, 214, 140, 0.22)');
  shape(c * 0.12, '#0a1724');
  shape(c * 0.04, '#11314a');
  for (const cell of b.cells) {
    if (cell.void) continue;
    ctx.drawImage(art.cell[(cell.x + cell.y) % 2] as HTMLCanvasElement, offset + cell.x * c, offset + cell.y * c, c, c);
  }
  return cv;
}

/** Pièce prise (doigt, souris ou clavier) : halo doré sous la pièce. */
export function drawSelection(ctx: Ctx, x: number, y: number, c: number): void {
  ctx.fillStyle = 'rgba(255, 220, 140, 0.28)';
  roundRect(ctx, x, y, c, c, c * 0.2);
  ctx.fill();
}

/** Curseur clavier : double contour (sombre puis lanterne) lisible sur toutes les pièces. */
export function drawCursor(ctx: Ctx, x: number, y: number, c: number): void {
  const w = Math.max(2, c * 0.06);
  ctx.lineWidth = w * 2;
  ctx.strokeStyle = 'rgba(7, 21, 36, 0.85)';
  roundRect(ctx, x + w, y + w, c - w * 2, c - w * 2, c * 0.18);
  ctx.stroke();
  ctx.lineWidth = w;
  ctx.strokeStyle = '#ffc35c';
  ctx.stroke();
}
