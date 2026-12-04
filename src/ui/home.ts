import { sceneLayers } from '../art/images';
import { sceneSvg } from '../art/scenes';
import { CHAPTERS, type Task, tasksOf } from '../data/story';
import { currentChapter, isChapterReached, nextLevel, starsAvailable, type TaskState, taskState } from '../meta/progress';
import type { SaveData } from '../save/schema';
import { h } from './dom';
import { feu, VERBE } from './faience';

export interface HomeActions {
  play: (level: number) => void;
  restore: (task: Task) => void;
  levels: () => void;
  settings: () => void;
  ending: () => void;
}

const STATE_LABEL: Record<TaskState, string> = {
  done: 'Restauré',
  ready: 'Restaurer',
  needStars: 'Étoiles',
  needLevel: 'Niveau',
  locked: 'Plus tard',
};

/** L'île : décor du quartier en cours, rénovations, et bouton du prochain niveau. */
export function homeScreen(save: SaveData, viewChapter: number | null, actions: HomeActions, onView: (ch: number) => void): HTMLElement {
  const cur = currentChapter(save);
  const chapterId = viewChapter ?? cur.id;
  const chapter = CHAPTERS.find((c) => c.id === chapterId) ?? cur;
  const stars = starsAvailable(save);
  const next = nextLevel(save);
  const finished = tasksOf(4).every((t) => save.tasks.includes(t.id));

  const chapterTasks = tasksOf(chapter.id);
  const progress = chapterTasks.filter((t) => save.tasks.includes(t.id)).length / chapterTasks.length;
  const scene = h('div', { class: 'scene-wrap', html: sceneSvg(chapter.id, save.tasks) });
  scene.append(...sceneLayers(chapter.id, progress));
  const tabs = h(
    'nav',
    { class: 'chapter-tabs', 'aria-label': 'Quartiers' },
    ...CHAPTERS.map((c) =>
      h(
        'button',
        {
          type: 'button',
          class: `tab${c.id === chapter.id ? ' on' : ''}`,
          disabled: !isChapterReached(save, c.id),
          'aria-label': c.name,
          'data-testid': `tab-${c.id}`,
          onclick: () => onView(c.id),
        },
        String(c.id),
      ),
    ),
  );

  const tasks = tasksOf(chapter.id).map((t) => {
    const st = taskState(save, t);
    const detail = st === 'needLevel' ? `Termine le niveau ${t.requiresLevel}` : st === 'locked' ? 'Après la rénovation précédente' : st === 'needStars' ? `Il te faut ${t.cost} ★` : '';
    return h(
      'li',
      { class: `task ${st}`, 'data-task': t.id },
      h('div', { class: 'task-txt' }, h('b', {}, t.name), detail ? h('small', {}, detail) : ''),
      h(
        'button',
        { type: 'button', class: 'task-btn', disabled: st !== 'ready', 'data-testid': `task-${t.id}`, onclick: () => actions.restore(t) },
        st === 'done' ? '✓' : st === 'ready' || st === 'needStars' ? `${STATE_LABEL[st]} ${t.cost}★` : STATE_LABEL[st],
      ),
    );
  });

  let cta: HTMLElement;
  if (finished) cta = h('button', { type: 'button', class: 'btn primary big', 'data-testid': 'see-ending', onclick: actions.ending }, 'Revoir la fin');
  else if (next) cta = h('button', { type: 'button', class: 'btn primary big pulse', 'data-testid': 'play-next', onclick: () => actions.play(next) }, feu(), h('span', {}, VERBE.premier), h('b', {}, `Niveau ${next}`));
  else cta = h('p', { class: 'cta-hint', 'data-testid': 'cta-hint' }, 'Restaure le quartier pour ouvrir la suite de l’aventure.');

  return h(
    'section',
    { class: 'screen home', 'data-screen': 'home' },
    h(
      'header',
      { class: 'topbar' },
      h('div', { class: 'stars-pill', 'data-testid': 'stars' }, h('span', { class: 'star-ico' }, '★'), h('b', {}, String(stars))),
      h('div', { class: 'place' }, h('small', {}, `Quartier ${chapter.id}`), h('b', {}, chapter.name)),
      h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Réglages', 'data-testid': 'open-settings', onclick: actions.settings }, '⚙'),
    ),
    h('div', { class: 'scene-card' }, scene, tabs),
    h('div', { class: 'panel' }, h('h2', {}, 'Rénovations'), h('ul', { class: 'tasks' }, ...tasks)),
    h('footer', { class: 'home-actions' }, h('button', { type: 'button', class: 'btn ghost', 'data-testid': 'open-levels', onclick: actions.levels }, 'Niveaux'), cta),
  );
}

/** Joue l'apparition d'un élément restauré dans le décor. */
export function revealTask(root: HTMLElement, taskId: string): void {
  const g = root.querySelector(`.t[data-task="${taskId}"]`);
  if (!g) return;
  g.classList.add('fait', 'reveal');
  const wrap = root.querySelector('.scene-wrap');
  if (!wrap) return;
  for (const img of wrap.querySelectorAll<HTMLElement>('.paint')) {
    const target = { filter: img.style.filter, opacity: img.style.opacity };
    if (img.classList.contains('paint-neuf')) img.style.opacity = '0';
    else img.style.filter = 'saturate(.4) brightness(.7)';
    requestAnimationFrame(() => requestAnimationFrame(() => Object.assign(img.style, target)));
  }
  for (let i = 0; i < 18; i++) {
    const s = h('i', { class: 'spark', style: `left:${10 + Math.random() * 80}%;top:${15 + Math.random() * 70}%;animation-delay:${Math.random() * 0.5}s` });
    wrap.append(s);
    window.setTimeout(() => s.remove(), 1600);
  }
}
