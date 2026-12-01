/** Titres de la fenêtre de victoire : ils varient avec les étoiles, le niveau et l'essai. */

const TITLES: Record<1 | 2 | 3, readonly string[]> = {
  1: ['Réussi !', 'Cap tenu !'],
  2: ['Bravo !', 'Bien joué !', 'Belle marée !'],
  3: ['Lumineux !', 'Éblouissant !', 'Quel éclat !'],
};

/** Tous les titres de victoire (tests : il en faut au moins six). */
export const VICTORY_TITLES: readonly string[] = [...TITLES[1], ...TITLES[2], ...TITLES[3]];

/** Titre de la fenêtre de victoire : dépend des étoiles, et change d'un niveau et d'un essai à l'autre. */
export function victoryTitle(stars: number, level: number, attempt: number): string {
  const list = TITLES[stars >= 3 ? 3 : stars === 2 ? 2 : 1];
  return list[Math.abs(level + attempt) % list.length] as string;
}
