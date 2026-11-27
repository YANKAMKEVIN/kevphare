import type { PlayableLevel } from '../core/level';
import { hashSeed } from '../core/rng';
import calibration from './calibration.json';
import { LEVEL_DEFS } from './levelDefs';

export { LEVEL_DEFS };

/** Version de l'algorithme du bot : la changer invalide le calibrage. */
export const BOT_VERSION = 1;

export interface Calibration {
  hash: number;
  levels: Record<string, { moves: number; stars: [number, number]; botMoves: number }>;
}

export function levelsHash(): number {
  return hashSeed(JSON.stringify(LEVEL_DEFS), BOT_VERSION);
}

const CAL = calibration as unknown as Calibration;

export const LEVEL_COUNT = LEVEL_DEFS.length;

export function getLevel(id: number): PlayableLevel {
  const def = LEVEL_DEFS.find((l) => l.id === id);
  if (!def) throw new Error(`Niveau inconnu : ${id}`);
  const cal = CAL.levels[String(id)];
  return {
    ...def,
    moves: cal?.moves ?? def.moves,
    stars: cal?.stars ?? [def.moves * 400, def.moves * 700],
  };
}

export function isCalibrationFresh(): boolean {
  return CAL.hash === levelsHash() && LEVEL_DEFS.every((l) => CAL.levels[String(l.id)] !== undefined);
}
