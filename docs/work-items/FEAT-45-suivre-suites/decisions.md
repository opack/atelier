# Décisions : FEAT-45 Suivre les suites des chantiers

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui dépasse le chantier (choix de lib, convention, architecture) remonte en ADR.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
-->

## 2026-11-29 : pas de rappel périodique dans cette version
- Contexte : Didier veut pouvoir « périodiquement fouiller » les suites.
- Écarté : un rappel au démarrage de session ou dans `atelier status`, parce que la commande `atelier follow-ups` et la proposition dans `/atelier:new` couvrent le besoin sans bruit à chaque session.
- Conséquence : à reconsidérer si l'usage montre que les suites sont encore oubliées.

## 2026-11-29 : une suite citée par un chantier abandonné redevient ouverte
- Contexte : un chantier `abandoned` peut citer une suite dans `rel_origin`.
- Écarté : la considérer close, parce que le travail n'a pas été fait.
- Conséquence : AC-3.

## 2026-11-29 : relecture de la spec, points retenus
- Contexte : relecture critique avant signature (SB1 à SB6, SD1 à SD11), validée par Didier.
- Retenus : contrôle de clôture pour tous les types et sur la copie de travail (SB1) ; priorité des états (SB2) ; bilans lus dans l'arbre courant seulement (SB3, SB4) ; migration en exception datée, date des lignes `faite` = `done_at` du chantier traitant, titres reconnus sans numéro (SB5) ; `Fn` jamais renuméroté après clôture (SB6) ; ligne de fermeture = convention non contrôlée (SD1) ; lignes mal formées signalées (SD2) ; texte = première ligne, clés JSON nommées (SD3) ; formes de référence (SD4) ; fichiers oubliés et absence de « Dette et suites » (SD5) ; commentaire non refermé refusé (SD7) ; « Aucune. » seul (SD8) ; « ici » ou branches (SD9) ; repli de `/atelier:new` (SD10) ; module `lib/follow-ups.mjs` (SD11).
- Écarté : relier un point `reporté` de revue à sa suite `Fn` (SD6), parce que ça couple la revue au bilan pour un gain faible ; candidat à une suite de ce chantier.
- Conséquence : AC-4 ajouté (suite citée par plusieurs chantiers), critères renumérotés AC-1 à AC-10.

## 2026-11-29 : plan en 5 tranches, domaine `follow-ups` à part
- Contexte : conception validée par Didier.
- Écarté : greffer la logique dans `relations.mjs` ou `close.mjs`, parce qu'ils approchent déjà du seuil et que FIX-42 travaille à côté ; écarté aussi une migration des bilans sans tableau validé, parce que la répartition dette / suite est un jugement.
- Conséquence : tranche 5 « TDD : non » avec des tests écrits avec les textes, comme TEC-37 ; tests de la tranche 1 après la fusion de FIX-42.

## 2026-11-30 : tranche 1, choix d'implémentation et points de surapprentissage
- Contexte : implémentation de `lib/follow-ups.mjs` et contrôle de surapprentissage (OB aucun, OD1 à OD8), avis validés par Didier.
- Retenus : `visibleLines` réutilisée et déplacée à l'identique dans `lib/common.mjs` plutôt que recopiée (OD4) ; un élément de premier niveau sans `Fn` coupe la suite en cours, une fermeture sans retrait est signalée mal formée (OD1) ; mot-clé de fermeture insensible à la casse (OD2) ; « le » dans `VOCABULARY.followUps.dateMarker` (OD3) ; un titre de niveau 1 ferme la section (OD5) ; le test REF-34 AC-3 rouvert pour accueillir la clé `followUps`, avec les cas d'OD7.
- Choix : premier niveau = retrait de 0 ou 1 espace (2 espaces sous `- F1` = sous-élément, comme CommonMark) ; plusieurs fermetures valides : la première l'emporte ; une date doit être un vrai jour (`2026-02-30` refusée) ; `by` vide pour `open` et `closed`.
- Écarté : retirer un commentaire HTML ouvert en milieu de ligne (OD6), parce que l'effet se limite à du texte parasite affiché ; à revoir si l'usage le montre. `## Suites ##` et `## suites` non reconnus (OD5, reste).
- Conséquence (OD8) : `F0` et `F01` sont lus par le parseur, `close-check` doit les refuser en tranche 2 ; en tranche 3, l'appelant passe `branches: []` pour un citant de l'arbre courant (« ici »).

## 2026-11-30 : tranche 2, contrôles du bilan et des références
- Contexte : implémentation de `reportCloseProblems` et du contrôle des références `<ID>/Fn`, contrôle de surapprentissage (OB aucun, OD9 à OD15), avis validés par Didier.
- Retenus : le contrôle du bilan est appelé par `lib/cli/close.mjs` (`closeCheckProblems`, donc `close-check` et `set-status done`), pas par `closeProblems`, dont la signature reste celle des tests figés ; les fixtures de tests reçoivent un `report.md` conforme par défaut (`writeWorkItem`), plutôt que de rouvrir 14 tests de clôture ; une section « Suites » vide est refusée (SD8) ; `relationProblems` reçoit la liste des `Fn` des bilans cités, lue par la CLI, pour rester pure ; `hasUnclosedComment` partage le scanner de `visibleLines` dans `lib/common.mjs` ; F0 et F01 sont refusés et sortis des contrôles de doublon et de numérotation ; la numérotation exige F1 à Fmax sans trou, pas l'ordre ; texte libre refusé, continuation d'élément acceptée (OD9) ; fermeture mal formée refusée à la clôture, message qui cite les deux mots-clés (OD10, OD15) ; conseil de fusion quand le chantier d'origine est ici sans bilan mais existe sur une autre branche (OD11) ; cas FIX et SPIKE ajoutés aux tests (OD13).
- Écarté : des messages plus précis pour `- F1` sans « : », `* * *` ou un commentaire après « Aucune. » (OD12), parce que la clôture est déjà refusée ; accepter un paragraphe en retrait après une ligne vide sous une suite (OD14), parce que le refus est visible, se contourne par un sous-élément et qu'il aurait fallu rouvrir les tests une troisième fois : limite assumée.
- Conséquence : en tranche 3, un test qui a besoin d'un chantier sans bilan retire le `report.md` par défaut.

## 2026-11-30 : tranche 2, revue 1 (RD2 à RD5)
- Contexte : revue 1 de la tranche 2, traitements validés par Didier.
- Retenus : une ligne sans marqueur qui commence par `F<n> :` ou par un mot-clé de fermeture ne continue pas une suite, elle est refusée ; un bloc de code non refermé est refusé comme un commentaire non refermé (RD2) ; quand seul le bilan est fautif, `close-check` renvoie vers sa correction et non vers une revue, et le succès cite le bilan (RD3, texte du skill `close` en tranche 5) ; commentaire de `writeWorkItem` et export inutile corrigés dans les tests (RD4) ; la référence `<ID>/F<n>` reste dans `relations.mjs`, son motif dérivé de `RELATION_ID_PATTERN` (RD5) : `follow-ups.mjs` lit la section, `relations.mjs` valide les champs `rel_*`.

## 2026-12-01 : tranche 3, commande follow-ups et points de surapprentissage
- Contexte : implémentation de `atelier follow-ups` (`openFollowUps`, `followUpJson`, `followUpLines` dans `lib/follow-ups.mjs`, `lib/cli/follow-ups.mjs`) et contrôle de surapprentissage (OB aucun, OD16 à OD18), avis validés par Didier.
- Retenus : un citant présent dans l'arbre courant est « ici » (`branches: []`, OD8), sinon ses branches ; à numéro égal, le préfixe départage les chantiers ; `closedAt` = `done_at` de l'en-tête du chantier d'origine dans l'arbre courant ; les fermetures mal formées ne sont signalées que dans la sortie texte ; RD6 : message dédié aux lignes sans marqueur ; expression `F<n> :` mise en constante.
- Écarté : afficher les seules branches dont la version cite la suite (OD16), parce que le cas (un `rel_origin` ajouté après la fusion de la spec) est hypothétique et l'état reste juste : dette assumée ; un champ `malformed` dans `--json` (OD17), parce que la spec fixe les clés et que `close-check` refuse déjà ces lignes ; un avertissement pour un chantier done sans bilan ou à l'ancien format (OD18), parce que `close-check` et le test de la tranche 4 sur les bilans de `main` l'attrapent déjà.

## 2026-12-01 : tranche 4, migration des bilans
- Contexte : migration des bilans de `docs/work-items/` vers « Dette assumée » et « Suites », selon le tableau de répartition validé par Didier le 2026-12-01 ; contrôle de fidélité (OB1, OB2, OD19 à OD22).
- Exception acceptée : un bilan d'un chantier clos ne reçoit d'habitude que des lignes de fermeture ; ici chaque bilan est réécrit (titres, répartition dette / suites, numérotation) sans changer son texte, hormis ces retouches de forme (RD10) : préfixe `Fn :` ; étiquette de revue mise entre parenthèses après lui (`F1 : (RD16)`, `F1 : (D1)`) ; gras et mots de classement retirés quand la puce change de section (« Dette connue, laissée en l'état : », « Idée de FIX : ») ; commentaires du template retirés ; renvois vers la suite qui reprend une puce, validés par le tableau (FIX-20, REF-29, EPIC-17, dont les quatre puces « encore ouvertes » deviennent un renvoi) ; pour REF-16, l'introduction de ses restes de revue reportée dans le texte de F1 à F3 et la puce « Hors périmètre » scindée en F5 à F7, une section « Suites » n'acceptant que des éléments de liste. Le ménage déjà fait garde son texte d'origine.
- Retenus : 36 bilans au lieu des 31 de la spec, parce que FIX-42, FEAT-43, EPIC-17, FEAT-44 et FEAT-46 ont été clos depuis ; le ménage déjà fait reste en dette assumée, sans suite fermée à créer ; suites déjà traitées fermées par une ligne « faite » datée qui nomme le chantier ; quand la renumérotation change un `Fn` cité dans un tableau de verdict (TEC-39 RD14 et RD16, FEAT-46 RD30), la cellule suit le nouveau numéro ou la dette assumée.
- Écarté : réécrire « Dette et suites » dans les cellules des verdicts de FEAT-43, FEAT-44 et FIX-42 (OD22), parce qu'elles décrivent l'état revu à l'époque.

## 2026-12-01 : tranche 4, revue 1 (RD9 à RD11)
- Contexte : revue 1 de la tranche 4, traitements validés par Didier.
- Retenus : étiquettes D1, D2 et D6 rendues aux suites F1 à F3 de REF-16 (RD9) ; retouches de forme de la migration listées dans l'entrée précédente, texte d'origine rendu au ménage de FEAT-21 et FEAT-27 (RD10) ; `test/helpers.mjs` scindé à la fusion de FEAT-46 (`4dd4bcc`), parce qu'il aurait dépassé 400 lignes : `readSource` et `WORD` déplacés à l'identique dans `test/helpers-source.mjs`, importés et réexportés par `helpers.mjs` pour ne pas toucher les tests figés qui les importent ; FEAT-46/F1 (retirer `workItemIdFromText`) reste ouverte (RD11).
- Correction de l'entrée de la tranche 3 (OD18) : le test de la tranche 4 ne repère pas un chantier done sans bilan, il ne lit que les bilans présents ; c'est `close-check`, qui refuse un bilan absent, qui l'empêche.

## 2026-12-01 : tranches 4 et 5 fusionnées
- Contexte : la migration (bilans et un test figé) ne compte aucun fichier comme du code, donc `set-reviewed` refuse la tranche 4 (« tranche vide ») ; choix de Didier.
- Retenu : textes et site rejoignent la tranche 4, en TDD ; les tests des textes (AC-8, AC-10) s'écrivent en rouvrant les tests figés.
- Écarté : corriger l'en-tête à la main, et corriger l'outil dans FEAT-45 (hors périmètre). Le défaut (une tranche qui ne touche que `README.md`, `docs/**` ou d'autres documents de chantier est jugée vide, parce que le contrôle confond chemins libres de la garde et travail livré) va en suite du bilan, pour un FIX.


## 2026-12-01 : tranche 4, textes et points de surapprentissage
- Contexte : templates, skills, site et README décrivent « Dette assumée » et « Suites » ; contrôle de surapprentissage (OB aucun, OD23 à OD32), avis validés par Didier.
- Retenus : OD23 à OD31 corrigés : `close-check` décrit comme contrôlant la seule section « Suites » ; page Clôture complétée (contrôle du bilan, correction du bilan seul puis relance) ; effet de `rel_origin: <ID>/Fn` sur la page des relations ; repli de `new` conforme à la spec (poursuivre sans proposition et le signaler, suites ouvertes seules) ; règles d'un bilan clos écrites (une suite n'est ni renumérotée ni supprimée, on la ferme par un commit `close <ID>/Fn`) ; critère de tri (suite = travail ou vérification, ménage avant la clôture) ; états d'une suite précisés au glossaire (citant abandonné ignoré) ; `follow-ups` : fermetures mal formées en sortie texte seulement ; README et voie rapide FIX mentionnent les suites ; entrée « Suite » du glossaire. Le site parle de « l'ancienne section unique » : le test d'AC-8 y interdit le terme lui-même.
- Exception à la lettre d'AC-8 : « Dette et suites » reste dans `lib/` (le contrôle de clôture nomme l'ancienne section pour la refuser, AC-7) et dans les tests.
- Écarté : rouvrir les tests pour vérifier que la consigne FIX du template garde « Verdict de revue » (OD32), parce que le texte est juste et la réouverture coûte plus que le risque : dette assumée du bilan.

## 2026-12-01 : revue du chantier (RD18 à RD22)
- Contexte : revue 1 du chantier, traitements validés par Didier.
- Retenus : les fusions 4a2f4d0 et b9b51c8 sans `[FEAT-45]` restent telles quelles, exception acceptée (RD18) ; le défaut « tranche vide » est déjà la suite TEC-37/F1 : pas de nouvelle suite, une ligne de dette assumée qui y renvoie et FIX-48 invité à citer TEC-37/F1, ce qui remplace la suite annoncée dans l'entrée « tranches 4 et 5 fusionnées » (RD19) ; titre du journal corrigé (RD20) ; lecture de `report.md` recopiée dans trois modules `lib/cli/` et valeur par défaut inutile de `relationProblems` reportées en une suite du bilan (RD21, RD22).
