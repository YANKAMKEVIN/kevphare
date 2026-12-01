/**
 * Parcours complet de l'appli Android d'Île Lumière sur un vrai Android (émulateur de la CI ou
 * téléphone branché en USB) : installation, démarrage, polices embarquées, pont natif, réglages,
 * dialogue d'arrivée sur l'île, carte des niveaux, présentation du niveau 1, coup joué au doigt
 * sur le plateau, bouton retour (fenêtres, pause en plein niveau, île, titre), arrière-plan
 * (niveau mis en pause), paysage, travail du jeu par image, « Quitter » au doigt, puis sortie de l'appli.
 *
 * Lancer : npm run mobile:test -- [chemin/vers/app.apk]
 * (APK de debug par défaut : il autorise l'inspection de la WebView par adb)
 */
import { spawn } from 'node:child_process';
import { createWriteStream, mkdirSync, readFileSync } from 'node:fs';
import { back, check, diag, finish, homeAndBack, inForeground, launch, MAX_WORK_P50, MAX_WORK_P95, measureFps, OUT, rotate, screenPoint, shot, sh, sleep, tapOn, until, VERSION } from './android-kit.mjs';

const APK = process.argv[2] || 'android/app/build/outputs/apk/debug/app-debug.apk';
const ecran = (nom) => document.querySelector('#screen')?.dataset.current === nom;
const fenetre = (sel) => !!document.querySelector(`.modal:not(.out) ${sel}`);
const sansFenetre = () => !document.querySelector('.modal:not(.out)') && !document.querySelector('.dialogue:not(.out)');
/** Écran affiché, sans fenêtre ni dialogue par-dessus (fonction lue dans la page : tout y est). */
const auCalme = (nom) => document.querySelector('#screen')?.dataset.current === nom && !document.querySelector('.modal:not(.out)') && !document.querySelector('.dialogue:not(.out)');
const coups = (page) => page.evaluate(() => document.querySelector('[data-testid=moves]')?.textContent ?? '');

/** Bouton retour, puis attente de l'état attendu. */
async function retourVers(page, libelle, fn, arg = null) {
  await back();
  if (await until(page, libelle, fn, 8000, arg)) check(true, libelle);
  else await diag(libelle);
}

/** Toucher qui ouvre une fenêtre ; recommencé si l'émulateur lent l'a avalé. */
async function ouvrir(page, sel, libelle, fn, arg) {
  for (let essai = 1; essai <= 3; essai++) {
    await tapOn(page, sel);
    if (await page.waitForFunction(fn, arg, { timeout: 5000 }).then(() => true, () => false)) return check(true, libelle);
    console.log(`      essai ${essai} : ${libelle} pas encore là`);
  }
  check(false, libelle);
  await diag(libelle);
}

const PASSER = '.dialogue:not(.out) [data-testid=dlg-skip]';

/** Passe les dialogues de l'histoire au doigt (bouton « Passer »). Après chaque toucher, on
 * attend que le dialogue se ferme : sur l'émulateur lent, un toucher peut être traité en retard,
 * et le bouton disparaître juste avant le toucher suivant (ce n'est pas un échec). */
async function passerDialogues(page) {
  const present = () => page.evaluate((s) => !!document.querySelector(s), PASSER);
  for (let i = 0; i < 6; i++) {
    // Lecture directe d'abord ; sinon un dialogue peut encore s'ouvrir (enchaîné après un écran) :
    // on le guette un moment (sondage à intervalle fixe : les images de l'émulateur sont rares).
    const la = (await present()) || (await page.waitForFunction((s) => !!document.querySelector(s), PASSER, { timeout: 3000, polling: 200 }).then(() => true, () => false));
    if (!la) return;
    await tapOn(page, PASSER, { siPresent: true });
    if (!(await page.waitForFunction((s) => !document.querySelector(s), PASSER, { timeout: 6000, polling: 200 }).then(() => true, () => false))) {
      console.log(`      essai ${i + 1} : le dialogue est encore ouvert`);
    }
  }
}

/** « Jouer » au titre, recommencé (3 fois au plus) tant que l'écran titre est encore là : sur
 * l'émulateur lent, le toucher est parfois avalé. Puis attente de l'état voulu. */
async function jouerDepuisTitre(page, libelle, fn, ms) {
  for (let essai = 1; essai <= 3; essai++) {
    await tapOn(page, '[data-testid=title-play]');
    if (await page.waitForFunction(fn, null, { timeout: 8000, polling: 200 }).then(() => true, () => false)) return true;
    if (!(await page.evaluate(() => document.querySelector('#screen')?.dataset.current === 'title' && !!document.querySelector('[data-testid=title-play]')))) break;
    console.log(`      essai ${essai} : ${libelle} pas encore là, l'écran titre est toujours affiché`);
  }
  return until(page, libelle, fn, ms);
}

// Journal d'Android en continu dans un fichier : il reste lisible même si l'émulateur s'arrête net.
mkdirSync(OUT, { recursive: true });
const journal = createWriteStream(`${OUT}/logcat-continu.txt`);
const logcat = spawn('adb', ['logcat', '-v', 'time'], { stdio: ['ignore', 'pipe', 'ignore'] });
logcat.stdout.pipe(journal);
const finJournal = () => {
  logcat.kill();
  const lignes = readFileSync(`${OUT}/logcat-continu.txt`, 'utf8').split('\n');
  const utiles = lignes.filter((l) => /chromium|WebView|renderer|lowmem|lmkd|kill|crash|SIGSEGV|OOM|ActivityManager|Capacitor|AndroidRuntime|DEBUG|libc/i.test(l));
  console.log(`      journal continu (${lignes.length} lignes), dernières lignes utiles :\n${utiles.slice(-60).map((l) => '      | ' + l.trim()).join('\n')}`);
};

let error = null;
try {
  const t0 = Date.now();
  const page = await launch(APK);
  await until(page, 'le jeu démarre', () => !!window.__kevphare && !!document.querySelector('[data-testid=title-play]'), 60000);
  check(true, `appli ouverte et écran titre affiché en ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  // Charge les polices depuis les fichiers de l'appli (elles ne sont lues qu'à leur premier usage).
  const POLICES = ['Fraunces Variable', 'Nunito Variable'];
  await page.evaluate(() => Promise.all(['800 20px "Fraunces Variable"', '800 20px "Nunito Variable"'].map((f) => document.fonts.load(f))).then(() => document.fonts.ready)).catch(() => {});
  check(await page.evaluate((noms) => noms.every((n) => [...document.fonts].some((f) => f.family.replace(/"/g, '') === n && f.status === 'loaded')), POLICES), 'polices embarquées chargées (hors ligne)');
  check(await page.evaluate(() => window.Capacitor?.isNativePlatform() && document.documentElement.classList.contains('natif')), 'pont natif Capacitor actif');
  check((await sh('logcat -d -s Capacitor/Console:*')).includes(`KEVPHARE natif prêt v${VERSION}`), `plugin App branché (journal : « natif prêt v${VERSION} »)`);
  check(await page.evaluate(() => !navigator.serviceWorker?.controller), "pas de service worker dans l'appli (fichiers déjà embarqués)");
  check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'portrait : aucun débordement horizontal');
  await shot('1-titre');

  // Réglages au doigt ; le retour les referme sans quitter l'appli.
  await ouvrir(page, '[data-testid=title-settings]', 'réglages au toucher', fenetre, '.settings-card');
  await retourVers(page, 'retour sur les réglages : la fenêtre se ferme (on reste au titre)', auCalme, 'title');

  // Premier lancement : « Jouer » ouvre tout de suite le niveau 1, la main fantôme montre le geste.
  await jouerDepuisTitre(page, 'premier lancement : niveau 1 ouvert sans écran intermédiaire', () => document.querySelector('#screen')?.dataset.current === 'play' && !!document.querySelector('[data-testid=coach]'), 15000);
  check(await page.evaluate(() => window.__kevphare.coaching() && !document.querySelector('.modal:not(.out)') && !document.querySelector('.dialogue:not(.out)')), 'premier lancement : main fantôme affichée, aucune fenêtre avant de jouer');
  await shot('2a-premier-niveau');
  // Retour : pause ; « Quitter le niveau » mène à l'île, où l'histoire commence.
  await retourVers(page, 'retour pendant le premier niveau : pause', fenetre, '[data-testid=pause-quit]');
  for (let essai = 1; essai <= 3; essai++) {
    await tapOn(page, '.modal:not(.out) [data-testid=pause-quit]', { siPresent: true });
    if (await page.waitForFunction(() => !!document.querySelector('.dialogue:not(.out)'), null, { timeout: 8000, polling: 200 }).then(() => true, () => false)) break;
    console.log(`      essai ${essai} : le dialogue d'arrivée n'est pas encore là`);
  }
  // Arrivée sur l'île : le dialogue de l'histoire ne se ferme pas au retour (on ne rate pas l'histoire).
  check(await until(page, "dialogue d'arrivée sur l'île", () => !!document.querySelector('.dialogue:not(.out)'), 10000), "« Quitter le niveau » : dialogue d'arrivée sur l'île");
  await shot('2-dialogue');
  await back();
  await sleep(1200);
  check(await page.evaluate(() => !!document.querySelector('.dialogue:not(.out)')), 'retour sur un dialogue : il reste ouvert');
  await passerDialogues(page);
  check(await until(page, "carte de l'île", () => document.querySelector('#screen')?.dataset.current === 'home' && !document.querySelector('.dialogue:not(.out)'), 10000), "dialogue passé au doigt : carte de l'île");
  await shot('3-ile');

  // Retour sur l'île : écran titre ; « Jouer » ramène sur l'île sans rejouer le dialogue.
  await retourVers(page, "retour sur l'île : écran titre", ecran, 'title');
  await jouerDepuisTitre(page, "de nouveau sur l'île", () => document.querySelector('#screen')?.dataset.current === 'home', 8000);
  await passerDialogues(page);

  // Carte des niveaux et présentation du niveau : le retour les referme.
  await ouvrir(page, '[data-testid=open-levels]', 'carte des niveaux au toucher', fenetre, '.levels-card');
  await retourVers(page, 'retour sur la carte des niveaux : elle se ferme', auCalme, 'home');
  await ouvrir(page, '[data-testid=play-next]', 'présentation du niveau 1 au toucher', fenetre, '[data-testid=intro-play]');
  await retourVers(page, 'retour sur la présentation du niveau : elle se ferme', auCalme, 'home');
  await ouvrir(page, '[data-testid=play-next]', 'présentation du niveau 1, de nouveau', fenetre, '[data-testid=intro-play]');
  // « Jouer » : recommencé seulement si la présentation est encore là (toucher avalé par l'émulateur lent).
  for (let essai = 1; essai <= 3; essai++) {
    await tapOn(page, '.modal:not(.out) [data-testid=intro-play]');
    if (await page.waitForFunction(ecran, 'play', { timeout: 8000 }).then(() => true, () => false)) break;
    if (!(await page.evaluate(() => !!document.querySelector('.modal:not(.out) [data-testid=intro-play]')))) break;
    console.log(`      essai ${essai} : le niveau ne s'ouvre pas encore`);
  }
  if (!(await until(page, 'niveau 1 ouvert', ecran, 15000, 'play'))) throw new Error("le niveau ne s'est pas ouvert");
  await passerDialogues(page);
  await until(page, 'plateau au repos', () => !document.querySelector('.modal:not(.out)') && !document.querySelector('.dialogue:not(.out)') && !window.__kevphare.busy(), 15000);
  await sleep(800);
  await shot('4-plateau');

  // Un coup joué au doigt : toucher une pièce, puis sa voisine. Le travail du jeu par image est
  // mesuré pendant toute l'animation du coup (échange, disparition, chutes, effets).
  await page.evaluate(() => window.__kevphare.resetWork());
  const avant = await coups(page);
  const m = await page.evaluate(() => window.__kevphare.validMove());
  if (!m) throw new Error('aucun coup possible sur le plateau');
  const a = await screenPoint(page, m.a.x, m.a.y);
  const b = await screenPoint(page, m.b.x, m.b.y);
  await sh(`input tap ${a.x} ${a.y}`);
  await sleep(250);
  await sh(`input tap ${b.x} ${b.y}`);
  const joue = await until(page, 'coup joué au doigt', (n) => document.querySelector('[data-testid=moves]')?.textContent !== n, 8000, avant);
  if (!check(joue, `coup joué au doigt (coups restants ${avant} → ${await coups(page)})`)) await diag('coup au doigt');
  await until(page, 'plateau au repos', () => !window.__kevphare.busy(), 20000);

  // Perf : le travail du jeu par image est jugé (ce que le jeu maîtrise) ; la cadence, qui mesure
  // surtout l'affichage de l'émulateur sans carte graphique (2 à 15 images/s selon la machine de
  // la CI, même plateau immobile), est donnée pour information.
  const work = await page.evaluate(() => window.__kevphare.work());
  const fps = await measureFps(page);
  console.log(`      cadence en jeu : ${fps.toFixed(1)} images/s (affichage de l'émulateur, pour information)`);
  if (!check(work.frames >= 5 && work.p50 <= MAX_WORK_P50 && work.p95 <= MAX_WORK_P95, `travail du jeu par image pendant le coup : médiane ${work.p50.toFixed(1)} ms (max ${MAX_WORK_P50}), 95 % sous ${work.p95.toFixed(1)} ms (max ${MAX_WORK_P95}), ${work.frames} images`)) {
    const js = await page.evaluate(() => ({ dpr: devicePixelRatio, w: innerWidth, h: innerHeight, canvas: [...document.querySelectorAll('canvas')].map((c) => `${c.className}:${c.width}x${c.height}`), plateau: window.__kevphare.drawn() }));
    console.log(`      diagnostic : ${JSON.stringify(js)}`);
  }

  // Bouton retour en plein niveau : pause (l'appli ne se ferme pas) ; une deuxième fois : on rejoue.
  await retourVers(page, "retour en plein niveau : pause (l'appli ne se ferme pas)", fenetre, '[data-testid=pause-resume]');
  await shot('5-pause');
  await retourVers(page, 'retour sur la pause : le niveau reprend', auCalme, 'play');

  // Arrière-plan (bouton accueil) : le niveau se met en pause, la progression reste enregistrée.
  await homeAndBack();
  await sleep(1500);
  const pause = await page.evaluate(() => !!document.querySelector('.modal:not(.out) [data-testid=pause-resume]'));
  const sauve = await page.evaluate(() => (localStorage.getItem('kevphare.save') || '').length > 20);
  if (!check(pause && sauve, `après un passage en arrière-plan : niveau en pause (${pause}), progression enregistrée (${sauve})`)) await diag('après accueil');

  // Paysage (téléphone tenu à l'horizontale) : la fenêtre de pause tient entière à l'écran.
  await rotate(page, 1);
  const land = await page.evaluate(() => {
    const c = document.querySelector('.modal:not(.out) .modal-card')?.getBoundingClientRect();
    return { w: innerWidth, h: innerHeight, landscape: innerWidth > innerHeight, overflow: document.documentElement.scrollWidth > innerWidth + 1, pause: !!c && c.left >= -1 && c.right <= innerWidth + 1 && c.top >= -1 && c.bottom <= innerHeight + 1 };
  });
  check(land.landscape && !land.overflow && land.pause, `paysage : fenêtre de pause entière à l'écran (${JSON.stringify(land)})`);
  await shot('6-paysage');
  await rotate(page, 0);

  // « Quitter » au doigt : retour sur l'île. Juste après le retour en portrait, le premier toucher
  // peut tomber à côté (écran qui se réajuste) : on vérifie où il a mené et on recommence au besoin.
  await sleep(1500);
  let surIle = false;
  for (let essai = 1; essai <= 3 && !surIle; essai++) {
    if (await page.evaluate(() => !document.querySelector('.modal:not(.out) [data-testid=pause-quit]'))) {
      await back();
      await page.waitForFunction(() => !!document.querySelector('.modal:not(.out) [data-testid=pause-quit]'), null, { timeout: 8000 }).catch(() => {});
    }
    await tapOn(page, '.modal:not(.out) [data-testid=pause-quit]');
    surIle = await page.waitForFunction(() => document.querySelector('#screen')?.dataset.current === 'home', null, { timeout: 6000 }).then(() => true, () => false);
    if (!surIle) console.log(`      essai ${essai} : ${JSON.stringify(await page.evaluate(() => ({ ecran: document.querySelector('#screen')?.dataset.current, fenetre: !!document.querySelector('.modal:not(.out)'), w: innerWidth, h: innerHeight })))}`);
  }
  check(surIle, "« Quitter » au doigt depuis la pause : retour sur l'île");
  await retourVers(page, "retour sur l'île : écran titre", ecran, 'title');
  await sleep(800);
  await back();
  await sleep(2500);
  if (!check(!(await inForeground()), "retour depuis le titre : l'appli se ferme")) await diag('retour au titre');
  logcat.kill();
} catch (e) {
  error = e;
  finJournal();
}
await finish(error);
