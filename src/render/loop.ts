/**
 * Boucle d'animation à requestAnimationFrame, coupée quand l'onglet est caché
 * (batterie) et relancée au retour sans « saut » de temps (dt plafonné).
 */
export class FrameLoop {
  private raf = 0;
  private last = 0;
  private running = false;
  private readonly onVisibility = () => {
    if (document.hidden) this.cancel();
    else if (this.running) this.request();
  };

  constructor(private readonly step: (now: number, dt: number) => void) {}

  get active(): boolean {
    return this.raf !== 0;
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    document.addEventListener('visibilitychange', this.onVisibility);
    if (!document.hidden) this.request();
  }

  stop(): void {
    this.running = false;
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.cancel();
  }

  private request(): void {
    if (this.raf) return;
    this.last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, now - this.last) / 1000);
      this.last = now;
      this.step(now, dt);
      if (this.raf) this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  private cancel(): void {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }
}
