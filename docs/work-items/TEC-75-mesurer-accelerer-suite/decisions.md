# Décisions : TEC-75 Mesurer et accélérer la suite de tests

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui dépasse le chantier (choix de lib, convention, architecture) remonte en ADR.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
-->

## 2026-12-07 : trois tranches, avec un arrêt par amendement après la mesure de départ
- Contexte : le seuil de l'AC-5 se fixe après l'AC-2 (SB1).
- Écarté : une seule tranche, parce que le seuil serait fixé après le code ; mesurer à la main, parce que le lot 7 et la clôture d'EPIC-55 doivent mesurer dans les mêmes conditions.
- Conséquence : aucune ligne de la tranche 2 avant `/atelier:amend`.

## 2026-12-07 : le script de mesure a un mode `--suite` et sépare les `git` des tests et ceux de la CLI
- Contexte : AC-2, AC-5, lot 7 et clôture d'EPIC-55 mesurent la même médiane ; la part CLI décide du REF « moins de git par commande ».
- Écarté : médiane prise à la main, parce que la comparabilité, déjà fragile (261 à 300 s), en souffrirait ; un total de `git` unique, parce qu'il ne dit pas quel levier vise ce lot.
- Conséquence : compteur `node` préchargé qui redirige les traces `git` de `bin/atelier` vers `cli/`.

## 2026-12-07 : copie des modèles par `fs.cpSync`
- Contexte : choix du moyen de copie (AC-3, AC-4).
- Écarté : `git clone --no-hardlinks`, parce qu'il ajoute un remote `origin` qui casse les tests compagnon et n'économise que 2 processus ; `clone --shared` et `alternates`, interdits par la spec (SD3).
- Conséquence : zéro processus par copie ; `fs.cpSync` stable depuis Node 22.3.

## 2026-12-07 : `companionRepository` sort du périmètre des dépôts modèles
- Contexte : son unique commit dépend des arguments du test ; un modèle n'y gagnerait qu'un processus.
- Écarté : la garder avec « au moins 1 git de moins », parce que ce processus serait mangé par le coût de la copie.
- Conséquence : à porter dans la spec par l'amendement de l'arrêt (§3, AC-3).

## 2026-12-07 : pas de montée de version du plugin pour ce chantier
- Contexte : `CLAUDE.md` impose une montée avant chaque fusion sur `main`, le §6 de la spec exclut `plugin.json`.
- Écarté : monter la version, parce qu'aucun fichier livré du plugin ne change et que Claude Code récupérerait une version identique.
- Conséquence : justification à porter par l'amendement de l'arrêt.

## 2026-12-07 : TDD : non pour les trois tranches, y compris l'AC-4
- Contexte : l'AC-4 a la forme entrée / sortie.
- Écarté : TDD pour l'AC-4, parce que `plugins/atelier/test/**` fait partie des `testPaths` (le gel bloquerait l'implémentation, qui vit sous `test/`) et que l'indépendance est déjà vraie avec l'ancien code : le test ne serait pas rouge par conception.
- Conséquence : test de l'AC-4 écrit avec l'implémentation, en garde-fou d'invariant.

## 2026-12-07 : le mode `--suite` lance `npm test` lui-même, par le shell
- Contexte : la médiane doit mesurer exactement la commande de référence, glob compris, sous Linux et Windows.
- Écarté : recopier la commande du script `test`, parce qu'elle pourrait diverger du `package.json`.
- Conséquence : durée de mur de `npm test` (npm compris) ; nombre de tests lu sur la sortie, aux formes TAP (`# tests`, Node 22 sans TTY) et spec (`ℹ tests`, Node 24) ; code de sortie de chaque lancement affiché.

## 2026-12-07 : ce que comptent les processus du script de mesure
- Contexte : définir les nombres de l'AC-1 pour qu'ils restent comparables (AC-3, lot 7).
- Écarté : compter le `node --test` parent, parce qu'il ne charge pas le module préchargé et ne dépend pas des tests.
- Conséquence : `node` = processus du fichier de test et ses descendants ; un `git` qui lance un `git` compte deux fois (un fichier de trace par processus) ; `git` de la CLI = ceux lancés sous un processus `bin/atelier`.

## 2026-12-07 : mesure de départ (AC-1, AC-2)
- Conditions : commit `03ea450` (tests identiques à `main` après TEC-72), arbre propre ; Node v22.23.1, git 2.45.1.windows.1, Windows_NT 10.0.26300, 12 cœurs ; aucune autre suite ni autre session Claude ou Orca en cours (déclaré par l'utilisateur).
- `npm test` (`npm run measure:tests -- --suite`) : 130, 122, 123 s ; **médiane 123 s** ; 1076 tests, 1076 réussis.
- Par fichier, en série (`npm run measure:tests -- --json`) : 75 fichiers, tous verts ; 1160 s en série ; **19 560 `git`** : 10 038 lancés par les tests, 9 522 par la CLI ; 1 141 `node`.
- `git` des tests par sous-commande : maintenance 2 104, commit 2 018, add 1 940, rev-parse 1 835, switch 702, init 682, remote 170, branch 144.
- `git` de la CLI par sous-commande : rev-parse 5 965, merge-base 830, config 471, status 435, log 305, rev-list 287, cat-file 247, for-each-ref 228.
- Plus lents (série) : close-spike 71 s, companion-flow 68 s, tdd 60 s, review 57 s, slices 55 s, next-step 48 s, write-guard-companion 47 s, integration-git 45 s, pointer 41 s, companion-roots 40 s.
- Plus gros lanceurs (`git` + `node`) : close-spike 1 329, companion-flow 1 276, review 1 059, tdd 1 053, slices 1 011, next-step 881, integration-git 832, write-guard-companion 811, pointer 775, companion-roots 679.
- Part de la création des dépôts : 682 `init` ; un dépôt de base coûte environ 4 `git` (init, add, commit, maintenance : 18 `init`, 80 `git` sur `conventions.test.mjs`), soit environ 2 700 `git` (14 % du total).
- Estimation du gain des modèles (ordre de grandeur, non mesuré) : les 682 `init` comprennent ceux écrits directement dans les tests (20 lieux dans le code, hors périmètre, SD4) et ceux de `companionRepository` (hors périmètre), que le script ne distingue pas. Chacun des 49 fichiers qui créent au moins un dépôt en garde au moins un non copié (son premier dépôt de base ou un `init` écrit dans le test) : au plus 682 − 49 = 633 copies, soit environ 2 530 `git` évités à 4 par dépôt, environ 1 900 si `maintenance` ne tourne plus ; moins en pratique, les `init` écrits dans les tests n'étant pas retranchés. Durée : 1 160 s en série pour 20 701 processus (`git` et `node`), soit environ 56 ms par processus, et un parallélisme moyen d'environ 9,4 (1 160 / 123) : environ 2 530 × 56 ms / 9,4 ≈ 15 s sur 123 s, vraisemblablement moins.
- Sortie par fichier : `measure-baseline.json` dans ce dossier (sortie `--json` brute ; ses conditions sont celles ci-dessus). Les comptes de processus sont déterministes, les durées non.
- Constats :
  - La référence d'EPIC-55 (269 s) ne sert plus de base : la médiane de départ du chantier est 123 s. Hypothèse, non vérifiée, sur l'écart : machine chargée lors de la référence (`next-step` : 102 s lors de l'essai du script le même jour, autres sessions en cours, 48 s au repos), ou effet de TEC-72, qui fait ignorer aux tests la configuration git système et globale de la machine.
  - Un `git maintenance run --auto` suit chaque commit ou fusion (2 104 côté tests, 44 côté CLI) : 11 % des `git`, supprimables par `maintenance.auto false` dans `scripts/git-test-env.gitconfig`, sans toucher aux tests ni à `lib/`.
  - La CLI lance presque la moitié des `git`, dont 63 % de `rev-parse` (5 965 sur 9 522) : le levier « moins de `git` par commande » et le lot 7 pèsent plus que les dépôts modèles.
- Conséquence : arrêt pour `/atelier:amend` (seuil de l'AC-5 et manques du plan) avant toute ligne de la tranche 2.

## 2026-12-07 : la mesure de départ reste valable après la correction du script (RD8)
- Contexte : le plan impose de refaire la mesure si la revue de la tranche 1 fait corriger le script ; `c375cd4` (RD5, RD6) le corrige.
- Écarté : refaire la mesure, parce que `c375cd4` ne touche ni au comptage (`countGit`, `measureFile`, compteur `node`), ni au chronométrage, ni à la boucle `--suite` (3 lancements sans argument) : il ajoute l'affichage des conditions, refuse un mauvais nombre de lancements et protège le nettoyage.
- Conséquence : la mesure de départ (commit `03ea450`, `measure-baseline.json`) sert de référence aux tranches 2 et 3.

## 2026-12-07 : `maintenance.auto false` seul, sans `gc.auto 0`
- Contexte : premier levier de la tranche 2 (amendement du 2026-12-07) ; vérifié sur git 2.45.1 par `GIT_TRACE2_EVENT` sur un dépôt temporaire : après deux commits, 1 processus `maintenance` avec le fichier d'origine, 0 avec `maintenance.auto false`, 1 avec `gc.auto 0` seul.
- Écarté : `gc.auto 0`, parce qu'il ne supprime pas le processus `git maintenance run --auto` et n'ajoute rien à `maintenance.auto false`.
- Conséquence : `next-step` passe de 401 à 315 `git` des tests, `conventions` de 80 à 60, exactement le nombre de `maintenance` de départ ; tests verts.

## 2026-12-07 : mesure après `maintenance.auto false` (référence de l'AC-3)
- Conditions : `scripts/git-test-env.gitconfig` modifié sur `f12429c` (arbre modifié par cette seule ligne), mêmes Node, git, OS et cœurs que l'AC-2 ; machine non au repos : durées non comparables, comptes seuls retenus.
- Résultat (`measure-after-maintenance.json`) : 75 fichiers verts ; **7 934 `git` des tests** (10 038 au départ, −2 104, toutes les `maintenance`) ; 9 478 `git` de la CLI (−44) ; 1 141 `node` ; 682 `init`, inchangés.
- Conséquence : seuil de l'AC-5 (6 500) à 1 434 `git` ; les dépôts modèles sont gardés s'ils retirent au moins 1 500 `git` des tests de plus.

## 2026-12-07 : dépôts modèles gardés (mesure avec modèles)
- Contexte : condition de garde de l'amendement (au moins 1 500 `git` des tests de moins que la mesure après la maintenance) ; mesure par fichier avec modèles (`measure-after-templates.json`, arbre mesuré : `b09ae1d` plus le code de `36f38cc`, machine non au repos : comptes seuls).
- Résultat : 75 fichiers verts ; `git` des tests 7 934 → 6 516 (−1 418 ; −1 443 hors `helpers.test.mjs`, qui gagne 25 `git` par le test de l'AC-4) ; `init` 682 → 202 ; `git` de la CLI et `node` inchangés ; AC-3 tenu dans chaque fichier (baisse des `git` au moins 3 fois celle des `init`), `helpers.test.mjs` excepté pour la même raison.
- Écarté : retirer les modèles comme le voulait le seuil de 1 500, parce que ce seuil pesait environ 100 lignes et un risque d'état partagé ; le coût réel est de 27 lignes (`helpers-templates.mjs`), deux helpers retouchés de quelques lignes, signatures inchangées, aucun test existant touché, indépendance vérifiée par le test de l'AC-4. Seuils amendés (1 400, AC-5 à 6 550) sur décision d'Opack, déplacement de cible assumé.
- Choix d'implémentation : clé `repository:<defaultBranch>` pour `makeRepository`, clé `client` pour `clientRepository` (contenus différents) ; modèles supprimés à `process.on('exit')` plutôt que par `after()` de `node:test`, qui lierait l'utilitaire au contexte d'un test ; `hooks/*.sample` gardés dans le modèle, aucun coût de `cpSync` observé.

## 2026-12-07 : mesure finale (AC-5, AC-6)
- Conditions : commit `8cf9b53`, arbre propre ; Node v22.23.1, git 2.45.1.windows.1, Windows_NT 10.0.26300, 12 cœurs, identiques à l'AC-2 ; `main` non fusionnée depuis la mesure de départ (seule fusion, `dd72983`, comprise dans `03ea450`) et les 2 commits de `main` depuis ne touchent ni `plugins/` ni `scripts/` : AC-2 non refait, RD10 sans objet. Autres sessions Claude et Orca au repos pendant la médiane (déclaré par l'utilisateur), comme à l'AC-2.
- Médiane de 3 `npm test` : 113 s (118, 113, 108 ; 123 s à l'AC-2, seuil 115 s) ; 1077 tests, tous verts.
- Mesure par fichier (`measure-final.json`) : 75 fichiers verts ; `git` des tests 10 038 → 6 518 (seuil 6 550 ; 6 516 en tranche 2, plus 2 par la correction RD9) ; `git` de la CLI 9 522 → 9 478 ; `node` 1 141 inchangés ; `maintenance` 2 104 → 0, `init` 682 → 202, `add` 1 940 → 1 462, `commit` 2 018 → 1 539.
- AC-6 : `git diff main... --stat -- plugins/atelier/test/` ne touche qu'un `*.test.mjs`, `helpers.test.mjs` (test de l'AC-4) ; aucune autre retouche de test ; 1 076 tests au départ, 1 077 à la fin (plus le test de l'AC-4).
- CI : run 47908331155 sur `ae78939` (PR #64, brouillon), vert sous Linux et Windows, Node 22 et 24.
- Lecture (RD13) : seuil de durée tenu de 2 s seulement ; le gain de durée (−10 s) est de l'ordre de la dispersion entre lancements (10 s ici, 8 s à l'AC-2) : il n'est pas acquis. Le gain sûr est celui des comptes (−35 % de `git` des tests, `maintenance` supprimés). La CLI (9 478 `git`, 44 de moins par la seule maintenance ; 1 141 `node`, dont un par fichier de test, inchangés) pèse désormais plus que les tests : c'est le levier suivant (lot 7, moins de `git` par commande), pas les tests.
- CI (RD14) : durées des jobs Windows de 6 à 9 min avant (`0b9dadc`, `3b112b2`) comme après (`ae78939`, `fe9b72b`) : trop bruitées pour mesurer un gain ; la mesure reste locale (`npm run measure:tests`).

## 2026-12-07 : passage à la revue du chantier fait à la main
- Contexte : la tranche 3 (mesure finale, sans code, comme le plan la déclare) ne commite rien hors du dossier du chantier ; `atelier set-reviewed` la refuse comme « tranche vide », sans exception possible. Revue de la tranche 3 validée par Opack après trois revues (RD13 à RD16 corrigés).
- Décision : Opack écrit lui-même dans l'en-tête de la spec ce que `set-reviewed` aurait écrit pour la dernière tranche (`slice: chantier`, `last_slice: 3`, `slice_base: 33b0d0d`, `slice_tdd` vide), d'après `setReviewedUpdate`.
- Écarté : commiter un fichier hors du dossier du chantier pour lever la garde (livrable fabriqué) ; ouvrir d'abord un FIX d'atelier (bloquerait TEC-75 pour une transition).
- Suite au bilan : `check-plan` accepte une tranche « sans code » que `set-reviewed` ne peut pas valider ; à corriger dans atelier (accepter une tranche de mesure ou de documents déclarée au plan, ou la refuser dès le plan).
