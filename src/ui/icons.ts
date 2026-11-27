import type { GoalDef } from '../core/level';
import { BoardAtlas } from '../render/boardArt';
import { renderTile } from '../render/tileArt';

/** Icônes d'objectifs (images générées une fois, réutilisées par l'interface). */

const cache = new Map<string, string>();

export function goalIcon(goal: GoalDef, px = 64): string {
  const key = goal.kind === 'collect' ? `c${goal.color}` : goal.kind;
  const hit = cache.get(key);
  if (hit) return hit;
  let cv: HTMLCanvasElement;
  if (goal.kind === 'collect') cv = renderTile(goal.color, 'none', px);
  else {
    const atlas = new BoardAtlas(px);
    cv = goal.kind === 'sand' ? atlas.sand[0] : goal.kind === 'crate' ? atlas.crate[0] : atlas.net;
  }
  const url = cv.toDataURL();
  cache.set(key, url);
  return url;
}

export function goalLabel(goal: GoalDef): string {
  const names = ['coquillages', 'étoiles de mer', 'algues', 'gouttes', 'nacres', 'perles'];
  switch (goal.kind) {
    case 'collect':
      return `${goal.count} ${names[goal.color] ?? 'pièces'}`;
    case 'sand':
      return 'Tout le sable';
    case 'crate':
      return 'Toutes les caisses';
    case 'net':
      return 'Tous les filets';
  }
}
