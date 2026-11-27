import { describe, expect, it } from 'vitest';
import { LEVEL_COUNT } from '../../src/data/levels';
import { CHAPTERS, TASKS, tasksOf } from '../../src/data/story';
import {
  completeTask, currentChapter, gameFinished, isLevelUnlocked, nextLevel, nextTask, recordLevel, starsAvailable, taskState,
} from '../../src/meta/progress';
import { freshSave, type SaveData } from '../../src/save/schema';

const fresh = () => freshSave(0, 1);

describe('progression', () => {
  it('seul le niveau 1 est ouvert au départ', () => {
    const s = fresh();
    expect(isLevelUnlocked(s, 1)).toBe(true);
    expect(isLevelUnlocked(s, 2)).toBe(false);
    expect(isLevelUnlocked(s, 0)).toBe(false);
    expect(nextLevel(s)).toBe(1);
  });
  it('garde le meilleur résultat', () => {
    let s = recordLevel(fresh(), 1, 3, 1000);
    s = recordLevel(s, 1, 1, 5000);
    expect(s.levels['1']).toEqual({ stars: 3, score: 5000 });
    expect(starsAvailable(s)).toBe(3);
  });
  it('les rénovations se font dans l’ordre et coûtent des étoiles', () => {
    let s = recordLevel(fresh(), 1, 1, 100);
    const [t1, t2] = tasksOf(1);
    expect(taskState(s, t2!)).toBe('locked');
    expect(taskState(s, t1!)).toBe('ready');
    s = completeTask(s, t1!.id)!;
    expect(starsAvailable(s)).toBe(0);
    expect(taskState(s, t2!)).toBe('needStars');
    expect(completeTask(s, t2!.id)).toBeNull();
    expect(completeTask(s, 'inconnue')).toBeNull();
    expect(taskState(s, t1!)).toBe('done');
  });
  it('la dernière rénovation d’un chapitre exige son dernier niveau', () => {
    let s: SaveData = fresh();
    for (let id = 1; id <= 8; id++) s = recordLevel(s, id, 3, 1);
    for (const t of tasksOf(1).slice(0, 4)) s = completeTask(s, t.id)!;
    expect(taskState(s, tasksOf(1)[4]!)).toBe('needLevel');
  });
  it('le chapitre suivant s’ouvre seulement quand le quartier est restauré', () => {
    let s: SaveData = fresh();
    for (let id = 1; id <= 9; id++) s = recordLevel(s, id, 1, 1);
    expect(isLevelUnlocked(s, 10)).toBe(false);
    expect(nextLevel(s)).toBeNull();
    expect(taskState(s, tasksOf(2)[0]!)).toBe('locked');
    for (const t of tasksOf(1)) s = completeTask(s, t.id)!;
    expect(isLevelUnlocked(s, 10)).toBe(true);
    expect(currentChapter(s).id).toBe(2);
  });
  it('un joueur à 1 étoile par niveau peut toujours finir le jeu (aucun blocage)', () => {
    for (const ch of CHAPTERS) {
      const cost = tasksOf(ch.id).reduce((n, t) => n + t.cost, 0);
      expect(cost).toBeLessThanOrEqual(ch.lastLevel - ch.firstLevel + 1);
    }
    let s: SaveData = fresh();
    for (let guard = 0; guard < 200 && !gameFinished(s); guard++) {
      const lvl = nextLevel(s);
      if (lvl) {
        s = recordLevel(s, lvl, 1, 1);
        continue;
      }
      const t = nextTask(s);
      expect(t).not.toBeNull();
      const next = completeTask(s, t!.id);
      expect(next, `bloqué sur ${t!.id}`).not.toBeNull();
      s = next!;
    }
    expect(gameFinished(s)).toBe(true);
    expect(Object.keys(s.levels)).toHaveLength(LEVEL_COUNT);
    expect(s.tasks).toHaveLength(TASKS.length);
  });
});
