import { type Task, tasksOf } from '../data/story';
import type { SaveData } from '../save/schema';
import { currentChapter, starsAvailable, taskState } from './progress';

/** Mots de la victoire : phrase qui nomme la performance, prochaine récompense (les titres sont dans titles.ts). */

export { VICTORY_TITLES, victoryTitle } from './titles';

export interface Feat {
  stars: number;
  /** Coups qu'il restait quand les objectifs ont été atteints. */
  movesSpared: number;
  /** Nombre d'essais sur ce niveau, celui-ci compris. */
  attempt: number;
  newBest: boolean;
}

/** Une phrase qui dit ce que le joueur vient de réussir, sans flatterie creuse. */
export function performanceLine(f: Feat): string {
  if (f.stars >= 3 && f.attempt <= 1) return 'Trois étoiles du premier coup !';
  if (f.newBest) return 'Tu bats ton propre record.';
  if (f.movesSpared >= 5) return `Objectifs atteints avec ${f.movesSpared} coups d’avance.`;
  if (f.movesSpared >= 2) return `Il te restait ${f.movesSpared} coups.`;
  if (f.movesSpared === 1) return 'Il te restait un coup.';
  return 'Réussi au tout dernier coup !';
}

export interface NextReward {
  task: Task;
  /** La rénovation peut être lancée tout de suite. */
  ready: boolean;
  detail: string;
}

/** La prochaine rénovation du quartier en cours, et ce qu'il manque pour l'obtenir. */
export function nextReward(s: SaveData): NextReward | null {
  const task = tasksOf(currentChapter(s).id).find((t) => !s.tasks.includes(t.id));
  if (!task) return null;
  const st = taskState(s, task);
  if (st === 'ready') return { task, ready: true, detail: 'Tu as assez d’étoiles : c’est prêt !' };
  if (st === 'needLevel') return { task, ready: false, detail: `Après le niveau ${task.requiresLevel}` };
  const missing = Math.max(1, task.cost - starsAvailable(s));
  return { task, ready: false, detail: `Encore ${missing} ★` };
}
