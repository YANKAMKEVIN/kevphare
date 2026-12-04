# Île Lumière

**Rallume le phare d'Île Lumière.** Un jeu de match-3 narratif original, pensé d'abord pour le téléphone.

![Les quatre quartiers restaurés](docs/quartiers.jpg)

Maëlle revient sur l'île de son enfance : depuis que le vieux phare s'est éteint, les bateaux ne viennent plus et le village s'est endormi. Aligne coquillages, étoiles de mer, algues, gouttes, nacres et perles pour gagner des étoiles, puis dépense-les pour restaurer l'île quartier par quartier, jusqu'à rallumer le phare.

## Le jeu

- **36 niveaux** répartis en 4 quartiers : le Quai des Brumes, la Maison du gardien, le Village des Lueurs, le Phare des Lueurs.
- **20 rénovations** qui transforment le décor sous tes yeux, avec leurs scènes de dialogue.
- **6 personnages** : Maëlle, Papi Yvon, Rosa, Basile, Iris… et Tidou le goéland.
- **Objets spéciaux** : 4 en ligne → Fusée (ligne ou colonne), L ou T → Bombe (3×3), 5 en ligne → Phare (efface une couleur).
- **Combinaisons** : Fusée + Fusée (croix), Fusée + Bombe (3 lignes et 3 colonnes), Bombe + Bombe (5×5), Phare + objet (toute une couleur transformée), Phare + Phare (tout le plateau).
- **Obstacles** : sable (1 ou 2 couches), caisses (1 ou 2 coups), filets.
- **Feu d'artifice final** : chaque coup restant devient une fusée qui rapporte des points. Il tient en moins de deux secondes, et un toucher l'abrège.
- **On joue tout de suite** : au premier lancement, « Allumer » ouvre directement le niveau 1. Une main fantôme refait le geste sur un coup éclairé, le reste s'assombrit. L'histoire et l'île arrivent après ce premier niveau.
- **Victoire qui parle** : huit titres selon les étoiles, une phrase qui nomme la performance (« Objectifs atteints avec 9 coups d'avance »), le score qui défile, puis la prochaine rénovation et ce qu'il manque pour l'obtenir.
- **Identité « Faïence de bord de mer »** : l'interface est un mur de carreaux bleus et blancs (joints, reflets d'émail), les titres sont des plaques de rue émaillées en Lilita One, les boutons des plaques et des carreaux, et le faisceau du phare balaie lentement le menu. On n'y « joue » pas : on **allume**. Tout l'habillage vit dans `src/ui/faience/`.
- **Illustrations peintes** façon papier découpé (décors abîmés puis restaurés, portraits), générées pour le jeu dans `art/` puis optimisées (~2 Mo au total, chargées à la demande), avec un repli entièrement dessiné par le code si une image manque.
- Musique et sons **synthétisés en direct** (aucun fichier audio), mouvements réduits, jeu au doigt (glisser ou toucher-toucher) et à la souris.
- **Jouable entièrement au clavier** : flèches pour déplacer le curseur sur le plateau, Entrée ou Espace pour prendre une pièce puis une flèche pour l'échanger, Échap ou P pour la pause ; dialogues lus à l'Entrée, fenêtres qui gardent le focus et se ferment à Échap.
- **Téléphone couché** : titre, île, plateau et fenêtres réorganisés pour 360 px de haut (les fenêtres trop hautes défilent).

## Appli Android

APK installable (Capacitor), plein écran, icône (le phare restauré, allumé) et écran de démarrage tirés des illustrations du jeu. L’APK se télécharge depuis le téléphone : <https://github.com/yankamkevin/kevphare/releases/latest/download/kevphare.apk> (l’ouvrir, puis autoriser l’installation).

- Bouton retour : il ferme la fenêtre ouverte (comme Échap), met le niveau en pause (une deuxième fois, on rejoue), ramène de l’île à l’écran titre et ne quitte l’appli que depuis le titre. Il ne ferme pas les dialogues de l’histoire (bouton « Passer »).
- Quand l’appli passe derrière, le niveau se met en pause et le son se coupe ; la progression est enregistrée à chaque étape.
- Tout est embarqué, polices comprises : l’appli marche hors ligne.

La CI (`.github/workflows/android.yml`) construit l’APK, le fait jouer au doigt sur un émulateur Android (`e2e/android.mjs` : réglages, dialogue, île, carte des niveaux, coup joué au doigt, pause, arrière-plan, paysage, « Quitter ») puis le publie dans les Releases à chaque fusion. Signature : secrets `ANDROID_KEYSTORE_BASE64` et `ANDROID_KEYSTORE_PASSWORD`, créés par `bash mobile/creer-cle.sh`.

## Appli iOS

Le même jeu existe en appli iPhone et iPad (Capacitor), construite et lancée sur un simulateur iPhone à chaque PR (`.github/workflows/ios.yml`, `e2e/ios.mjs`).

- **Usages d'iOS** : plein écran sans barre d'état, indicateur d'accueil discret (un premier glisser du bas ne quitte pas la partie par mégarde), interface hors de l'encoche et de la barre d'accueil (`env(safe-area-inset-*)`), pas de rebond de la page. Le **glisser depuis le bord gauche** fait ce que fait le bouton retour d'Android ; l'appli ne se ferme jamais d'elle-même (règle de l'App Store). En arrière-plan, la partie se met en pause.
- **Icône et démarrage** : `npm run mobile:icones-ios` (même source que l'icône Android).
- **Version** : `npm run mobile:ios` reprend la version de `package.json` (et le numéro de build, comme le versionCode d'Android).

```bash
npm run mobile:ios      # jeu construit -> ios/ (Mac avec Xcode pour la suite)
open ios/App/App.xcodeproj
```

**Ce qu'il reste à faire de ton côté (Kevin)** : sans compte Apple Developer (99 $ par an), l'appli n'est pas signée ; elle tourne sur le simulateur mais ne s'installe ni sur un vrai iPhone, ni sur TestFlight, ni sur l'App Store. Avec le compte, il faudra créer l'identifiant `dev.kevin.kevphare` dans App Store Connect et ajouter aux secrets du dépôt le certificat de distribution et une clé d'API App Store Connect ; la CI pourra alors publier sur TestFlight.

## Qualité

| Garde-fou | Commande |
|---|---|
| TypeScript strict (`noUncheckedIndexedAccess`, etc.) | `npm run typecheck` |
| Pas de fichier-dieu : 400 lignes max par module | `npm run check:size` |
| Tests unitaires + couverture minimale (moteur, sauvegarde, progression, données, bot), dont des parties aléatoires sur les 36 niveaux qui vérifient après chaque coup que la grille reste pleine, stable et jouable | `npm run test:cov` |
| **Le bot termine chacun des 36 niveaux** sur des graines jamais vues (≥ 70 % de victoires), puis **toute la campagne** (36 niveaux + 20 rénovations) avec les vraies règles de progression | `npm run test:bot` |
| **Parcours complet automatisé** dans Chromium en viewport de téléphone : 36 niveaux + 20 rénovations jusqu'à la fin, via la vraie interface ; plus les écrans, le tactile réel, la pause, l'onglet caché et le stockage indisponible ou plein, sur téléphone et sur bureau | `npm run test:e2e` |
| **Clavier et téléphone couché** : partie jouée au clavier du titre au premier coup, focus gardé dans les fenêtres et dialogues, Échap ; tous les boutons atteignables en paysage | `npm run test:e2e` |
| **Comparaison pixel à pixel** du plateau peint (canvas seul, sans police) avec une image de référence, téléphone et bureau (`npx playwright test visual --update-snapshots` après un changement voulu) | `npm run test:e2e` |
| **Plateau au repos** : rien n'est redessiné sans animation ; avec un objet spécial ou l'indice, seules leurs cases sont repeintes, et le canvas reste identique au pixel près à un dessin complet (densité de pixels entière et fractionnaire, après un coup animé) | `npm run test:e2e` |
| **Grille « top 10 des jeux mobiles »** (`tests/e2e/grille.spec.ts`) : un seul toucher et deux écrans avant de jouer, premier coup en moins de 10 s avec la main fantôme, cibles d'au moins 44 px et contraste des textes (4,5:1) sur tous les écrans, bouton principal d'au moins 240 × 52 px entre 72 et 79 % de la hauteur, fête de victoire de 2,5 s au plus, défaite expliquée et relancée en un toucher | `npm run test:e2e` |
| **Palette en simulation de daltonisme** (protanopie, deutéranopie, tritanopie) : écart ΔE d'au moins 10 entre deux couleurs de pièces, en plus des formes différentes | `npm run test:cov` |
| **Captures de référence** des écrans principaux (titre, premier niveau, dialogue, île, intro, plateau, pause, résultat) sur téléphone et bureau, avec contrôle que chaque écran est bien peint ; artefact `captures` de la CI, copie téléphone dans [`docs/captures/`](docs/captures/) | `npm run test:e2e` |

La CI GitHub Actions lance tout cela à chaque push et **bloque la publication** sur GitHub Pages si un seul garde-fou échoue.

### Calibrage par le bot

Les coups et les paliers d'étoiles de chaque niveau ne sont pas réglés à la main : `npm run calibrate` fait jouer le bot sur 24 parties par niveau, prend le nombre de coups dont il a besoin, ajoute une marge pour les humains (plus large au début), et fixe les paliers d'étoiles d'après ses scores. Un test vérifie que le calibrage correspond bien aux niveaux actuels.

### Remélange

Quand plus aucun coup n'existe, le plateau est remélangé (puis recoloré si besoin) jusqu'à avoir au moins un coup et aucun alignement en attente. Si rien ne marche (grille presque entièrement bloquée, impossible avec les niveaux actuels), une sortie de secours casse les alignements case par case et transforme une pièce en Phare, qui s'échange toujours. Si aucune paire de pièces mobiles voisines n'existe, la partie s'arrête proprement sur « Grille bloquée » au lieu de planter.

### Sauvegarde

Format versionné avec somme de contrôle, double emplacement (principal + secours), migrations entre versions, validation stricte, et repli sur une partie neuve si tout est illisible. Fonctionne même sans `localStorage` (navigation privée). Stockage plein : le secours est sacrifié pour garder la progression la plus récente, et le joueur est prévenu. Une sauvegarde venue d'une version plus récente du jeu est mise de côté (`kevphare.save.future`) au lieu d'être écrasée.

### Performance mobile

Plateau en canvas avec pièces pré-dessinées en cache (un `drawImage` par pièce), aucune allocation par image, pas de redessin quand rien ne bouge, et au repos seulement les cases qui battent (objets spéciaux, indice) repeintes, au pixel près (sur l'émulateur Android en rendu logiciel, tout redessiner pour un seul objet spécial faisait tomber le jeu à 3 images/s), boucle d'animation coupée quand l'onglet est caché, particules en pool fixe, densité de pixels plafonnée à 2, décors en SVG léger, ~35 ko de JavaScript compressé ; les illustrations se chargent seulement quand leur quartier s'affiche.

## À décider par Kevin

- **Protection de la branche `main`** (réglage GitHub) : rendre obligatoires les contrôles « CI » avant une fusion.
- **Bouton « Effacer la progression »** : son texte de confirmation dit « Toucher encore pour confirmer », même au clavier ou à la souris (« Appuyer encore » ?).
- **Mouvements réduits** : le réglage du jeu ralentit les animations du plateau, mais les objets spéciaux et l'indice continuent de battre doucement ; les figer quand le réglage est actif ?

## Architecture

```
src/
  core/    moteur pur (aucun DOM) : grille, alignements, gravité, objets spéciaux, résolution, partie
  bot/     joueur automatique (simulation de chaque coup)
  data/    niveaux, calibrage, histoire
  meta/    règles de progression (étoiles, déblocages, rénovations)
  save/    schéma, validation, stockage robuste
  render/  canvas : pièces, plateau, effets, animations, entrées
  art/     palette, décors SVG, portraits
  audio/   synthèse Web Audio
  ui/      écrans et fenêtres ; ui/faience/ : l'habillage (palette, dessins, pièces, feuilles de style, police)
  app/     orchestration
```

## Développer

```bash
npm install
npm run dev        # http://localhost:5173
npm run ci         # tous les garde-fous
```

Sur une machine partagée, `E2E_PORT=5871 npm run test:e2e` lance la prévisualisation sur un autre port (et ne réutilise jamais un serveur déjà ouvert sur ce port) ; `PW_CHROMIUM=/chemin/vers/chrome` choisit le navigateur.

Paramètres d'URL utiles : `?reset` (nouvelle partie), `?seed=123` (graine fixe), `?fast` (animations instantanées).

---

Un jeu original de Kevin Creations.
