import { LEVEL_COUNT } from '../data/levels';
import { CHAPTERS, type Chapter, type Task, TASKS, tasksOf } from '../data/story';
import type { SaveData } from '../save/schema';

/** Règles de progression : étoiles, déblocage des niveaux et des rénovations. */

export function starsEarned(s: SaveData): number {
  return Object.values(s.levels).reduce((n, l) => n + l.stars, 0);
}

export function starsAvailable(s: SaveData): number {
  return starsEarned(s) - s.starsSpent;
}

export function isLevelDone(s: SaveData, id: number): boolean {
  return (s.levels[String(id)]?.stars ?? 0) > 0;
}

export function chapterComplete(s: SaveData, chapter: number): boolean {
  return tasksOf(chapter).every((t) => s.tasks.includes(t.id));
}

export function isLevelUnlocked(s: SaveData, id: number): boolean {
  if (id < 1 || id > LEVEL_COUNT) return false;
  if (id === 1) return true;
  if (!isLevelDone(s, id - 1)) return false;
  const ch = CHAPTERS.find((c) => c.firstLevel === id);
  return !ch || chapterComplete(s, ch.id - 1);
}

/** Prochain niveau à jouer (le premier débloqué non terminé), ou null. */
export function nextLevel(s: SaveData): number | null {
  for (let id = 1; id <= LEVEL_COUNT; id++) {
    if (!isLevelDone(s, id)) return isLevelUnlocked(s, id) ? id : null;
  }
  return null;
}

/** Chapitre en cours : le premier dont les rénovations ne sont pas terminées. */
export function currentChapter(s: SaveData): Chapter {
  return CHAPTERS.find((c) => !chapterComplete(s, c.id)) ?? (CHAPTERS[CHAPTERS.length - 1] as Chapter);
}

export function isChapterReached(s: SaveData, chapter: number): boolean {
  const ch = CHAPTERS.find((c) => c.id === chapter);
  return !!ch && isLevelUnlocked(s, ch.firstLevel);
}

export type TaskState = 'done' | 'ready' | 'needStars' | 'needLevel' | 'locked';

/** Les rénovations d'un chapitre se font dans l'ordre. */
export function taskState(s: SaveData, task: Task): TaskState {
  if (s.tasks.includes(task.id)) return 'done';
  if (!isChapterReached(s, task.chapter)) return 'locked';
  const list = tasksOf(task.chapter);
  const prev = list[list.indexOf(task) - 1];
  if (prev && !s.tasks.includes(prev.id)) return 'locked';
  if (task.requiresLevel && !isLevelDone(s, task.requiresLevel)) return 'needLevel';
  if (starsAvailable(s) < task.cost) return 'needStars';
  return 'ready';
}

/** Effectue une rénovation ; renvoie une nouvelle sauvegarde, ou null si impossible. */
export function completeTask(s: SaveData, taskId: string): SaveData | null {
  const task = TASKS.find((t) => t.id === taskId);
  if (!task || taskState(s, task) !== 'ready') return null;
  return { ...s, tasks: [...s.tasks, task.id], starsSpent: s.starsSpent + task.cost };
}

/** Enregistre un résultat de niveau (garde le meilleur). */
export function recordLevel(s: SaveData, id: number, stars: number, score: number): SaveData {
  const prev = s.levels[String(id)];
  const best = { stars: Math.max(prev?.stars ?? 0, stars), score: Math.max(prev?.score ?? 0, score) };
  return { ...s, levels: { ...s.levels, [String(id)]: best } };
}

export function gameFinished(s: SaveData): boolean {
  return TASKS.every((t) => s.tasks.includes(t.id));
}

export function nextTask(s: SaveData): Task | null {
  return TASKS.find((t) => !s.tasks.includes(t.id)) ?? null;
}
