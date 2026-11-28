import { describe, expect, it } from 'vitest';
import { playLevel } from '../../src/bot/bot';
import { hashSeed } from '../../src/core/rng';
import { getLevel, LEVEL_COUNT } from '../../src/data/levels';
import { TASKS } from '../../src/data/story';
import { completeTask, gameFinished, nextLevel, recordLevel, starsAvailable, starsEarned, taskState } from '../../src/meta/progress';
import { freshSave, type SaveData } from '../../src/save/schema';
import { decode, encode } from '../../src/save/store';

/**
 * Campagne entière jouée par le bot avec les vraies règles de progression :
 * 36 niveaux (réessayés en cas de défaite), 20 rénovations achetées avec les étoiles
 * gagnées, jusqu'au phare rallumé. La sauvegarde fait un aller-retour à chaque étape.
 */
function playCampaign(campaignSeed: number): { save: SaveData; attempts: number } {
  let save = freshSave(0, campaignSeed);
  let attempts = 0;
  for (let step = 0; step < 400 && !gameFinished(save); step++) {
    const ready = TASKS.find((t) => taskState(save, t) === 'ready');
    if (ready) {
      save = completeTask(save, ready.id) as SaveData;
    } else {
      const id = nextLevel(save);
      if (id === null) {
        // Plus de niveau à jouer ni de rénovation possible : il faut rejouer pour plus d'étoiles.
        const replay = Object.entries(save.levels).find(([, l]) => l.stars < 3)?.[0];
        if (!replay) throw new Error(`Campagne bloquée : ${starsAvailable(save)} étoile(s), rénovations restantes`);
        const r = playLevel(getLevel(Number(replay)), hashSeed(campaignSeed, 'rejeu', step));
        attempts++;
        if (r.won) save = recordLevel(save, Number(replay), r.stars, r.score);
      } else {
        const r = playLevel(getLevel(id), hashSeed(campaignSeed, id, attempts));
        attempts++;
        if (r.won) save = recordLevel(save, id, r.stars, r.score);
      }
    }
    const back = decode(encode(save));
    expect(back).toEqual(save);
  }
  return { save, attempts };
}

describe('campagne complète', () => {
  it('le bot rallume le phare : 36 niveaux et 20 rénovations', () => {
    const { save, attempts } = playCampaign(2026);
    expect(gameFinished(save)).toBe(true);
    expect(Object.keys(save.levels)).toHaveLength(LEVEL_COUNT);
    expect(save.tasks).toEqual(TASKS.map((t) => t.id));
    expect(starsAvailable(save)).toBeGreaterThanOrEqual(0);
    expect(save.starsSpent).toBe(TASKS.reduce((n, t) => n + t.cost, 0));
    // Moins d'un essai et demi par niveau en moyenne : la campagne est jouable d'une traite.
    expect(attempts).toBeLessThan(LEVEL_COUNT * 1.5);
    expect(starsEarned(save)).toBeGreaterThanOrEqual(save.starsSpent);
  });
});
