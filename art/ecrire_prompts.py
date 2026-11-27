# Île Lumière : écrit prompts/*.txt pour la génération d'images (Codex).
# Usage : python3 ecrire_prompts.py && ./tout.sh
import os
os.makedirs("prompts", exist_ok=True)
ADN = """PROJET : « Île Lumière », jeu vidéo 2D ORIGINAL de match-3 narratif pour téléphone. La jeune Maëlle revient sur l'île aux Lueurs, une petite île bretonne imaginaire, pour restaurer le port, la maison du gardien, le village et rallumer le vieux phare. Œuvre ORIGINALE : ne reprends aucun personnage, logo, style signature ni élément d'un jeu, film ou dessin animé existant.

STYLE VERROUILLÉ (identique pour toutes les images) : illustration 2D peinte façon PAPIER DÉCOUPÉ et gouache, digne d'un jeu mobile commercial haut de gamme. Formes simples et rondes, silhouettes lisibles en couches superposées avec de douces ombres portées entre les couches, texture discrète de papier et de grain. Palette « Nocturne marin » : bleu nuit #0b1826, encre #173a54, lagon #2a8c99, écume #eaf4f1, sable #f3dcaa, lanterne dorée #ffc35c, braise #ff8a4c, corail #ef5d5d, nacre #a77bf0. Lumières chaudes des lanternes contre bleus profonds de la mer. Ambiance : tendre, nostalgique, pleine d'espoir. Pas de texte, pas de lettres, pas de chiffres, pas de signature, pas de filigrane."""
open("prompts/_ADN.txt", "w").write(ADN)

def w(i, txt):
    open(f"prompts/{i}.txt", "w").write(txt.strip() + "\n")

F = "DÉCOR en format PAYSAGE 4:3, sans personnage, sans texte. "
w("quai_ruine", F + "Le Quai des Brumes à l'aube, ABANDONNÉ : ponton de bois aux planches cassées, lanternes éteintes et rouillées, petite barque à moitié coulée, étal de marché effondré, brume rose et lavande, mer calme, au loin sur une colline un phare éteint. Mélancolique mais beau.")
w("quai_neuf", F + "Le Quai des Brumes à l'aube, ENTIÈREMENT RESTAURÉ, même cadrage : ponton de bois neuf, trois lanternes allumées dorées, barque rouge et blanche à flot, étal à auvent rayé rouge et crème plein de poissons, guirlande de fanions colorés, ciel rose doré, au loin un phare encore éteint.")
w("maison_ruine", F + "La maison du gardien sur une colline herbeuse au-dessus de la mer, le matin, ABANDONNÉE : toit troué, volets gris de travers, chemin envahi de ronces, potager en friche, cheminée froide.")
w("maison_neuf", F + "La maison du gardien sur une colline herbeuse au-dessus de la mer, le matin, RESTAURÉE, même cadrage : toit de tuiles orangées, volets bleu lagon avec jardinières fleuries, chemin de pierres, potager en rangs avec tomates, fumée de cheminée, fenêtres éclairées.")
w("village_ruine", F + "La place du Village des Lueurs en fin d'après-midi dorée, ENDORMI : façades colorées délavées, boulangerie aux fenêtres condamnées, clocher à l'horloge brisée, fontaine à sec, pavés vides.")
w("village_neuf", F + "La place du Village des Lueurs en fin d'après-midi dorée, EN FÊTE, même cadrage : boulangerie éclairée avec pains en vitrine, horloge du clocher réparée, fontaine qui chante, guirlandes lumineuses, longues tables de fête avec lanternes, confettis.")
w("phare_ruine", F + "Le Phare des Lueurs la nuit sur son rocher, ÉTEINT : tour rayée rouge et blanc ternie, porte condamnée par des planches, escalier de pierre cassé, verrière sombre et fêlée, ciel étoilé avec un croissant de lune, mer sombre.")
w("phare_neuf", F + "Le Phare des Lueurs la nuit sur son rocher, RALLUMÉ, même cadrage : tour rayée rouge et blanc éclatante, porte rouge avec petite lanterne, escalier restauré avec rampe dorée, grande lentille scintillante, deux faisceaux de lumière dorée qui balaient la mer, petits voiliers qui reviennent.")
w("titre", "ILLUSTRATION CLÉ D'ÉCRAN TITRE en format PORTRAIT 9:16, sans aucun texte. Le phare des Lueurs sur son rocher la nuit, son faisceau doré traversant un ciel étoilé bleu nuit, une petite île avec des maisons aux fenêtres chaudes, une barque avec une lanterne au premier plan, un goéland en vol. Le tiers CENTRAL reste un ciel calme pour poser le logo.")
P = "PORTRAIT en buste, cadré dans un médaillon rond, regard vers le spectateur, expression chaleureuse, fond uni de la couleur indiquée. "
for k, v in {
    "maelle": "« Maëlle », jeune femme d'une vingtaine d'années, longs cheveux bruns, ciré corail, écharpe jaune, sourire déterminé. Fond lanterne doré.",
    "yvon": "« Papi Yvon », ancien gardien de phare, barbe blanche, casquette de marin bleu marine à galon doré, pull marin, yeux rieurs. Fond doré.",
    "rosa": "« Rosa », pêcheuse et marchande d'une quarantaine d'années, peau brune, chignon noir, ciré jaune moutarde, foulard lagon. Fond lagon.",
    "tidou": "« Tidou », goéland blanc et gris dodu au bec orange, l'air curieux et farceur. Fond gris perle.",
    "basile": "« Basile », boulanger jovial, cheveux roux, toque blanche, tablier enfariné, foulard rouge. Fond rouge brique.",
    "iris": "« Iris », horlogère et opticienne d'une cinquantaine d'années, cheveux prune courts, lunettes rondes, gilet violet, loupe d'horloger. Fond menthe.",
}.items():
    w(k, P + v)
