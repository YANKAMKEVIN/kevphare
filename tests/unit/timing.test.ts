import { describe, expect, it } from 'vitest';
import type { GameEvent } from '../../src/core/events';
import { estimateMs, paceSpeed } from '../../src/render/timing';

describe('rythme du bouquet final', () => {
  const events = (n: number) => Array.from({ length: n }, () => ({ kind: 'clear' })) as unknown as GameEvent[];

  it('estime la durée d’une suite d’événements', () => {
    expect(estimateMs([])).toBe(0);
    expect(estimateMs(events(2))).toBe(2 * estimateMs(events(1)));
  });

  it('ne ralentit jamais une animation qui tient déjà dans le temps', () => {
    expect(paceSpeed(1, 1500, 600)).toBe(1);
    expect(paceSpeed(0.6, 1500, 600)).toBe(0.6);
    expect(paceSpeed(0, 1500, 600)).toBe(0);
  });

  it('accélère juste assez pour finir à l’heure', () => {
    const rest = estimateMs(events(60));
    const speed = paceSpeed(1, 1500, rest);
    expect(speed).toBeLessThan(1);
    expect(rest * speed).toBeCloseTo(1500, 5);
  });

  it('devient instantanée une fois le temps écoulé', () => {
    expect(paceSpeed(1, 0, 400)).toBe(0);
    expect(paceSpeed(1, -30, 400)).toBe(0);
  });
});
