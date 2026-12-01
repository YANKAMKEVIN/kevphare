import type { GameEvent } from '../core/events';

/** Durée approximative (ms, à vitesse normale) de l'animation de chaque événement d'un coup. */
const COST: Record<GameEvent['kind'], number> = { swap: 140, clear: 230, fall: 230, shuffle: 420, convert: 130 };

/** Durée approximative de l'animation d'une suite d'événements, à vitesse normale. */
export function estimateMs(events: readonly GameEvent[]): number {
  return events.reduce((ms, e) => ms + COST[e.kind], 0);
}

/**
 * Vitesse à donner à la suite d'une animation pour qu'elle finisse dans le temps qui reste :
 * jamais plus lente que la vitesse de base, instantanée une fois le temps écoulé. Recalculée avant
 * chaque événement, elle rattrape d'elle-même une estimation trop optimiste.
 */
export function paceSpeed(base: number, leftMs: number, restMs: number): number {
  if (leftMs <= 0) return 0;
  const need = restMs * base;
  return need <= leftMs ? base : (base * leftMs) / need;
}
