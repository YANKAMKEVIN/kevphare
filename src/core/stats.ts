import { MAX_COLORS } from './types';

/** Compteurs cumulés pendant une partie (objectifs, score). */
export interface Stats {
  collected: number[];
  sandCleared: number;
  cratesBroken: number;
  netsBroken: number;
  specialsCreated: number;
  specialsTriggered: number;
  score: number;
  maxCascade: number;
}

export function emptyStats(): Stats {
  return {
    collected: new Array<number>(MAX_COLORS).fill(0),
    sandCleared: 0,
    cratesBroken: 0,
    netsBroken: 0,
    specialsCreated: 0,
    specialsTriggered: 0,
    score: 0,
    maxCascade: 0,
  };
}

export function cloneStats(s: Stats): Stats {
  return { ...s, collected: [...s.collected] };
}

export const POINTS = {
  matchTile: 60,
  blastTile: 40,
  specialCreated: 150,
  crateHit: 60,
  crateBroken: 120,
  sandLayer: 90,
  net: 60,
} as const;
