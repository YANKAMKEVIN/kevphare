import { describe, expect, it } from 'vitest';
import { compact } from '../../src/render/fx';
import { Tweens } from '../../src/render/tween';

describe('rendu (parties sans DOM)', () => {
  it('compact retire les éléments éteints sans changer de tableau', () => {
    const list = [{ life: 1 }, { life: 0 }, { life: 0.5 }, { life: -1 }];
    const ref = list;
    compact(list);
    expect(list).toBe(ref);
    expect(list.map((x) => x.life)).toEqual([1, 0.5]);
  });
  it('les interpolations avancent avec le temps puis se résolvent', async () => {
    const tw = new Tweens();
    let v = 0;
    const p = tw.add(100, (x) => (v = x));
    expect(tw.active).toBe(true);
    tw.update(performance.now() + 50);
    expect(v).toBeGreaterThan(0);
    tw.update(performance.now() + 200);
    await p;
    expect(v).toBe(1);
    expect(tw.active).toBe(false);
  });
  it('vitesse 0 : instantané', async () => {
    const tw = new Tweens();
    tw.speed = 0;
    let v = 0;
    await tw.add(500, (x) => (v = x));
    expect(v).toBe(1);
  });
  it('après halt, aucune promesse ne reste en suspens (écran quitté en pleine animation)', async () => {
    const tw = new Tweens();
    let v = 0;
    const pending = tw.add(1000, (x) => (v = x));
    tw.halt();
    await pending;
    expect(v).toBe(1);
    let later = 0;
    await tw.add(1000, (x) => (later = x));
    expect(later).toBe(1);
    expect(tw.active).toBe(false);
  });
});
