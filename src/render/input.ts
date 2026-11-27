import type { Pos } from '../core/types';
import type { BoardView } from './boardView';

/** Glisser une pièce, ou toucher une pièce puis sa voisine. */
export function attachInput(view: BoardView, onSwap: (a: Pos, b: Pos) => void, onActivity: () => void): () => void {
  const cv = view.canvas;
  let start: { pos: Pos; x: number; y: number; id: number } | null = null;

  const down = (e: PointerEvent) => {
    onActivity();
    const pos = view.cellAt(e.clientX, e.clientY);
    if (!pos) return;
    e.preventDefault();
    if (view.selected && Math.abs(view.selected.x - pos.x) + Math.abs(view.selected.y - pos.y) === 1) {
      const a = view.selected;
      view.selected = null;
      onSwap(a, pos);
      return;
    }
    view.selected = pos;
    start = { pos, x: e.clientX, y: e.clientY, id: e.pointerId };
    cv.setPointerCapture?.(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    if (!start || e.pointerId !== start.id) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    const th = view.cell * 0.32;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < th) return;
    const a = start.pos;
    const b = Math.abs(dx) > Math.abs(dy) ? { x: a.x + Math.sign(dx), y: a.y } : { x: a.x, y: a.y + Math.sign(dy) };
    start = null;
    view.selected = null;
    onSwap(a, b);
  };
  const up = () => {
    start = null;
  };
  cv.addEventListener('pointerdown', down);
  cv.addEventListener('pointermove', move);
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
  return () => {
    cv.removeEventListener('pointerdown', down);
    cv.removeEventListener('pointermove', move);
    cv.removeEventListener('pointerup', up);
    cv.removeEventListener('pointercancel', up);
  };
}
