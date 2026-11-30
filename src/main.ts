import '@fontsource-variable/fraunces/opsz.css';
import '@fontsource-variable/nunito';
import './ui/styles.css';
import { App } from './app/app';
import { installDebug } from './app/debug';
import { initNatif } from './native/natif';
import { annulerFenetre, fenetreOuverte } from './ui/focus';

const params = new URLSearchParams(window.location.search);
const seedParam = params.get('seed');
const app = new App(document.getElementById('app') as HTMLElement, {
  fast: params.has('fast'),
  seed: seedParam !== null && /^\d+$/.test(seedParam) ? Number(seedParam) : null,
  reset: params.has('reset'),
});
installDebug(app);
app.start();

// Appli Android : bouton retour (voir src/native/retour.ts) et passage en arrière-plan.
initNatif({
  // Île inerte (rénovation en train d'apparaître, son dialogue arrive) : comme une fenêtre bloquée.
  etatRetour: () => ({ fenetre: fenetreOuverte() ?? (document.getElementById('screen')?.inert ? 'bloquee' : null), ecran: app.screenName, enJeu: app.session?.canPause ?? false }),
  retour: (a) => {
    if (a === 'fermer') annulerFenetre();
    else if (a === 'pause') app.session?.requestPause();
    else if (a === 'titre') app.showTitle();
    else if (a === 'ile') app.showHome();
  },
  // La WebView ne prévient pas toujours la page (visibilitychange) : pause et son coupé ici aussi.
  veille: (cache) => app.sleep(cache),
});
