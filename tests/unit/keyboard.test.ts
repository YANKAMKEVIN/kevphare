import { describe, expect, it } from 'vitest';
import type { Pos } from '../../src/core/types';
import { applyKey, attachKeyboard, keyIntent, type KeyState, startCursor, stepCursor } from '../../src/render/keyboard';
import { fromRows } from './helpers';

const grid = () =>
  fromRows([
    '0 1 2 3 4', //
    '1 # # 4 0',
    '2 3 4 0 1',
  ]);

describe('clavier : intentions', () => {
  it('flèches, Entrée, Espace, Échap et P', () => {
    expect(keyIntent('ArrowLeft')).toEqual({ kind: 'move', dx: -1, dy: 0 });
    expect(keyIntent('ArrowRight')).toEqual({ kind: 'move', dx: 1, dy: 0 });
    expect(keyIntent('ArrowUp')).toEqual({ kind: 'move', dx: 0, dy: -1 });
    expect(keyIntent('ArrowDown')).toEqual({ kind: 'move', dx: 0, dy: 1 });
    expect(keyIntent('Enter')).toEqual({ kind: 'select' });
    expect(keyIntent(' ')).toEqual({ kind: 'select' });
    expect(keyIntent('Escape')).toEqual({ kind: 'cancel' });
    expect(keyIntent('p')).toEqual({ kind: 'pause' });
    expect(keyIntent('P')).toEqual({ kind: 'pause' });
  });
  it('les autres touches restent au navigateur (Tab, lettres)', () => {
    expect(keyIntent('Tab')).toBeNull();
    expect(keyIntent('a')).toBeNull();
  });
});

describe('clavier : curseur', () => {
  it('démarre sur la case jouable la plus proche du centre (la première à égalité)', () => {
    expect(startCursor(grid())).toEqual({ x: 2, y: 0 });
    expect(startCursor(fromRows(['0 1 2', '3 4 5', '0 1 2']))).toEqual({ x: 1, y: 1 });
  });
  it('saute les trous et reste en place au bord', () => {
    const b = grid();
    expect(stepCursor(b, { x: 0, y: 1 }, 1, 0)).toEqual({ x: 3, y: 1 });
    expect(stepCursor(b, { x: 1, y: 0 }, 0, 1)).toEqual({ x: 1, y: 2 });
    expect(stepCursor(b, { x: 0, y: 0 }, -1, 0)).toEqual({ x: 0, y: 0 });
    expect(stepCursor(b, { x: 4, y: 2 }, 0, 1)).toEqual({ x: 4, y: 2 });
  });
});

describe('clavier : prendre et échanger', () => {
  const st = (cursor: Pos, selected: Pos | null = null): KeyState => ({ cursor, selected });

  it('Entrée prend la pièce, une flèche l’échange avec sa voisine et le curseur la suit', () => {
    const b = grid();
    const s = st({ x: 2, y: 2 });
    expect(applyKey(b, s, { kind: 'select' })).toBeNull();
    expect(s.selected).toEqual({ x: 2, y: 2 });
    expect(applyKey(b, s, { kind: 'move', dx: 1, dy: 0 })).toEqual({ swap: [{ x: 2, y: 2 }, { x: 3, y: 2 }] });
    expect(s.selected).toBeNull();
    expect(s.cursor).toEqual({ x: 3, y: 2 });
  });
  it('pas d’échange vers un trou ou hors de la grille : la pièce reste prise', () => {
    const b = grid();
    const s = st({ x: 2, y: 2 }, { x: 2, y: 2 });
    expect(applyKey(b, s, { kind: 'move', dx: 0, dy: -1 })).toBeNull();
    expect(applyKey(b, s, { kind: 'move', dx: 0, dy: 1 })).toBeNull();
    expect(s.selected).toEqual({ x: 2, y: 2 });
  });
  it('Entrée sur la même pièce la lâche ; sur une voisine, échange ; plus loin, prend l’autre', () => {
    const b = grid();
    const s = st({ x: 0, y: 0 }, { x: 0, y: 0 });
    applyKey(b, s, { kind: 'select' });
    expect(s.selected).toBeNull();
    s.selected = { x: 0, y: 0 };
    s.cursor = { x: 1, y: 0 };
    expect(applyKey(b, s, { kind: 'select' })).toEqual({ swap: [{ x: 0, y: 0 }, { x: 1, y: 0 }] });
    s.selected = { x: 0, y: 0 };
    s.cursor = { x: 4, y: 2 };
    expect(applyKey(b, s, { kind: 'select' })).toBeNull();
    expect(s.selected).toEqual({ x: 4, y: 2 });
  });
  it('Échap lâche la pièce, puis ouvre la pause ; P ouvre la pause', () => {
    const b = grid();
    const s = st({ x: 0, y: 0 }, { x: 0, y: 0 });
    expect(applyKey(b, s, { kind: 'cancel' })).toBeNull();
    expect(s.selected).toBeNull();
    expect(applyKey(b, s, { kind: 'cancel' })).toEqual({ pause: true });
    expect(applyKey(b, s, { kind: 'pause' })).toEqual({ pause: true });
  });
});

/** Faux canvas : un EventTarget qui sait dire s'il a un focus « clavier ». */
function fakeCanvas(focusVisible: boolean) {
  const t = new EventTarget() as EventTarget & { matches: (s: string) => boolean };
  t.matches = () => focusVisible;
  return t as unknown as HTMLCanvasElement;
}

function key(cv: HTMLCanvasElement, k: string, mods: Partial<{ ctrlKey: boolean }> = {}): Event {
  const e = Object.assign(new Event('keydown', { cancelable: true }), { key: k, altKey: false, ctrlKey: false, metaKey: false, ...mods });
  cv.dispatchEvent(e);
  return e;
}

describe('clavier branché sur le plateau', () => {
  const setup = (focusVisible = true) => {
    const view = { canvas: fakeCanvas(focusVisible), board: grid(), cursor: null as Pos | null, selected: null as Pos | null };
    const swaps: [Pos, Pos][] = [];
    let pauses = 0;
    let activity = 0;
    const detach = attachKeyboard(
      view,
      (a, b) => swaps.push([a, b]),
      () => pauses++,
      () => activity++,
    );
    return { view, swaps, pauses: () => pauses, activity: () => activity, detach };
  };

  it('le premier appui montre le curseur sans rien jouer, les suivants jouent', () => {
    const t = setup();
    const e = key(t.view.canvas, 'ArrowRight');
    expect(e.defaultPrevented).toBe(true);
    expect(t.view.cursor).toEqual({ x: 2, y: 0 });
    key(t.view.canvas, 'ArrowRight');
    expect(t.view.cursor).toEqual({ x: 3, y: 0 });
    key(t.view.canvas, 'Enter');
    expect(t.view.selected).toEqual({ x: 3, y: 0 });
    key(t.view.canvas, 'ArrowDown');
    expect(t.swaps).toEqual([[{ x: 3, y: 0 }, { x: 3, y: 1 }]]);
    expect(t.view.selected).toBeNull();
    expect(t.activity()).toBe(4);
  });
  it('Échap sans pièce prise ouvre la pause, même avant tout curseur', () => {
    const t = setup();
    key(t.view.canvas, 'Escape');
    expect(t.pauses()).toBe(1);
    expect(t.view.cursor).not.toBeNull();
  });
  it('touches ignorées : Tab, et les raccourcis du navigateur (Ctrl+flèche)', () => {
    const t = setup();
    expect(key(t.view.canvas, 'Tab').defaultPrevented).toBe(false);
    expect(key(t.view.canvas, 'ArrowLeft', { ctrlKey: true }).defaultPrevented).toBe(false);
    expect(t.view.cursor).toBeNull();
  });
  it('focus clavier : curseur visible ; focus après un clic, perte du focus ou toucher : pas de curseur', () => {
    const t = setup(true);
    t.view.canvas.dispatchEvent(new Event('focus'));
    expect(t.view.cursor).toEqual({ x: 2, y: 0 });
    t.view.canvas.dispatchEvent(new Event('pointerdown'));
    expect(t.view.cursor).toBeNull();
    t.view.canvas.dispatchEvent(new Event('focus'));
    t.view.canvas.dispatchEvent(new Event('blur'));
    expect(t.view.cursor).toBeNull();
    const m = setup(false);
    m.view.canvas.dispatchEvent(new Event('focus'));
    expect(m.view.cursor).toBeNull();
  });
  it('détaché, le plateau n’écoute plus le clavier', () => {
    const t = setup();
    t.detach();
    key(t.view.canvas, 'ArrowRight');
    key(t.view.canvas, 'Escape');
    expect(t.view.cursor).toBeNull();
    expect(t.pauses()).toBe(0);
  });
});
