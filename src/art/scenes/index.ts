import { maisonScene } from './maison';
import { phareScene } from './phare';
import { quaiScene } from './quai';
import { villageScene } from './village';

const SCENES: Record<number, () => string> = { 1: quaiScene, 2: maisonScene, 3: villageScene, 4: phareScene };

/** Décor SVG d'un chapitre ; les rénovations faites portent la classe `fait`. */
export function sceneSvg(chapter: number, done: readonly string[]): string {
  const make = SCENES[chapter];
  if (!make) throw new Error(`Décor inconnu : ${chapter}`);
  let svg = make();
  for (const id of done) svg = svg.replace(`class="t" data-task="${id}"`, `class="t fait" data-task="${id}"`);
  return svg;
}
