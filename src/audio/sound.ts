import type { Sfx } from '../render/boardView';

/**
 * Sons et musique 100 % synthétisés (Web Audio) : aucun fichier à télécharger.
 * Le contexte audio ne démarre qu'après un geste du joueur (règle des navigateurs).
 */

type UiSfx = 'tap' | 'win' | 'lose' | 'star' | 'restore' | 'page';

const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];

export class Sound {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private musicTimer = 0;
  private step = 0;
  sfxOn = true;
  musicOn = true;

  /** À appeler depuis un geste utilisateur. */
  unlock(): void {
    if (this.ctx) {
      void this.ctx.resume();
      return;
    }
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.55;
    this.master.connect(this.ctx.destination);
    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = 0.16;
    this.musicGain.connect(this.master);
    this.setMusic(this.musicOn);
  }

  private tone(freq: number, dur: number, type: OscillatorType, vol: number, when = 0, slide = 0, dest?: AudioNode): void {
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    const t = ctx.currentTime + when;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(dest ?? this.master);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  private noise(dur: number, vol: number, from: number, to: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(from, ctx.currentTime);
    f.frequency.exponentialRampToValueAtTime(to, ctx.currentTime + dur);
    const g = ctx.createGain();
    g.gain.value = vol;
    src.connect(f).connect(g).connect(this.master);
    src.start();
  }

  private note(semi: number): number {
    return 440 * Math.pow(2, (semi - 9) / 12);
  }

  sfx(name: Sfx | UiSfx, cascade = 0): void {
    if (!this.sfxOn || !this.ctx) return;
    switch (name) {
      case 'pop': {
        const s = PENTA[Math.min(PENTA.length - 1, cascade + 2)] ?? 0;
        this.tone(this.note(s + 12), 0.18, 'triangle', 0.22);
        this.tone(this.note(s + 19), 0.12, 'sine', 0.08, 0.03);
        break;
      }
      case 'swap':
        this.tone(520, 0.08, 'sine', 0.08, 0, 1.4);
        break;
      case 'nope':
        this.tone(220, 0.12, 'square', 0.05, 0, 0.7);
        this.tone(180, 0.14, 'square', 0.05, 0.1, 0.7);
        break;
      case 'rocket':
        this.noise(0.35, 0.35, 600, 4000);
        break;
      case 'bomb':
        this.tone(120, 0.4, 'sine', 0.5, 0, 0.4);
        this.noise(0.3, 0.3, 900, 200);
        break;
      case 'phare':
        [0, 4, 7, 12, 16].forEach((s, i) => this.tone(this.note(s + 12), 0.5, 'sine', 0.12, i * 0.05));
        break;
      case 'crate':
        this.tone(180, 0.1, 'square', 0.08, 0, 0.6);
        this.noise(0.08, 0.2, 1500, 500);
        break;
      case 'sand':
        this.noise(0.12, 0.12, 3000, 1500);
        break;
      case 'land':
        this.tone(90, 0.06, 'sine', 0.12);
        break;
      case 'special':
        this.tone(this.note(19), 0.25, 'triangle', 0.14, 0, 1.5);
        break;
      case 'shuffle':
        for (let i = 0; i < 5; i++) this.tone(this.note(PENTA[i] ?? 0), 0.1, 'triangle', 0.08, i * 0.05);
        break;
      case 'tap':
        this.tone(660, 0.06, 'triangle', 0.08);
        break;
      case 'page':
        this.tone(880, 0.05, 'sine', 0.05);
        break;
      case 'star':
        this.tone(this.note(16 + cascade * 3), 0.35, 'triangle', 0.18);
        break;
      case 'win':
        [0, 4, 7, 12, 16, 19, 24].forEach((s, i) => this.tone(this.note(s), 0.4, 'triangle', 0.14, i * 0.09));
        break;
      case 'lose':
        [7, 4, 0, -5].forEach((s, i) => this.tone(this.note(s), 0.45, 'sine', 0.12, i * 0.16));
        break;
      case 'restore':
        [0, 7, 12, 16, 19].forEach((s, i) => this.tone(this.note(s + 7), 0.6, 'sine', 0.12, i * 0.07));
        this.noise(0.6, 0.06, 6000, 9000);
        break;
    }
  }

  /** Musique d'ambiance : nappe douce + arpège pentatonique (mode ré dorien). */
  setMusic(on: boolean): void {
    this.musicOn = on;
    window.clearInterval(this.musicTimer);
    this.musicTimer = 0;
    if (!on || !this.ctx) return;
    const chords = [
      [-10, -3, 2, 5],
      [-12, -5, 0, 4],
      [-7, 0, 3, 7],
      [-9, -2, 3, 5],
    ];
    const tick = () => {
      if (!this.ctx || !this.musicGain || this.ctx.state !== 'running') return;
      const bar = Math.floor(this.step / 8) % chords.length;
      const chord = chords[bar] as number[];
      if (this.step % 8 === 0) for (const s of chord) this.tone(this.note(s), 2.6, 'sine', 0.05, 0, 0, this.musicGain);
      if (this.step % 2 === 0 || Math.random() < 0.3) {
        const s = (chord[(this.step * 3) % chord.length] as number) + 12 + (this.step % 4 === 3 ? 7 : 0);
        this.tone(this.note(s), 0.6, 'triangle', 0.04, 0, 0, this.musicGain);
      }
      this.step++;
    };
    this.musicTimer = window.setInterval(tick, 340);
  }

  suspend(): void {
    void this.ctx?.suspend();
  }

  resume(): void {
    void this.ctx?.resume();
  }
}
