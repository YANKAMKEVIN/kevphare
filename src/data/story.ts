/** L'histoire de Kevphare : personnages, chapitres, rénovations et dialogues. */

export type CharacterId = 'maelle' | 'yvon' | 'rosa' | 'tidou' | 'basile' | 'iris';

export interface Character {
  id: CharacterId;
  name: string;
  role: string;
  /** Couleurs du portrait : peau, cheveux, vêtement, accent. */
  look: { skin: string; hair: string; cloth: string; accent: string; hairStyle: 'bun' | 'short' | 'cap' | 'long' | 'bald' | 'bird' };
}

export const CHARACTERS: Record<CharacterId, Character> = {
  maelle: { id: 'maelle', name: 'Maëlle', role: 'La petite-fille du gardien', look: { skin: '#e8b48f', hair: '#3b2418', cloth: '#e0674f', accent: '#ffd27a', hairStyle: 'long' } },
  yvon: { id: 'yvon', name: 'Papi Yvon', role: 'L’ancien gardien du phare', look: { skin: '#d9a07c', hair: '#e9ecef', cloth: '#2f5d7c', accent: '#f2c14e', hairStyle: 'cap' } },
  rosa: { id: 'rosa', name: 'Rosa', role: 'Pêcheuse et marchande', look: { skin: '#8d5a3c', hair: '#1d1410', cloth: '#f2b33d', accent: '#3f8f8a', hairStyle: 'bun' } },
  tidou: { id: 'tidou', name: 'Tidou', role: 'Goéland très curieux', look: { skin: '#f4f1ea', hair: '#9aa6b1', cloth: '#f4a43a', accent: '#2a2a2a', hairStyle: 'bird' } },
  basile: { id: 'basile', name: 'Basile', role: 'Le boulanger du village', look: { skin: '#f0c7a5', hair: '#b5652d', cloth: '#f4ede1', accent: '#c94f3d', hairStyle: 'short' } },
  iris: { id: 'iris', name: 'Iris', role: 'Horlogère et opticienne', look: { skin: '#c68863', hair: '#6b4a8c', cloth: '#4b3a6b', accent: '#9fd8d0', hairStyle: 'bald' } },
};

export interface Line {
  who: CharacterId;
  text: string;
}

export interface Task {
  id: string;
  chapter: number;
  name: string;
  cost: number;
  /** Ce niveau doit être terminé avant de pouvoir lancer la rénovation. */
  requiresLevel?: number;
  /** Clé de l'élément du décor qui passe de « abîmé » à « restauré ». */
  scene: string;
  lines: Line[];
}

export interface Chapter {
  id: number;
  name: string;
  place: string;
  firstLevel: number;
  lastLevel: number;
  intro: Line[];
}

export const CHAPTERS: readonly Chapter[] = [
  {
    id: 1, name: 'Le Quai des Brumes', place: 'quai', firstLevel: 1, lastLevel: 9,
    intro: [
      { who: 'maelle', text: 'L’île aux Lueurs… Je n’étais pas revenue depuis mes sept ans.' },
      { who: 'yvon', text: 'Maëlle ! Ma grande, te voilà enfin. Regarde un peu ce qu’est devenu notre vieux quai.' },
      { who: 'yvon', text: 'Depuis que le phare s’est éteint, les bateaux ne viennent plus. Le village s’est endormi.' },
      { who: 'tidou', text: 'Kriii ! Kriii !' },
      { who: 'yvon', text: 'Ça, c’est Tidou. Il a décidé que tu étais son amie. On ne discute pas avec un goéland.' },
      { who: 'maelle', text: 'Alors c’est décidé : on remet tout en état, pièce par pièce. Et un jour, on rallume le phare.' },
    ],
  },
  {
    id: 2, name: 'La Maison du gardien', place: 'maison', firstLevel: 10, lastLevel: 18,
    intro: [
      { who: 'yvon', text: 'Le quai revit ! Viens, je vais te montrer la maison où j’ai grandi… et où ta mère a grandi aussi.' },
      { who: 'maelle', text: 'Le toit est percé, le jardin a disparu sous les ronces… Elle a besoin de nous.' },
      { who: 'tidou', text: 'Kri ! (Il picore une vieille clé rouillée et la dépose à tes pieds.)' },
    ],
  },
  {
    id: 3, name: 'Le Village des Lueurs', place: 'village', firstLevel: 19, lastLevel: 27,
    intro: [
      { who: 'rosa', text: 'Les gens parlent de toi, tu sais. La petite qui répare tout. Le village a envie d’y croire à nouveau.' },
      { who: 'basile', text: 'Mon four est froid depuis des années. Si tu m’aides, je te promets la meilleure brioche de la côte.' },
      { who: 'maelle', text: 'Une brioche ? Marché conclu !' },
    ],
  },
  {
    id: 4, name: 'Le Phare des Lueurs', place: 'phare', firstLevel: 28, lastLevel: 36,
    intro: [
      { who: 'yvon', text: 'Le voilà. Mon phare. Je n’y suis pas monté depuis la nuit où la lentille s’est fendue.' },
      { who: 'iris', text: 'Une lentille de Fresnel, polie à la main… Je peux la sauver, mais il faudra être patiente.' },
      { who: 'maelle', text: 'Papi, cette fois, on le rallume ensemble.' },
    ],
  },
];

export const TASKS: readonly Task[] = [
  // Chapitre 1
  { id: 'ponton', chapter: 1, name: 'Réparer le ponton', cost: 1, scene: 'ponton', lines: [{ who: 'yvon', text: 'Des planches neuves ! On peut marcher jusqu’au bout sans prendre un bain.' }] },
  { id: 'lanternes', chapter: 1, name: 'Rallumer les lanternes du quai', cost: 2, scene: 'lanternes', lines: [{ who: 'maelle', text: 'Regarde, Papi ! Elles brillent comme avant.' }, { who: 'yvon', text: 'Ta grand-mère les allumait une à une, chaque soir.' }] },
  { id: 'barque', chapter: 1, name: 'Remettre à flot La Mouette', cost: 2, scene: 'barque', lines: [{ who: 'rosa', text: 'Ma vieille barque ! Je pensais ne jamais la revoir flotter. Merci, ma belle.' }] },
  { id: 'etal', chapter: 1, name: 'Rouvrir l’étal de Rosa', cost: 2, scene: 'etal', lines: [{ who: 'rosa', text: 'Poissons frais, coquillages, et les ragots de l’île en prime !' }, { who: 'tidou', text: 'Kriii ! (Tidou vole une sardine.)' }] },
  { id: 'fanions', chapter: 1, name: 'Hisser les fanions', cost: 2, requiresLevel: 9, scene: 'fanions', lines: [{ who: 'yvon', text: 'Le quai est prêt à accueillir les bateaux. Il ne manque plus que la lumière…' }, { who: 'maelle', text: 'Prochaine étape : la maison du gardien.' }] },
  // Chapitre 2
  { id: 'chemin', chapter: 2, name: 'Dégager le chemin', cost: 1, scene: 'chemin', lines: [{ who: 'maelle', text: 'Plus de ronces ! On voit enfin la porte.' }] },
  { id: 'toit', chapter: 2, name: 'Refaire le toit', cost: 2, scene: 'toit', lines: [{ who: 'yvon', text: 'Fini les seaux sous les gouttières. Tidou, descends de là !' }] },
  { id: 'volets', chapter: 2, name: 'Repeindre les volets', cost: 2, scene: 'volets', lines: [{ who: 'maelle', text: 'Bleu lagon, comme dans mes souvenirs.' }] },
  { id: 'potager', chapter: 2, name: 'Planter le potager', cost: 2, scene: 'potager', lines: [{ who: 'yvon', text: 'Des tomates, des fraises et du thym. Ta mère adorait chiper les fraises.' }] },
  { id: 'poele', chapter: 2, name: 'Rallumer le poêle', cost: 2, requiresLevel: 18, scene: 'poele', lines: [{ who: 'yvon', text: 'De la fumée dans la cheminée… La maison respire de nouveau.' }, { who: 'rosa', text: 'On la voit depuis le village, tu sais. Tout le monde en parle.' }] },
  // Chapitre 3
  { id: 'fontaine', chapter: 3, name: 'Faire chanter la fontaine', cost: 1, scene: 'fontaine', lines: [{ who: 'rosa', text: 'L’eau coule ! Les enfants vont adorer.' }] },
  { id: 'boulangerie', chapter: 3, name: 'Rouvrir la boulangerie', cost: 2, scene: 'boulangerie', lines: [{ who: 'basile', text: 'Le four chauffe ! Ta brioche sera prête à l’aube, promis.' }] },
  { id: 'clocher', chapter: 3, name: 'Réparer le clocher', cost: 2, scene: 'clocher', lines: [{ who: 'iris', text: 'J’ai remonté l’horloge. Le village a de nouveau une heure à lui.' }] },
  { id: 'guirlandes', chapter: 3, name: 'Tendre les guirlandes du marché', cost: 2, scene: 'guirlandes', lines: [{ who: 'maelle', text: 'On dirait un soir de fête.' }, { who: 'basile', text: 'Alors faisons-en un !' }] },
  { id: 'fete', chapter: 3, name: 'Préparer la fête du port', cost: 2, requiresLevel: 27, scene: 'fete', lines: [{ who: 'yvon', text: 'Tout le monde est revenu… Il ne reste plus que lui, là-haut sur son rocher.' }, { who: 'iris', text: 'Le phare. Je viens avec vous.' }] },
  // Chapitre 4
  { id: 'porte', chapter: 4, name: 'Forcer la porte du phare', cost: 1, scene: 'porte', lines: [{ who: 'yvon', text: 'Cette porte grinçait déjà quand j’avais ton âge.' }] },
  { id: 'escalier', chapter: 4, name: 'Restaurer l’escalier', cost: 2, scene: 'escalier', lines: [{ who: 'maelle', text: 'Cent douze marches ! Tidou, ce n’est pas juste, toi tu voles.' }] },
  { id: 'lentille', chapter: 4, name: 'Polir la grande lentille', cost: 2, scene: 'lentille', lines: [{ who: 'iris', text: 'Regarde comme elle capte la lumière. Elle est prête.' }] },
  { id: 'mecanisme', chapter: 4, name: 'Remonter le mécanisme', cost: 2, scene: 'mecanisme', lines: [{ who: 'yvon', text: 'Les engrenages tournent. Comme une vieille horloge qui se réveille.' }] },
  { id: 'lumiere', chapter: 4, name: 'Rallumer le phare', cost: 2, requiresLevel: 36, scene: 'lumiere', lines: [{ who: 'yvon', text: 'Maëlle… il brille. Mon phare brille.' }, { who: 'maelle', text: 'Notre phare, Papi.' }] },
];

export const ENDING: Line[] = [
  { who: 'rosa', text: 'Regardez, au large ! Des voiles ! Les bateaux reviennent !' },
  { who: 'basile', text: 'Brioche pour tout le monde, c’est la maison qui offre !' },
  { who: 'iris', text: 'Le faisceau porte à trente milles. Plus personne ne se perdra.' },
  { who: 'yvon', text: 'Tu sais, ma grande… je crois qu’il attendait juste que tu reviennes.' },
  { who: 'maelle', text: 'Je reste, Papi. Quelqu’un doit bien s’occuper du phare.' },
  { who: 'tidou', text: 'KRIIIII !' },
];

export function tasksOf(chapter: number): Task[] {
  return TASKS.filter((t) => t.chapter === chapter);
}

export function chapterOfLevel(levelId: number): Chapter {
  const ch = CHAPTERS.find((c) => levelId >= c.firstLevel && levelId <= c.lastLevel);
  if (!ch) throw new Error(`Niveau hors chapitre : ${levelId}`);
  return ch;
}
