import type { Board } from '../core/board';
import type { Pos } from '../core/types';

/**
 * Jouer au clavier : un curseur se déplace aux flèches ; Entrée ou Espace prend la pièce sous
 * le curseur, puis une flèche (ou Entrée sur une voisine) l'échange. Échap lâche la pièce,
 * ou ouvre la pause si aucune n'est prise ; P ouvre aussi la pause.
 * La logique est pure (testée sans navigateur) ; `attachKeyboard` la branche sur le canvas.
 */

export type KeyIntent = { kind: 'move'; dx: number; dy: number } | { kind: 'select' } | { kind: 'cancel' } | { kind: 'pause' };

const MOVES: Record<string, readonly [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

/** Intention d'une touche (null : touche ignorée, laissée au navigateur). */
export function keyIntent(key: string): KeyIntent | null {
  const d = MOVES[key];
  if (d) return { kind: 'move', dx: d[0], dy: d[1] };
  if (key === 'Enter' || key === ' ') return { kind: 'select' };
  if (key === 'Escape') return { kind: 'cancel' };
  if (key === 'p' || key === 'P') return { kind: 'pause' };
  return null;
}

const playable = (b: Board, x: number, y: number): boolean => {
  const c = b.at(x, y);
  return !!c && !c.void;
};

/** Case jouable la plus proche dans une direction (les trous de la grille sont sautés) ; sinon la case actuelle. */
export function stepCursor(b: Board, from: Pos, dx: number, dy: number): Pos {
  for (let x = from.x + dx, y = from.y + dy; x >= 0 && y >= 0 && x < b.w && y < b.h; x += dx, y += dy) {
    if (playable(b, x, y)) return { x, y };
  }
  return from;
}

/** Case de départ du curseur : la case jouable la plus proche du centre. */
export function startCursor(b: Board): Pos {
  const cx = (b.w - 1) / 2;
  const cy = (b.h - 1) / 2;
  let best: Pos = { x: 0, y: 0 };
  let bestD = Infinity;
  for (let y = 0; y < b.h; y++) {
    for (let x = 0; x < b.w; x++) {
      const d = Math.abs(x - cx) + Math.abs(y - cy);
      if (playable(b, x, y) && d < bestD) {
        best = { x, y };
        bestD = d;
      }
    }
  }
  return best;
}

export interface KeyState {
  cursor: Pos;
  selected: Pos | null;
}

export type KeyEffect = { swap: [Pos, Pos] } | { pause: true } | null;

const adjacent = (a: Pos, b: Pos): boolean => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1;

/** Applique une intention à l'état du curseur (modifié en place) ; rend l'effet à produire. */
export function applyKey(b: Board, st: KeyState, intent: KeyIntent): KeyEffect {
  switch (intent.kind) {
    case 'move': {
      const sel = st.selected;
      if (sel) {
        const to = { x: sel.x + intent.dx, y: sel.y + intent.dy };
        if (!playable(b, to.x, to.y)) return null;
        st.selected = null;
        st.cursor = to;
        return { swap: [sel, to] };
      }
      st.cursor = stepCursor(b, st.cursor, intent.dx, intent.dy);
      return null;
    }
    case 'select': {
      const sel = st.selected;
      if (sel && adjacent(sel, st.cursor)) {
        st.selected = null;
        return { swap: [sel, st.cursor] };
      }
      st.selected = sel && sel.x === st.cursor.x && sel.y === st.cursor.y ? null : { ...st.cursor };
      return null;
    }
    case 'cancel':
      if (st.selected) {
        st.selected = null;
        return null;
      }
      return { pause: true };
    case 'pause':
      return { pause: true };
  }
}

/** Ce que le clavier pilote sur le plateau affiché. */
export interface KeyTarget {
  readonly canvas: HTMLCanvasElement;
  readonly board: Board;
  cursor: Pos | null;
  selected: Pos | null;
}

/** Branche le clavier sur le canvas du plateau (qui doit pouvoir recevoir le focus). */
export function attachKeyboard(view: KeyTarget, onSwap: (a: Pos, b: Pos) => void, onPause: () => void, onActivity: () => void): () => void {
  const cv = view.canvas;
  let last: Pos | null = null;
  const show = () => {
    view.cursor = last ?? startCursor(view.board);
  };
  const key = (e: KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const intent = keyIntent(e.key);
    if (!intent) return;
    e.preventDefault();
    onActivity();
    if (!view.cursor) {
      show();
      if (intent.kind === 'move' || intent.kind === 'select') return;
    }
    const st: KeyState = { cursor: view.cursor ?? startCursor(view.board), selected: view.selected };
    const fx = applyKey(view.board, st, intent);
    view.cursor = last = st.cursor;
    view.selected = st.selected;
    if (fx && 'swap' in fx) onSwap(fx.swap[0], fx.swap[1]);
    else if (fx) onPause();
  };
  // Le curseur n'apparaît que pour le clavier : un focus donné après un clic ou un toucher ne l'affiche pas.
  const focus = () => {
    if (cv.matches(':focus-visible')) show();
  };
  const hide = () => {
    view.cursor = null;
  };
  cv.addEventListener('keydown', key);
  cv.addEventListener('focus', focus);
  cv.addEventListener('blur', hide);
  cv.addEventListener('pointerdown', hide);
  return () => {
    cv.removeEventListener('keydown', key);
    cv.removeEventListener('focus', focus);
    cv.removeEventListener('blur', hide);
    cv.removeEventListener('pointerdown', hide);
  };
}
