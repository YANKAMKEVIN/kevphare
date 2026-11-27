/**
 * Calibre chaque niveau avec le bot :
 * - coups = quantile des coups nécessaires au bot + marge pour les humains ;
 * - paliers d'étoiles = percentiles des scores du bot avec ces coups.
 * Usage : npm run calibrate
 */
import { writeFileSync } from 'node:fs';
import { playLevel } from '../src/bot/bot';
import { hashSeed } from '../src/core/rng';
import { type Calibration, getLevel, LEVEL_DEFS, levelsHash } from '../src/data/levels';

const SEEDS = 24;
const QUANTILE: Record<number, number> = { 1: 0.85, 2: 0.8, 3: 0.75, 4: 0.72 };
const MARGIN: Record<number, number> = { 1: 8, 2: 7, 3: 6, 4: 5 };

const pct = (arr: number[], q: number) => {
  const s = [...arr].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor(q * (s.length - 1)))] as number;
};

const out: Calibration = { hash: levelsHash(), levels: {} };
for (const def of LEVEL_DEFS) {
  const base = { ...getLevel(def.id), moves: 120 };
  const used: number[] = [];
  for (let s = 0; s < SEEDS; s++) {
    const r = playLevel(base, hashSeed('cal', def.id, s));
    used.push(r.won ? r.movesUsed : 999);
  }
  const botMoves = pct(used, QUANTILE[def.chapter] ?? 0.75);
  const moves = Math.max(15, botMoves + (MARGIN[def.chapter] ?? 4));
  const scores: number[] = [];
  let wins = 0;
  for (let s = 0; s < SEEDS; s++) {
    const r = playLevel({ ...base, moves }, hashSeed('cal', def.id, s));
    if (r.won) {
      wins++;
      scores.push(r.score);
    }
  }
  const s2 = Math.round(pct(scores, 0.3) / 100) * 100;
  const s3 = Math.max(s2 + 500, Math.round(pct(scores, 0.75) / 100) * 100);
  out.levels[String(def.id)] = { moves, stars: [s2, s3], botMoves };
  console.log(`niveau ${def.id}: coups ${moves} (bot ${botMoves}, médiane ${pct(used, 0.5)}), victoires ${wins}/${SEEDS}, étoiles ${s2}/${s3}`);
}
writeFileSync(new URL('../src/data/calibration.json', import.meta.url), JSON.stringify(out, null, 2) + '\n');
console.log('calibration.json écrit');
