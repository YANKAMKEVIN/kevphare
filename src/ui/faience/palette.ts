/**
 * Identité « Faïence de bord de mer » : les quatre émaux du jeu et leurs nuances d'ombre.
 * Les mêmes valeurs sont déclarées en variables CSS dans matiere.css (un test vérifie l'accord).
 */
export const FAIENCE = {
  /** Bleu faïence : carreaux peints, plaques de rue, lettrage. */
  bleu: '#1E5AA8',
  /** Émail blanc : le mur de carreaux. */
  email: '#FFFFFF',
  /** Jaune phare : la plaque principale, le faisceau, les étoiles. */
  jaune: '#F6C431',
  /** Rouge bouée : alertes et bandes du phare. */
  rouge: '#D5372E',
} as const;

/** Nuances dérivées : tranche des carreaux, encre des textes, joints. */
export const NUANCES = {
  bleuFonce: '#123E7A',
  jauneFonce: '#C99508',
  rougeFonce: '#9E231C',
  encre: '#14335F',
  gris: '#4A6285',
  lait: '#EEF4FB',
  joint: '#C5D3E5',
  eteint: '#E4ECF6',
  encreEteinte: '#3A5378',
  bleuPale: '#DCE8F8',
} as const;

/** Couples texte / fond employés par l'habillage : tous doivent rester lisibles (AA). */
export const COUPLES: readonly { nom: string; texte: string; fond: string }[] = [
  { nom: 'plaque de rue', texte: FAIENCE.email, fond: FAIENCE.bleu },
  { nom: 'petite ligne de plaque', texte: NUANCES.bleuPale, fond: FAIENCE.bleu },
  { nom: 'plaque principale', texte: NUANCES.bleuFonce, fond: FAIENCE.jaune },
  { nom: 'carreau blanc', texte: NUANCES.bleuFonce, fond: FAIENCE.email },
  { nom: 'carreau blanc, reflet', texte: NUANCES.bleuFonce, fond: NUANCES.lait },
  { nom: 'texte courant', texte: NUANCES.encre, fond: FAIENCE.email },
  { nom: 'texte secondaire', texte: NUANCES.gris, fond: NUANCES.lait },
  { nom: 'plaque bouée', texte: FAIENCE.email, fond: FAIENCE.rouge },
  { nom: 'carreau éteint', texte: NUANCES.encreEteinte, fond: NUANCES.eteint },
  { nom: 'alerte sur blanc', texte: FAIENCE.rouge, fond: FAIENCE.email },
];

/** Le verbe du jeu : on n'y « joue » pas, on y allume le feu du phare. */
export const VERBE = { premier: 'Allumer', reprise: 'Rallumer' } as const;
