import { describe, expect, it } from 'vitest';
import { buildBoard, validateLayout } from '../../src/core/level';
import { Rng } from '../../src/core/rng';
import { getLevel, isCalibrationFresh, LEVEL_COUNT, LEVEL_DEFS } from '../../src/data/levels';
import { CHAPTERS, CHARACTERS, chapterOfLevel, ENDING, TASKS } from '../../src/data/story';

describe('données du jeu', () => {
  it('36 niveaux numérotés à la suite, tous valides', () => {
    expect(LEVEL_COUNT).toBe(36);
    LEVEL_DEFS.forEach((l, i) => {
      expect(l.id).toBe(i + 1);
      expect(validateLayout(l)).toEqual([]);
      expect(chapterOfLevel(l.id).id).toBe(l.chapter);
    });
  });
  it('validateLayout détecte les erreurs', () => {
    const errs = validateLayout({ id: 0, chapter: 1, layout: ['..x..', '...', '.....', '.....', '.....'], colors: 9, moves: 1, goals: [{ kind: 'sand' }, { kind: 'collect', color: 8, count: 1 }, { kind: 'crate' }, { kind: 'net' }] });
    expect(errs.length).toBeGreaterThanOrEqual(6);
    expect(validateLayout({ id: 0, chapter: 1, layout: ['...'], colors: 4, moves: 1, goals: [] }).length).toBeGreaterThan(0);
  });
  it('chaque niveau se génère pour de nombreuses graines', () => {
    for (const def of LEVEL_DEFS) for (let s = 0; s < 5; s++) expect(() => buildBoard(def, new Rng(s * 977 + def.id))).not.toThrow();
  });
  it('le calibrage du bot est à jour (relancer npm run calibrate sinon)', () => {
    expect(isCalibrationFresh()).toBe(true);
    for (let id = 1; id <= LEVEL_COUNT; id++) {
      const l = getLevel(id);
      expect(l.moves).toBeGreaterThanOrEqual(15);
      expect(l.stars[1]).toBeGreaterThan(l.stars[0]);
    }
    expect(() => getLevel(99)).toThrow();
  });
  it('histoire cohérente : chapitres contigus, personnages connus, ids uniques', () => {
    expect(CHAPTERS[0]?.firstLevel).toBe(1);
    CHAPTERS.forEach((c, i) => {
      if (i > 0) expect(c.firstLevel).toBe((CHAPTERS[i - 1]?.lastLevel ?? 0) + 1);
    });
    expect(CHAPTERS[CHAPTERS.length - 1]?.lastLevel).toBe(LEVEL_COUNT);
    expect(new Set(TASKS.map((t) => t.id)).size).toBe(TASKS.length);
    const lines = [...TASKS.flatMap((t) => t.lines), ...CHAPTERS.flatMap((c) => c.intro), ...ENDING];
    for (const l of lines) expect(CHARACTERS[l.who]).toBeDefined();
    expect(() => chapterOfLevel(99)).toThrow();
  });
});
