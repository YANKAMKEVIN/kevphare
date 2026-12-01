import { describe, expect, it } from 'vitest';
import { TASKS } from '../../src/data/story';
import { VICTORY_TITLES, nextReward, performanceLine, victoryTitle } from '../../src/meta/praise';
import { recordLevel } from '../../src/meta/progress';
import { freshSave } from '../../src/save/schema';

describe('mots de la victoire', () => {
  it('propose au moins six titres différents', () => {
    expect(new Set(VICTORY_TITLES).size).toBeGreaterThanOrEqual(6);
  });

  it('change de titre d’un niveau à l’autre, et selon les étoiles', () => {
    const seen = new Set<string>();
    for (let level = 1; level <= 6; level++) for (let stars = 1; stars <= 3; stars++) seen.add(victoryTitle(stars, level, 1));
    expect(seen.size).toBe(VICTORY_TITLES.length);
    expect(victoryTitle(3, 1, 1)).not.toBe(victoryTitle(1, 1, 1));
    expect(victoryTitle(2, 4, 1)).not.toBe(victoryTitle(2, 5, 1));
    // Un nouvel essai du même niveau ne redit pas le même mot.
    expect(victoryTitle(2, 4, 1)).not.toBe(victoryTitle(2, 4, 2));
  });

  it('nomme la performance', () => {
    expect(performanceLine({ stars: 3, movesSpared: 4, attempt: 1, newBest: false })).toBe('Trois étoiles du premier coup !');
    expect(performanceLine({ stars: 2, movesSpared: 4, attempt: 3, newBest: true })).toBe('Tu bats ton propre record.');
    expect(performanceLine({ stars: 2, movesSpared: 9, attempt: 1, newBest: false })).toContain('9 coups d’avance');
    expect(performanceLine({ stars: 1, movesSpared: 3, attempt: 1, newBest: false })).toBe('Il te restait 3 coups.');
    expect(performanceLine({ stars: 1, movesSpared: 1, attempt: 1, newBest: false })).toBe('Il te restait un coup.');
    expect(performanceLine({ stars: 1, movesSpared: 0, attempt: 2, newBest: false })).toBe('Réussi au tout dernier coup !');
  });
});

describe('prochaine récompense', () => {
  it('annonce la première rénovation et ce qu’il manque', () => {
    const fresh = freshSave(0, 1);
    const r = nextReward(fresh);
    expect(r?.task.id).toBe('ponton');
    expect(r?.ready).toBe(false);
    expect(r?.detail).toBe('Encore 1 ★');
  });

  it('dit quand la rénovation est prête', () => {
    const r = nextReward(recordLevel(freshSave(0, 1), 1, 1, 1000));
    expect(r?.ready).toBe(true);
    expect(r?.task.name).toBe('Réparer le ponton');
  });

  it('signale un niveau à terminer d’abord', () => {
    let s = freshSave(0, 1);
    for (let id = 1; id <= 8; id++) s = recordLevel(s, id, 3, 1000);
    const done = TASKS.filter((t) => t.chapter === 1 && !t.requiresLevel).map((t) => t.id);
    s = { ...s, tasks: done, starsSpent: 7 };
    const r = nextReward(s);
    expect(r?.task.id).toBe('fanions');
    expect(r?.detail).toBe('Après le niveau 9');
  });

  it('ne promet plus rien quand toute l’île est restaurée', () => {
    expect(nextReward({ ...freshSave(0, 1), tasks: TASKS.map((t) => t.id) })).toBeNull();
  });
});
