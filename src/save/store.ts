import { hashSeed } from '../core/rng';
import { freshSave, isValidSave, SAVE_VERSION, type SaveData } from './schema';

/**
 * Stockage robuste : enveloppe versionnée + somme de contrôle, double emplacement
 * (principal + secours), migrations, et repli propre si tout est corrompu.
 */

export interface KeyValue {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export const KEY = 'kevphare.save';
export const BACKUP_KEY = 'kevphare.save.bak';

interface Envelope {
  v: number;
  sum: number;
  data: unknown;
}

const checksum = (json: string) => hashSeed('kevphare', json);

type Migration = (data: Record<string, unknown>) => Record<string, unknown>;

/** migrations[n] transforme une sauvegarde v(n) en v(n+1). */
export const MIGRATIONS: Record<number, Migration> = {
  // v1 : seulement « stars » par niveau (nombre). v2 : { stars, score } + réglages séparés.
  1: (d) => {
    const levels: Record<string, { stars: number; score: number }> = {};
    const old = (d.stars ?? {}) as Record<string, number>;
    for (const [k, n] of Object.entries(old)) levels[k] = { stars: Number(n) || 0, score: 0 };
    return {
      levels,
      starsSpent: d.starsSpent ?? 0,
      tasks: d.tasks ?? [],
      seen: d.seen ?? [],
      settings: { sound: d.sound !== false, music: d.music !== false, reducedMotion: false },
      attempts: {},
      seed: d.seed ?? 1,
      createdAt: d.createdAt ?? 0,
    };
  },
};

export function encode(data: SaveData): string {
  const json = JSON.stringify(data);
  const env: Envelope = { v: SAVE_VERSION, sum: checksum(json), data };
  return JSON.stringify(env);
}

/** Décode une enveloppe ; renvoie null si elle est corrompue ou invalide. */
export function decode(raw: string | null): SaveData | null {
  if (!raw) return null;
  let env: Envelope;
  try {
    env = JSON.parse(raw) as Envelope;
  } catch {
    return null;
  }
  if (typeof env !== 'object' || env === null || typeof env.v !== 'number' || typeof env.data !== 'object' || env.data === null) return null;
  if (env.v > SAVE_VERSION || env.v < 1) return null;
  if (checksum(JSON.stringify(env.data)) !== env.sum) return null;
  let data = env.data as Record<string, unknown>;
  for (let v = env.v; v < SAVE_VERSION; v++) {
    const m = MIGRATIONS[v];
    if (!m) return null;
    data = m(data);
  }
  return isValidSave(data) ? data : null;
}

export interface LoadResult {
  data: SaveData;
  source: 'primary' | 'backup' | 'fresh';
}

export class SaveStore {
  constructor(
    private readonly kv: KeyValue,
    private readonly now: () => number = () => Date.now(),
  ) {}

  load(): LoadResult {
    const primary = this.safeGet(KEY);
    const p = decode(primary);
    if (p) return { data: p, source: 'primary' };
    const b = decode(this.safeGet(BACKUP_KEY));
    if (b) {
      this.save(b);
      return { data: b, source: 'backup' };
    }
    const seed = hashSeed(this.now(), Math.floor(Math.random() * 1e9));
    return { data: freshSave(this.now(), seed), source: 'fresh' };
  }

  /** Écrit d'abord le secours (ancienne valeur valide), puis le principal. */
  save(data: SaveData): boolean {
    if (!isValidSave(data)) throw new Error('Sauvegarde invalide refusée');
    try {
      const current = this.safeGet(KEY);
      if (current && decode(current)) this.kv.setItem(BACKUP_KEY, current);
      this.kv.setItem(KEY, encode(data));
      return true;
    } catch {
      return false;
    }
  }

  reset(): void {
    try {
      this.kv.removeItem(KEY);
      this.kv.removeItem(BACKUP_KEY);
    } catch {
      /* stockage indisponible : rien à effacer */
    }
  }

  private safeGet(key: string): string | null {
    try {
      return this.kv.getItem(key);
    } catch {
      return null;
    }
  }
}

/** Stockage mémoire (tests, navigation privée sans localStorage). */
export class MemoryKV implements KeyValue {
  private m = new Map<string, string>();
  getItem(k: string) {
    return this.m.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    this.m.set(k, v);
  }
  removeItem(k: string) {
    this.m.delete(k);
  }
}
