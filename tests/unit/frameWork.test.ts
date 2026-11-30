import { describe, expect, it } from 'vitest';
import { FrameWork } from '../../src/render/frameWork';

describe('travail par image (anneau fixe)', () => {
  it('médiane et 95e centile des images retenues', () => {
    const w = new FrameWork(100);
    for (let i = 1; i <= 100; i++) w.add(i);
    expect(w.stats()).toEqual({ frames: 100, p50: 51, p95: 96 });
  });
  it('l’anneau garde seulement les dernières images', () => {
    const w = new FrameWork(4);
    for (const ms of [50, 50, 50, 1, 2, 3, 4]) w.add(ms);
    expect(w.stats()).toEqual({ frames: 4, p50: 3, p95: 4 });
  });
  it('vide après reset', () => {
    const w = new FrameWork(4);
    w.add(9);
    w.reset();
    expect(w.stats()).toEqual({ frames: 0, p50: 0, p95: 0 });
  });
});
