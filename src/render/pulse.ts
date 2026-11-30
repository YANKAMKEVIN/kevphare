/**
 * Redessin partiel du plateau au repos.
 *
 * Quand rien ne bouge, seuls les objets spéciaux (léger battement) et l'indice (pièces qui
 * grossissent) s'animent. Redessiner tout le canvas à chaque image pour quelques cases coûtait
 * très cher sur un téléphone lent (3 images/s sur l'émulateur Android en rendu logiciel) :
 * on ne repeint que le carré de ces cases, découpé au pixel près.
 */

/** Ce qu'il faut redessiner à cette image. */
export type Redraw = 'none' | 'full' | 'pulse';

/** Marge autour d'une case qui bat : l'indice grossit la pièce de 12 %, un objet spécial de 3 %. */
export const PULSE_MARGIN = 0.1;

/** Liste de carrés (en pixels du canvas) réutilisée d'une image à l'autre : aucune allocation. */
export class PulseClip {
  private readonly r: number[] = [];
  count = 0;

  reset(): void {
    this.count = 0;
  }

  /** Ajoute la case dont le coin haut-gauche est (x, y) en pixels CSS, de côté `cell`. */
  add(x: number, y: number, cell: number, dpr: number): void {
    const m = cell * PULSE_MARGIN;
    const x0 = Math.floor((x - m) * dpr);
    const y0 = Math.floor((y - m) * dpr);
    const x1 = Math.ceil((x + cell + m) * dpr);
    const y1 = Math.ceil((y + cell + m) * dpr);
    const k = this.count * 4;
    this.r[k] = x0;
    this.r[k + 1] = y0;
    this.r[k + 2] = x1 - x0;
    this.r[k + 3] = y1 - y0;
    this.count++;
  }

  /** Carré n° i : [x, y, largeur, hauteur] en pixels du canvas (tests). */
  rect(i: number): [number, number, number, number] {
    const k = i * 4;
    return [this.r[k] ?? 0, this.r[k + 1] ?? 0, this.r[k + 2] ?? 0, this.r[k + 3] ?? 0];
  }

  /** Surface couverte (pixels du canvas, chevauchements comptés deux fois). */
  area(): number {
    let a = 0;
    for (let i = 0; i < this.count; i++) a += (this.r[i * 4 + 2] ?? 0) * (this.r[i * 4 + 3] ?? 0);
    return a;
  }

  /** Restreint le dessin aux carrés (transformation remise à l'identité : pixels du canvas). */
  clip(ctx: CanvasRenderingContext2D): void {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.beginPath();
    for (let i = 0; i < this.count; i++) {
      const k = i * 4;
      ctx.rect(this.r[k] ?? 0, this.r[k + 1] ?? 0, this.r[k + 2] ?? 0, this.r[k + 3] ?? 0);
    }
    ctx.clip();
  }
}
