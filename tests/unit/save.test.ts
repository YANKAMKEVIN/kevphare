import { describe, expect, it } from 'vitest';
import { freshSave, isValidSave, SAVE_VERSION } from '../../src/save/schema';
import { BACKUP_KEY, type KeyValue, decode, encode, envelopeVersion, FUTURE_KEY, KEY, MemoryKV, MIGRATIONS, SaveStore } from '../../src/save/store';
import { hashSeed } from '../../src/core/rng';

const sample = () => ({ ...freshSave(1000, 42), levels: { '1': { stars: 3, score: 12000 } }, tasks: ['ponton'], starsSpent: 1 });

describe('sauvegarde', () => {
  it('aller-retour encode/decode', () => {
    expect(decode(encode(sample()))).toEqual(sample());
  });
  it('rejette JSON cassé, somme fausse, version future, données invalides', () => {
    expect(decode('{pas du json')).toBeNull();
    expect(decode(null)).toBeNull();
    const env = JSON.parse(encode(sample()));
    expect(decode(JSON.stringify({ ...env, sum: env.sum + 1 }))).toBeNull();
    expect(decode(JSON.stringify({ ...env, v: SAVE_VERSION + 1 }))).toBeNull();
    expect(decode(JSON.stringify({ v: 2, sum: 0, data: null }))).toBeNull();
    const bad = { ...sample(), levels: { '1': { stars: 9, score: 0 } } };
    const json = JSON.stringify(bad);
    expect(decode(JSON.stringify({ v: SAVE_VERSION, sum: hashSeed('kevphare', json), data: bad }))).toBeNull();
  });
  it('migre une sauvegarde v1', () => {
    const v1 = { stars: { '1': 2, '2': 3 }, starsSpent: 1, tasks: ['ponton'], seen: [], sound: false, seed: 5, createdAt: 9 };
    const json = JSON.stringify(v1);
    const out = decode(JSON.stringify({ v: 1, sum: hashSeed('kevphare', json), data: v1 }));
    expect(out?.levels['2']).toEqual({ stars: 3, score: 0 });
    expect(out?.settings.sound).toBe(false);
    expect(out && isValidSave(out)).toBe(true);
  });
  it('store : sauvegarde fraîche, puis relecture', () => {
    const kv = new MemoryKV();
    const store = new SaveStore(kv, () => 77);
    const first = store.load();
    expect(first.source).toBe('fresh');
    store.save(sample());
    expect(store.load()).toEqual({ data: sample(), source: 'primary' });
  });
  it('store : bascule sur le secours si le principal est corrompu', () => {
    const kv = new MemoryKV();
    const store = new SaveStore(kv);
    store.save(sample());
    store.save({ ...sample(), starsSpent: 2 });
    kv.setItem(KEY, '{corrompu');
    const r = store.load();
    expect(r.source).toBe('backup');
    expect(r.data.starsSpent).toBe(1);
    expect(decode(kv.getItem(KEY))).not.toBeNull();
  });
  it('store : refuse d’écrire une sauvegarde invalide et survit à un stockage en panne', () => {
    const store = new SaveStore(new MemoryKV());
    expect(() => store.save({ ...sample(), starsSpent: -1 })).toThrow();
    const broken = { getItem: () => { throw new Error('x'); }, setItem: () => { throw new Error('plein'); }, removeItem: () => { throw new Error('x'); } };
    const s2 = new SaveStore(broken);
    expect(s2.load().source).toBe('fresh');
    expect(s2.save(sample())).toBe(false);
    expect(() => s2.reset()).not.toThrow();
  });
  it('reset efface les deux emplacements', () => {
    const kv = new MemoryKV();
    const store = new SaveStore(kv);
    store.save(sample());
    store.save(sample());
    store.reset();
    expect(kv.getItem(KEY)).toBeNull();
    expect(kv.getItem(BACKUP_KEY)).toBeNull();
  });
  it('une migration qui casse sur des données inattendues donne null, sans exception', () => {
    const weird = { stars: 'texte', tasks: 'pas une liste' };
    const json = JSON.stringify(weird);
    const raw = JSON.stringify({ v: 1, sum: hashSeed('kevphare', json), data: weird });
    expect(decode(raw)).toBeNull();
    const original = MIGRATIONS[1]!;
    MIGRATIONS[1] = () => {
      throw new Error('boum');
    };
    try {
      expect(() => decode(raw)).not.toThrow();
      expect(decode(raw)).toBeNull();
    } finally {
      MIGRATIONS[1] = original;
    }
  });
  it('stockage plein : sacrifie le secours pour garder la progression la plus récente', () => {
    const kv = new MemoryKV();
    const store = new SaveStore(kv);
    store.save(sample());
    // Quota simulé : plus de place pour le principal tant que le secours existe.
    const full: KeyValue = {
      getItem: (k) => kv.getItem(k),
      removeItem: (k) => kv.removeItem(k),
      setItem: (k, v) => {
        if (k === KEY && kv.getItem(BACKUP_KEY) !== null) throw new Error('QuotaExceededError');
        kv.setItem(k, v);
      },
    };
    const s2 = new SaveStore(full);
    expect(s2.save({ ...sample(), starsSpent: 3 })).toBe(true);
    expect(s2.load().data.starsSpent).toBe(3);
    expect(kv.getItem(BACKUP_KEY)).toBeNull();
  });
  it('une sauvegarde d’une version plus récente est mise de côté, pas écrasée', () => {
    const kv = new MemoryKV();
    const future = JSON.stringify({ v: SAVE_VERSION + 1, sum: 1, data: { nouveau: true } });
    kv.setItem(KEY, future);
    expect(envelopeVersion(future)).toBe(SAVE_VERSION + 1);
    expect(envelopeVersion('{cassé')).toBeNull();
    const store = new SaveStore(kv);
    expect(store.load().source).toBe('fresh');
    expect(kv.getItem(FUTURE_KEY)).toBe(future);
    store.save(sample());
    expect(kv.getItem(FUTURE_KEY)).toBe(future);
  });
});
