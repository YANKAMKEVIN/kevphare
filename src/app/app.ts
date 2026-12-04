import { flatBackdrop, sceneLayers } from '../art/images';
import { sceneSvg } from '../art/scenes';
import { Sound } from '../audio/sound';
import { hashSeed } from '../core/rng';
import { getLevel } from '../data/levels';
import { CHAPTERS, ENDING, type Task, TASKS, tasksOf } from '../data/story';
import { nextReward, performanceLine, victoryTitle } from '../meta/praise';
import { chapterComplete, completeTask, currentChapter, gameFinished, isLevelUnlocked, recordLevel } from '../meta/progress';
import { freshSave, type SaveData, type Settings } from '../save/schema';
import { type KeyValue, MemoryKV, SaveStore } from '../save/store';
import { playDialogue } from '../ui/dialogue';
import { clear, delay, h } from '../ui/dom';
import { focusScreen, holdingFocus } from '../ui/focus';
import { homeScreen, revealTask } from '../ui/home';
import { levelGrid, levelIntro, pauseModal, settingsModal, toast } from '../ui/modals';
import { resultModal } from '../ui/result';
import { endingScreen, titleScreen } from '../ui/title';
import { Session, type SessionEnd } from './session';

export interface AppOptions {
  fast: boolean;
  seed: number | null;
  reset: boolean;
}

function storage(): KeyValue {
  try {
    const k = '__kevphare_test__';
    window.localStorage.setItem(k, '1');
    window.localStorage.removeItem(k);
    return window.localStorage;
  } catch {
    return new MemoryKV();
  }
}

/** Chef d'orchestre : écrans, sauvegarde, enchaînement histoire ↔ niveaux. */
export class App {
  readonly sound = new Sound();
  readonly store: SaveStore;
  save: SaveData;
  session: Session | null = null;
  private screen: HTMLElement;
  private overlay: HTMLElement;
  private viewChapter: number | null = null;
  private shown = false;

  constructor(
    root: HTMLElement,
    readonly opts: AppOptions,
  ) {
    this.store = new SaveStore(storage());
    if (opts.reset) this.store.reset();
    const loaded = this.store.load();
    this.save = loaded.data;
    if (loaded.source === 'fresh' && opts.seed !== null) this.save = freshSave(Date.now(), opts.seed);
    this.screen = h('main', { id: 'screen' });
    this.overlay = h('div', { id: 'overlay' });
    root.append(this.screen, this.overlay);
    this.applySettings();
    document.documentElement.classList.toggle('fast', opts.fast);
    document.addEventListener('visibilitychange', () => (document.hidden ? this.sound.suspend() : this.sound.resume()));
  }

  get instant(): boolean {
    return this.opts.fast || this.save.settings.reducedMotion;
  }

  private persist(): void {
    if (!this.store.save(this.save)) toast(this.overlay, 'Sauvegarde impossible sur cet appareil');
  }

  private applySettings(): void {
    const s = this.save.settings;
    this.sound.sfxOn = s.sound;
    this.sound.setMusic(s.music);
    document.documentElement.classList.toggle('reduced', s.reducedMotion);
  }

  private toggleSetting = (k: keyof Settings) => {
    this.save = { ...this.save, settings: { ...this.save.settings, [k]: !this.save.settings[k] } };
    this.persist();
    this.applySettings();
  };

  private show(el: HTMLElement): void {
    // Le focus clavier était dans l'ancien écran (ou nulle part) : il passe au nouvel écran au lieu de se perdre.
    // Pas au tout premier écran : le bouton « Allumer » s'afficherait entouré avant le moindre geste.
    const active = document.activeElement;
    const lost = active && active !== document.body ? this.screen.contains(active) : this.shown;
    clear(this.screen);
    this.screen.append(el);
    this.screen.dataset.current = el.dataset.screen ?? '';
    if (lost && !holdingFocus()) focusScreen(this.screen);
    this.shown = true;
  }

  /** Écran affiché (title, home, play, ending). */
  get screenName(): string {
    return this.screen.dataset.current ?? '';
  }

  /** Appli Android : l'appli passe derrière (niveau en pause, son coupé) ou revient au premier plan. */
  sleep(hidden: boolean): void {
    if (!hidden) {
      this.sound.resume();
      return;
    }
    if (!holdingFocus()) this.session?.requestPause();
    this.sound.suspend();
  }

  start(): void {
    this.showTitle();
  }

  showTitle(): void {
    const has = Object.keys(this.save.levels).length > 0;
    this.show(
      titleScreen(
        has,
        () => {
          this.sound.unlock();
          this.sound.sfx('tap');
          // Tout premier lancement : on joue d'abord. L'histoire et l'île arrivent après le niveau 1.
          if (this.firstRun) void this.openLevel(1, true);
          else void this.enterIsland();
        },
        () => settingsModal(this.overlay, this.save.settings, this.toggleSetting, () => this.resetProgress()),
      ),
    );
  }

  private resetProgress(): void {
    this.store.reset();
    this.save = freshSave(Date.now(), hashSeed(Date.now(), Math.random()));
    this.persist();
    this.viewChapter = null;
    this.showTitle();
  }

  private async story(key: string, lines: Parameters<typeof playDialogue>[1], force = false): Promise<void> {
    if (!force && this.save.seen.includes(key)) return;
    await playDialogue(this.overlay, lines, { instant: this.instant, onLine: () => this.sound.sfx('page') });
    if (!this.save.seen.includes(key)) {
      this.save = { ...this.save, seen: [...this.save.seen, key] };
      this.persist();
    }
  }

  /** Rien n'a encore été joué ni lu : le premier toucher doit mener droit au plateau. */
  get firstRun(): boolean {
    return Object.keys(this.save.levels).length === 0 && this.save.seen.length === 0 && Object.keys(this.save.attempts).length === 0;
  }

  async enterIsland(): Promise<void> {
    this.showHome();
    const ch = currentChapter(this.save);
    await this.story(`ch${ch.id}`, ch.intro);
  }

  showHome(): void {
    this.session?.destroy();
    this.session = null;
    this.show(
      homeScreen(
        this.save,
        this.viewChapter,
        {
          play: (id) => void this.openLevel(id),
          restore: (t) => void this.restore(t),
          levels: () => levelGrid(this.overlay, this.save, (id) => void this.openLevel(id)),
          settings: () => settingsModal(this.overlay, this.save.settings, this.toggleSetting, () => this.resetProgress()),
          ending: () => void this.showEnding(false),
        },
        (ch) => {
          this.sound.sfx('tap');
          this.viewChapter = ch;
          this.showHome();
        },
      ),
    );
  }

  async restore(task: Task): Promise<void> {
    const next = completeTask(this.save, task.id);
    if (!next) return;
    this.save = next;
    this.persist();
    this.viewChapter = task.chapter;
    this.showHome();
    this.sound.sfx('restore');
    revealTask(this.screen, task.scene);
    // Pendant la révélation, l'île ne répond pas : un niveau ouvert là se retrouvait sous la scène
    // de dialogue (et, en fin de quartier, la partie était fermée par le retour sur l'île).
    if (!this.instant) {
      this.screen.inert = true;
      await delay(900);
      this.screen.inert = false;
    }
    await this.story(`task-${task.id}`, task.lines, true);
    if (gameFinished(this.save)) {
      await this.showEnding(true);
      return;
    }
    if (chapterComplete(this.save, task.chapter)) {
      const nextCh = CHAPTERS.find((c) => c.id === task.chapter + 1);
      if (nextCh) {
        toast(this.overlay, `Nouveau quartier : ${nextCh.name}`);
        this.viewChapter = nextCh.id;
        this.showHome();
        await this.story(`ch${nextCh.id}`, nextCh.intro);
      }
    }
  }

  private levelSeed(id: number): number {
    return hashSeed(this.save.seed, id, this.save.attempts[String(id)] ?? 0);
  }

  async openLevel(id: number, skipIntro = false): Promise<void> {
    if (!isLevelUnlocked(this.save, id)) return;
    const level = getLevel(id);
    if (!skipIntro) {
      this.sound.sfx('tap');
      const go = await levelIntro(this.overlay, level, this.save.levels[String(id)]?.stars ?? 0);
      if (!go) return;
    }
    this.save = { ...this.save, attempts: { ...this.save.attempts, [String(id)]: (this.save.attempts[String(id)] ?? 0) + 1 } };
    this.persist();
    this.session?.destroy();
    const progress = tasksOf(level.chapter).filter((t) => this.save.tasks.includes(t.id)).length / tasksOf(level.chapter).length;
    // Appli Android : décor aplati dans un canvas, sans filtre recalculé à chaque image.
    const natif = document.documentElement.classList.contains('natif');
    const session = new Session(level, this.levelSeed(id), this.sound, {
      speed: this.opts.fast ? 0 : this.save.settings.reducedMotion ? 0.6 : 1,
      backdrop: sceneSvg(level.chapter, this.save.tasks),
      backdropLayers: natif ? [flatBackdrop(level.chapter, progress)] : sceneLayers(level.chapter, progress),
      onEnd: (r) => void this.levelEnded(id, r),
      onPause: () => void this.pause(id),
      // Le niveau 1 s'apprend en jouant, tant qu'il n'a pas été gagné.
      coach: id === 1 && !this.save.levels['1'] ? level.tip : undefined,
    });
    this.session = session;
    this.show(session.el);
    session.start();
  }

  private async pause(id: number): Promise<void> {
    const choice = await pauseModal(this.overlay, this.save.settings, this.toggleSetting);
    if (choice === 'quit') await this.enterIsland();
    if (choice === 'retry') await this.openLevel(id, true);
  }

  private async levelEnded(id: number, r: SessionEnd): Promise<void> {
    const prevBest = this.save.levels[String(id)]?.score ?? 0;
    if (r.won) {
      this.save = recordLevel(this.save, id, r.stars, r.score);
      this.persist();
    }
    const attempt = this.save.attempts[String(id)] ?? 1;
    const newBest = r.won && prevBest > 0 && r.score > prevBest;
    const choice = await resultModal(
      this.overlay,
      {
        won: r.won,
        stars: r.stars,
        score: r.score,
        goals: r.game.goals(),
        title: r.won ? victoryTitle(r.stars, id, attempt) : r.game.movesLeft > 0 ? 'Grille bloquée' : 'Plus de coups…',
        line: r.won ? performanceLine({ stars: r.stars, movesSpared: r.movesSpared, attempt, newBest }) : 'Il te manquait :',
        reward: r.won ? nextReward(this.save) : null,
      },
      (i) => this.sound.sfx('star', i),
    );
    if (choice === 'retry') {
      await this.openLevel(id, true);
      return;
    }
    this.viewChapter = null;
    const remaining = TASKS.find((t) => !this.save.tasks.includes(t.id));
    await this.enterIsland();
    if (r.won && remaining && choice === 'next') toast(this.overlay, 'Dépense tes étoiles pour restaurer l’île !');
  }

  async showEnding(play: boolean): Promise<void> {
    this.session?.destroy();
    this.session = null;
    this.show(endingScreen(() => {
      this.viewChapter = 4;
      this.showHome();
    }));
    if (play) await this.story('ending', ENDING, true);
  }
}
