import { describe, expect, it } from 'vitest';
import { PULSE_MARGIN, PulseClip } from '../../src/render/pulse';

/** Faux contexte 2D : note les appels qui découpent la zone de dessin. */
function fakeCtx() {
  const calls: string[] = [];
  const ctx = {
    setTransform: (...a: number[]) => calls.push(`setTransform(${a.join(',')})`),
    beginPath: () => calls.push('beginPath'),
    rect: (...a: number[]) => calls.push(`rect(${a.join(',')})`),
    clip: () => calls.push('clip'),
  };
  return { ctx: ctx as unknown as CanvasRenderingContext2D, calls };
}

describe('redessin partiel au repos (cases qui battent)', () => {
  it('une case devient un carré en pixels du canvas, marge comprise, arrondi vers l’extérieur', () => {
    const p = new PulseClip();
    p.add(10, 20, 40, 2);
    const m = 40 * PULSE_MARGIN;
    expect(p.count).toBe(1);
    expect(p.rect(0)).toEqual([(10 - m) * 2, (20 - m) * 2, (40 + 2 * m) * 2, (40 + 2 * m) * 2]);
  });
  it('les bords fractionnaires sont élargis au pixel entier (aucun reste de l’image précédente)', () => {
    const p = new PulseClip();
    p.add(10.3, 7.7, 33.3, 1.5);
    const [x, y, w, h] = p.rect(0);
    const m = 33.3 * PULSE_MARGIN;
    expect(Number.isInteger(x) && Number.isInteger(y) && Number.isInteger(w) && Number.isInteger(h)).toBe(true);
    expect(x).toBeLessThanOrEqual((10.3 - m) * 1.5);
    expect(y).toBeLessThanOrEqual((7.7 - m) * 1.5);
    expect(x + w).toBeGreaterThanOrEqual((10.3 + 33.3 + m) * 1.5);
    expect(y + h).toBeGreaterThanOrEqual((7.7 + 33.3 + m) * 1.5);
  });
  it('la marge couvre la pièce la plus grosse au repos : indice (+12 %) sur un objet spécial (+3 %)', () => {
    const grow = 1.12 * 1.03;
    expect(PULSE_MARGIN).toBeGreaterThanOrEqual((grow - 1) / 2);
  });
  it('reset vide la liste sans la réallouer ; surface = somme des carrés', () => {
    const p = new PulseClip();
    p.add(0, 0, 10, 1);
    p.add(50, 50, 10, 1);
    expect(p.count).toBe(2);
    expect(p.area()).toBe(2 * 12 * 12);
    p.reset();
    expect(p.count).toBe(0);
    expect(p.area()).toBe(0);
    p.add(5, 5, 10, 1);
    expect(p.rect(0)).toEqual([4, 4, 12, 12]);
    expect(p.rect(5)).toEqual([0, 0, 0, 0]);
  });
  it('clip : transformation remise à l’identité puis un rectangle par case', () => {
    const p = new PulseClip();
    p.add(0, 0, 10, 1);
    p.add(20, 0, 10, 1);
    const { ctx, calls } = fakeCtx();
    p.clip(ctx);
    expect(calls).toEqual(['setTransform(1,0,0,1,0,0)', 'beginPath', 'rect(-1,-1,12,12)', 'rect(19,-1,12,12)', 'clip']);
  });
});
