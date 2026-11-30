/**
 * Boucle d'animation à requestAnimationFrame, coupée quand l'onglet est caché (batterie) et
 * relancée au retour sans « saut » de temps (dt plafonné). Elle s'endort aussi d'elle-même
 * quand `step` répond qu'il n'y a plus rien à animer, et `wake()` la relance : au repos, la page
 * ne demande plus aucune image (sur l'émulateur Android, une boucle qui tourne à vide suffisait
 * à faire tomber l'écran de jeu de 60 à 3 images/s).
 */
export class FrameLoop {
  private raf = 0;
  private last = 0;
  private running = false;
  private hidden = false;
  private readonly onVisibility = () => {
    this.hidden = document.hidden;
    if (this.hidden) this.cancel();
    else this.wake();
  };
  private readonly tick = (now: number) => {
    const dt = Math.min(0.05, Math.max(0, now - this.last) / 1000);
    this.last = now;
    const more = this.step(now, dt);
    if (!this.raf) return; // arrêtée pendant `step`
    this.raf = more ? requestAnimationFrame(this.tick) : 0;
  };

  /** `step` rend vrai tant qu'il faut encore une image. */
  constructor(private readonly step: (now: number, dt: number) => boolean) {}

  /** La boucle est-elle en service (démarrée, onglet visible) ? Elle peut dormir au repos. */
  get active(): boolean {
    return this.running && !this.hidden;
  }

  /** Une image est-elle demandée en ce moment ? (fausse au repos) */
  get ticking(): boolean {
    return this.raf !== 0;
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    document.addEventListener('visibilitychange', this.onVisibility);
    this.hidden = document.hidden;
    this.wake();
  }

  stop(): void {
    this.running = false;
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.cancel();
  }

  /** Demande une image si la boucle dort (quelque chose vient de changer). */
  wake(): void {
    if (!this.running || this.hidden || this.raf) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.tick);
  }

  private cancel(): void {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }
}
