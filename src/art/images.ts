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
