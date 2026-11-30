/**
 * Travail du jeu par image (calcul et ordres de dessin du plateau), en millisecondes, gardé dans
 * un anneau fixe : aucune allocation dans la boucle. Le parcours Android juge la performance sur
 * ce que le jeu maîtrise (médiane, 95e centile), la cadence de l'émulateur sans carte graphique
 * n'étant donnée que pour information.
 */
export class FrameWork {
  private readonly buf: Float64Array;
  private n = 0;
  private next = 0;

  constructor(size = 240) {
    this.buf = new Float64Array(size);
  }

  add(ms: number): void {
    this.buf[this.next] = ms;
    this.next = (this.next + 1) % this.buf.length;
    if (this.n < this.buf.length) this.n++;
  }

  reset(): void {
    this.n = 0;
    this.next = 0;
  }

  /** Nombre d'images retenues, médiane et 95e centile (appelé par les tests, pas par la boucle). */
  stats(): { frames: number; p50: number; p95: number } {
    const v = Array.from(this.buf.subarray(0, this.n)).sort((a, b) => a - b);
    const at = (q: number) => (v.length ? (v[Math.min(v.length - 1, Math.floor(q * v.length))] ?? 0) : 0);
    return { frames: v.length, p50: at(0.5), p95: at(0.95) };
  }
}
