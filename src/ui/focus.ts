/**
 * Focus clavier des fenêtres et dialogues : tant qu'une fenêtre est ouverte, l'écran derrière
 * est rendu inerte (ni Tab, ni clic, ni lecteur d'écran n'y accèdent), le focus entre dans la
 * fenêtre, Échap déclenche son action d'annulation, et le focus revient où il était à la fermeture.
 */

interface Hold {
  el: HTMLElement;
  prev: Element | null;
}

const stack: Hold[] = [];

/** Une fenêtre ou un dialogue retient-il le focus ? */
export function holdingFocus(): boolean {
  return stack.length > 0;
}

function screenEl(): HTMLElement | null {
  return document.getElementById('screen');
}

/** Rend inerte tout ce qui n'est pas la fenêtre du dessus (ou rien s'il n'y en a plus). */
function refresh(): void {
  const top = stack[stack.length - 1]?.el ?? null;
  const screen = screenEl();
  const others = top?.parentElement ? [...top.parentElement.children] : [...(document.getElementById('overlay')?.children ?? [])];
  const targets = screen ? [screen, ...others] : others;
  for (const t of targets) t.toggleAttribute('inert', top !== null && t !== top);
}

const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Donne le focus au premier élément utile de l'écran (élément marqué, bouton principal, sinon premier bouton). */
export function focusScreen(root: ParentNode | null = screenEl()): void {
  if (!root) return;
  const el = root.querySelector<HTMLElement>('[data-autofocus]') ?? root.querySelector<HTMLElement>('.btn.primary:not([disabled])') ?? root.querySelector<HTMLElement>(FOCUSABLE);
  el?.focus({ preventScroll: true });
}

/**
 * Retient le focus dans `el` jusqu'à l'appel de la fonction rendue.
 * `initial` : élément qui reçoit le focus (sinon le bouton principal de la fenêtre).
 */
export function holdFocus(el: HTMLElement, opts: { onEscape?: () => void; initial?: HTMLElement | null } = {}): () => void {
  const hold: Hold = { el, prev: document.activeElement };
  stack.push(hold);
  refresh();
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'Escape' || !opts.onEscape) return;
    e.preventDefault();
    e.stopPropagation();
    opts.onEscape();
  };
  el.addEventListener('keydown', onKey);
  const first = opts.initial ?? el.querySelector<HTMLElement>('.btn.primary') ?? el.querySelector<HTMLElement>(FOCUSABLE);
  first?.focus({ preventScroll: true });
  let released = false;
  return () => {
    if (released) return;
    released = true;
    el.removeEventListener('keydown', onKey);
    const i = stack.indexOf(hold);
    if (i >= 0) stack.splice(i, 1);
    refresh();
    if (stack.length) return;
    const prev = hold.prev as HTMLElement | null;
    if (prev && prev !== document.body && prev.isConnected && !prev.closest('[inert]') && typeof prev.focus === 'function') prev.focus({ preventScroll: true });
    else focusScreen();
  };
}
