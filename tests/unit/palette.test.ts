import { describe, expect, it } from 'vitest';
import { TILE_TONES } from '../../src/art/palette';
import { type Deficiency, contrast, deltaE, hex, simulate } from '../support/vision';

const DEFICIENCIES: Deficiency[] = ['protanopie', 'deutéranopie', 'tritanopie'];

describe('palette des pièces', () => {
  it('reste lisible pour les daltoniens : ΔE ≥ 10 entre deux couleurs de pièces, dans chaque simulation', () => {
    for (const d of DEFICIENCIES) {
      for (let i = 0; i < TILE_TONES.length; i++) {
        for (let j = i + 1; j < TILE_TONES.length; j++) {
          const [a, b] = [TILE_TONES[i]!, TILE_TONES[j]!];
          const e = deltaE(simulate(hex(a.base), d), simulate(hex(b.base), d));
          expect(e, `${a.name} / ${b.name} en ${d}`).toBeGreaterThanOrEqual(10);
        }
      }
    }
  });

  it('distingue nettement les couleurs en vision ordinaire (ΔE ≥ 30)', () => {
    for (let i = 0; i < TILE_TONES.length; i++) {
      for (let j = i + 1; j < TILE_TONES.length; j++) {
        expect(deltaE(hex(TILE_TONES[i]!.base), hex(TILE_TONES[j]!.base)), `${TILE_TONES[i]!.name} / ${TILE_TONES[j]!.name}`).toBeGreaterThanOrEqual(30);
      }
    }
  });
});

describe('outils de couleur', () => {
  it('calcule le contraste WCAG', () => {
    expect(contrast(hex('#000000'), hex('#ffffff'))).toBeCloseTo(21, 1);
    expect(contrast(hex('#777777'), hex('#ffffff'))).toBeCloseTo(4.48, 1);
  });

  it('laisse le gris inchangé dans chaque simulation', () => {
    for (const d of DEFICIENCIES) for (const v of simulate([128, 128, 128], d)) expect(Math.abs(v - 128)).toBeLessThanOrEqual(2);
  });
});
