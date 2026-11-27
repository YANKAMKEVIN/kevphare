/** Format de sauvegarde (version courante) et validation stricte. */

export const SAVE_VERSION = 2;

export interface Settings {
  sound: boolean;
  music: boolean;
  reducedMotion: boolean;
}

export interface SaveData {
  levels: Record<string, { stars: number; score: number }>;
  starsSpent: number;
  tasks: string[];
  seen: string[];
  settings: Settings;
  attempts: Record<string, number>;
  seed: number;
  createdAt: number;
}

export function freshSave(now: number, seed: number): SaveData {
  return {
    levels: {},
    starsSpent: 0,
    tasks: [],
    seen: [],
    settings: { sound: true, music: true, reducedMotion: false },
    attempts: {},
    seed: seed >>> 0,
    createdAt: now,
  };
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isInt = (v: unknown, min = 0, max = Number.MAX_SAFE_INTEGER): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;
const isStrArr = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === 'string');

/** Vérifie qu'un objet inconnu est une sauvegarde valide de la version courante. */
export function isValidSave(v: unknown): v is SaveData {
  if (!isObj(v)) return false;
  if (!isObj(v.levels) || !isObj(v.settings) || !isObj(v.attempts)) return false;
  for (const [k, l] of Object.entries(v.levels)) {
    if (!/^\d+$/.test(k) || !isObj(l) || !isInt(l.stars, 0, 3) || !isInt(l.score)) return false;
  }
  for (const [k, n] of Object.entries(v.attempts)) if (!/^\d+$/.test(k) || !isInt(n)) return false;
  const st = v.settings;
  if (typeof st.sound !== 'boolean' || typeof st.music !== 'boolean' || typeof st.reducedMotion !== 'boolean') return false;
  return isInt(v.starsSpent) && isStrArr(v.tasks) && isStrArr(v.seen) && isInt(v.seed) && isInt(v.createdAt);
}
