/** Petites interpolations pilotées par la boucle d'animation. */

export type Ease = (t: number) => number;

export const ease = {
  linear: (t: number) => t,
  outCubic: (t: number) => 1 - (1 - t) ** 3,
  inQuad: (t: number) => t * t,
  outBack: (t: number) => {
    const c = 1.70158;
    return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2;
  },
  outBounce: (t: number) => {
    if (t < 0.75) return (t / 0.75) ** 2;
    const u = (t - 0.875) / 0.125;
    return 1 - 0.06 * (1 - u * u);
  },
} satisfies Record<string, Ease>;

interface Tween {
  start: number;
  dur: number;
  fn: (p: number) => void;
  ease: Ease;
  resolve: () => void;
}

export class Tweens {
  private list: Tween[] = [];
  /** Facteur de vitesse (0 = instantané, pour les tests de bout en bout). */
  speed = 1;
  /** Arrêté (écran quitté) : toute nouvelle interpolation se termine aussitôt. */
  private halted = false;
  /** Appelée à chaque nouvelle interpolation (réveille la boucle d'images). */
  onAdd: () => void = () => undefined;

  add(dur: number, fn: (p: number) => void, e: Ease = ease.outCubic, delay = 0): Promise<void> {
    const d = dur * this.speed;
    if (d <= 0 || this.halted) {
      fn(1);
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      this.list.push({ start: performance.now() + delay * this.speed, dur: d, fn, ease: e, resolve });
      this.onAdd();
    });
  }

  wait(ms: number): Promise<void> {
    return this.add(ms, () => undefined, ease.linear);
  }

  get active(): boolean {
    return this.list.length > 0;
  }

  update(now: number): void {
    const done: Tween[] = [];
    for (const t of this.list) {
      if (now < t.start) continue;
      const p = Math.min(1, (now - t.start) / t.dur);
      t.fn(t.ease(p));
      if (p >= 1) done.push(t);
    }
    if (done.length) {
      this.list = this.list.filter((t) => !done.includes(t));
      for (const t of done) t.resolve();
    }
  }

  /** Termine tout et refuse les suivantes : aucune promesse ne reste en suspens après un arrêt. */
  halt(): void {
    this.halted = true;
    this.flush();
  }

  flush(): void {
    for (const t of this.list) {
      t.fn(1);
      t.resolve();
    }
    this.list = [];
  }
}
