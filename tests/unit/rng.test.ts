import { describe, expect, it } from 'vitest';
import { hashSeed, Rng } from '../../src/core/rng';

describe('Rng', () => {
  it('est déterministe pour une même graine', () => {
    const a = new Rng(42);
    const b = new Rng(42);
    for (let i = 0; i < 50; i++) expect(a.next()).toBe(b.next());
  });
  it('produit des valeurs dans [0,1) et des entiers bornés', () => {
    const r = new Rng(7);
    for (let i = 0; i < 1000; i++) {
      const v = r.next();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
      const n = r.int(6);
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThan(6);
    }
  });
  it('clone reprend exactement la suite', () => {
    const r = new Rng(3);
    r.next();
    const c = r.clone();
    expect(c.next()).toBe(r.next());
    expect(c.state).toBe(r.state);
  });
  it('shuffle conserve les éléments, pick refuse une liste vide', () => {
    const r = new Rng(9);
    const arr = [1, 2, 3, 4, 5, 6];
    expect([...r.shuffle([...arr])].sort()).toEqual(arr);
    expect(() => r.pick([])).toThrow();
    expect(arr).toContain(r.pick(arr));
  });
  it('hashSeed distingue les entrées', () => {
    expect(hashSeed(1, 'a')).not.toBe(hashSeed(1, 'b'));
    expect(hashSeed(1, 2)).toBe(hashSeed(1, 2));
  });
});
