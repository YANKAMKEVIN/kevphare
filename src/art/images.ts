import type { CharacterId } from '../data/story';

/**
 * Illustrations peintes (générées puis optimisées dans public/art/).
 * Chaque image a un repli procédural (SVG) si elle ne se charge pas.
 */

const PLACES: Record<number, string> = { 1: 'quai', 2: 'maison', 3: 'village', 4: 'phare' };

export function artUrl(name: string): string {
  return `${import.meta.env.BASE_URL}art/${name}.jpg`;
}

export function sceneImages(chapter: number): { ruin: string; restored: string } {
  const place = PLACES[chapter] ?? 'quai';
  return { ruin: artUrl(`${place}_ruine`), restored: artUrl(`${place}_neuf`) };
}

export function portraitUrl(id: CharacterId): string {
  return artUrl(`portrait_${id}`);
}

/** Image qui disparaît proprement (laissant voir le repli SVG) si elle ne charge pas. */
export function paintedImg(src: string, cls: string, alt = ''): HTMLImageElement {
  const img = document.createElement('img');
  img.className = cls;
  img.alt = alt;
  img.decoding = 'async';
  img.draggable = false;
  img.addEventListener('error', () => img.remove(), { once: true });
  img.src = src;
  return img;
}

/**
 * Calques peints d'un quartier : le décor abîmé reprend des couleurs à chaque
 * rénovation, puis l'illustration restaurée le remplace quand le quartier est fini.
 */
export function sceneLayers(chapter: number, progress: number): HTMLElement[] {
  const { ruin, restored } = sceneImages(chapter);
  const p = Math.max(0, Math.min(1, progress));
  const a = paintedImg(ruin, 'paint paint-ruin');
  a.style.filter = `saturate(${(0.5 + 0.5 * p).toFixed(2)}) brightness(${(0.78 + 0.22 * p).toFixed(2)})`;
  const b = paintedImg(restored, 'paint paint-neuf');
  b.style.opacity = p >= 1 ? '1' : '0';
  return [a, b];
}

/**
 * Appli Android : le même décor de niveau aplati une fois pour toutes dans un canvas (flou et
 * couleurs déjà appliqués). Les filtres CSS d'un calque plein écran sont recalculés à chaque
 * image par le compositeur, ce que les téléphones modestes (et le rendu logiciel) paient cher.
 */
export function flatBackdrop(chapter: number, progress: number, onReady: () => void = () => {}): HTMLCanvasElement {
  const { ruin, restored } = sceneImages(chapter);
  const p = Math.max(0, Math.min(1, progress));
  const done = p >= 1;
  const canvas = document.createElement('canvas');
  canvas.className = 'paint paint-flat';
  const img = new Image();
  img.decoding = 'async';
  img.addEventListener('load', () => {
    const w = Math.max(1, Math.round(canvas.clientWidth || innerWidth));
    const hgt = Math.max(1, Math.round(canvas.clientHeight || innerHeight));
    canvas.width = w;
    canvas.height = hgt;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    // Recadrage « cover », agrandi de 6 % comme le décor du navigateur.
    const s = Math.max(w / img.naturalWidth, hgt / img.naturalHeight) * (done ? 1.06 : 1);
    const dw = img.naturalWidth * s;
    const dh = img.naturalHeight * s;
    ctx.filter = done ? 'blur(3px) saturate(.9)' : `saturate(${(0.5 + 0.5 * p).toFixed(2)}) brightness(${(0.78 + 0.22 * p).toFixed(2)})`;
    ctx.drawImage(img, (w - dw) / 2, (hgt - dh) / 2, dw, dh);
    onReady();
  }, { once: true });
  img.addEventListener('error', () => canvas.remove(), { once: true });
  img.src = done ? restored : ruin;
  return canvas;
}
