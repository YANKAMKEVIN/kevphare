/** Ce que fait le bouton retour d'Android, selon l'écran (logique pure, testée). */
export type ActionRetour = 'quitter' | 'fermer' | 'pause' | 'titre' | 'ile' | 'rien';

export interface EtatRetour {
  /** Fenêtre du dessus : fermable (Échap la ferme), bloquée (dialogue, résultat) ou aucune. */
  fenetre: 'fermable' | 'bloquee' | null;
  /** Écran affiché : title, home, play ou ending. */
  ecran: string;
  /** Un niveau est en cours (ni gagné ni perdu) : le retour ouvre la pause. */
  enJeu: boolean;
}

export function actionRetour(e: EtatRetour): ActionRetour {
  if (e.fenetre === 'fermable') return 'fermer';
  if (e.fenetre === 'bloquee') return 'rien';
  if (e.ecran === 'play') return e.enJeu ? 'pause' : 'rien';
  if (e.ecran === 'home') return 'titre';
  if (e.ecran === 'ending') return 'ile';
  if (e.ecran === 'title') return 'quitter';
  return 'rien';
}
