/**
 * Parcours complet de l'appli Android d'Île Lumière sur un vrai Android (émulateur de la CI ou
 * téléphone branché en USB) : installation, démarrage, polices embarquées, pont natif, réglages,
 * dialogue d'arrivée sur l'île, carte des niveaux, présentation du niveau 1, coup joué au doigt
 * sur le plateau, bouton retour (fenêtres, pause en plein niveau, île, titre), arrière-plan
 * (niveau mis en pause), paysage, cadence d'images, « Quitter » au doigt, puis sortie de l'appli.
 *
 * Lancer : npm run mobile:test -- [chemin/vers/app.apk]
 * (APK de debug par défaut : il autorise l'inspection de la WebView par adb)
 */
import { spawn } from 'node:child_process';
import { createWriteStream, mkdirSync, readFileSync } from 'node:fs';
import { back, check, diag, finish, homeAndBack, inForeground, launch, measureFps, MIN_FPS, OUT, rotate, screenPoint, shot, sh, sleep, tapOn, until, VERSION } from './android-kit.mjs';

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

/** Passe les dialogues de l'histoire au doigt (bouton « Passer »). */
async function passerDialogues(page) {
  for (let i = 0; i < 6; i++) {
    await sleep(600);
    if (!(await page.evaluate(() => !!document.querySelector('.dialogue:not(.out) [data-testid=dlg-skip]')))) return;
    await tapOn(page, '.dialogue:not(.out) [data-testid=dlg-skip]');
  }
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

  // Arrivée sur l'île : le dialogue de l'histoire ne se ferme pas au retour (on ne rate pas l'histoire).
  await tapOn(page, '[data-testid=title-play]');
  await until(page, "dialogue d'arrivée sur l'île", () => !!document.querySelector('.dialogue:not(.out)'), 10000);
  await shot('2-dialogue');
  await back();
  await sleep(1200);
  check(await page.evaluate(() => !!document.querySelector('.dialogue:not(.out)')), 'retour sur un dialogue : il reste ouvert');
  await passerDialogues(page);
  check(await until(page, "carte de l'île", () => document.querySelector('#screen')?.dataset.current === 'home' && !document.querySelector('.dialogue:not(.out)'), 10000), "dialogue passé au doigt : carte de l'île");
  await shot('3-ile');

  // Retour sur l'île : écran titre ; « Jouer » ramène sur l'île sans rejouer le dialogue.
  await retourVers(page, "retour sur l'île : écran titre", ecran, 'title');
  await tapOn(page, '[data-testid=title-play]');
  await until(page, "de nouveau sur l'île", ecran, 8000, 'home');
  await passerDialogues(page);

  // Carte des niveaux et présentation du niveau : le retour les referme.
  await ouvrir(page, '[data-testid=open-levels]', 'carte des niveaux au toucher', fenetre, '.levels-card');
  await retourVers(page, 'retour sur la carte des niveaux : elle se ferme', auCalme, 'home');
  await ouvrir(page, '[data-testid=play-next]', 'présentation du niveau 1 au toucher', fenetre, '[data-testid=intro-play]');
  await retourVers(page, 'retour sur la présentation du niveau : elle se ferme', auCalme, 'home');
  await ouvrir(page, '[data-testid=play-next]', 'présentation du niveau 1, de nouveau', fenetre, '[data-testid=intro-play]');
  await tapOn(page, '.modal:not(.out) [data-testid=intro-play]');
  if (!(await until(page, 'niveau 1 ouvert', ecran, 15000, 'play'))) throw new Error("le niveau ne s'est pas ouvert");
  await passerDialogues(page);
  await until(page, 'plateau au repos', () => !document.querySelector('.modal:not(.out)') && !document.querySelector('.dialogue:not(.out)') && !window.__kevphare.busy(), 15000);
  await sleep(800);
  await shot('4-plateau');

  // Un coup joué au doigt : toucher une pièce, puis sa voisine.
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

  const fps = await measureFps(page);
  // TEMPORAIRE : variantes du plateau, pour trouver ce qui coûte (retiré ensuite).
  {
    const info = await page.evaluate(() => ({ natif: document.documentElement.className + ' / ' + document.body.className, filter: getComputedStyle(document.querySelector('.board')).filter, rect: JSON.stringify(document.querySelector('.board').getBoundingClientRect()) }));
    console.log(`      EXP info : ${JSON.stringify(info)}`);
    console.log(`      EXP référence : ${(await measureFps(page)).toFixed(1)}`);
    for (const css of ['will-change: transform', 'image-rendering: pixelated', 'filter: none; box-shadow: none', 'opacity: 0.99', 'contain: strict']) {
      await page.evaluate((c) => document.querySelector('.board').setAttribute('style', document.querySelector('.board').getAttribute('style') + ';' + c), css);
      console.log(`      EXP ${css} : ${(await measureFps(page)).toFixed(1)}`);
      await page.evaluate((c) => document.querySelector('.board').setAttribute('style', document.querySelector('.board').getAttribute('style').replace(';' + c, '')), css);
    }
    await page.evaluate(() => window.__kevphare.loop(false));
    console.log(`      EXP boucle du plateau arrêtée : ${(await measureFps(page)).toFixed(1)}`);
    await page.evaluate(() => window.__kevphare.loop(true));
    for (const kind of ['div', 'img']) {
      await page.evaluate((k) => {
        const b = document.querySelector('.board');
        const r = b.getBoundingClientRect();
        const e = document.createElement(k);
        if (k === 'img') e.src = b.toDataURL();
        else e.style.background = '#2a5560';
        Object.assign(e.style, { position: 'fixed', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', borderRadius: '12px' });
        e.id = 'exp-board';
        b.style.visibility = 'hidden';
        document.body.append(e);
      }, kind);
      console.log(`      EXP plateau remplacé par ${kind} : ${(await measureFps(page)).toFixed(1)}`);
      await page.evaluate(() => { document.getElementById('exp-board').remove(); document.querySelector('.board').style.visibility = ''; });
    }
  }
  if (!check(fps >= MIN_FPS, `cadence en jeu : ${fps.toFixed(0)} images/s (minimum ${MIN_FPS} sur l'émulateur sans carte graphique)`)) {
    // Diagnostic : temps de calcul par image, puis cadence en masquant tour à tour chaque couche.
    const js = await page.evaluate(() => new Promise((res) => {
      const t = [];
      let n = 0;
      const f = () => { const a = performance.now(); queueMicrotask(() => t.push(performance.now() - a)); if (++n < 6) requestAnimationFrame(f); else res({ dpr: devicePixelRatio, w: innerWidth, h: innerHeight, canvas: [...document.querySelectorAll('canvas')].map((c) => `${c.className}:${c.width}x${c.height}`), anims: document.getAnimations().filter((x) => x.playState === 'running').length, plateau: window.__kevphare.drawn() }); };
      requestAnimationFrame(f);
    }));
    console.log(`      diagnostic : ${JSON.stringify(js)}`);
    for (const sel of ['.play-backdrop', '.board', '.hud', '.screen > :not(.play-backdrop):not(.board)']) {
      await page.evaluate((s) => document.querySelectorAll(s).forEach((e) => (e.style.visibility = 'hidden')), sel);
      console.log(`      sans ${sel} : ${(await measureFps(page)).toFixed(1)} images/s`);
      await page.evaluate((s) => document.querySelectorAll(s).forEach((e) => (e.style.visibility = '')), sel);
    }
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
