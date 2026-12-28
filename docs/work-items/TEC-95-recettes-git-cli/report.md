# Bilan : TEC-95 Sortir les recettes git des skills vers la CLI

## 1. Résumé
La liste des tests nouveaux que `/atelier:write-tests` transmet au relecteur de tests (en `light` et `minimal`) n'est plus calculée en prose par l'agent : `atelier new-tests --json` rend le point de départ du gel et son origine, les tests nouveaux et les fichiers « à relire en entier », ou une erreur à motif. L'ADR 0026 remplace l'ADR 0002 : une skill ou un agent ne déduit jamais une valeur de git. Les autres recettes git des skills sont inventoriées pour TEC-96. Version 0.25.0.

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 | atteint | `new-tests-command.test.mjs`, `new-tests.test.mjs` (20 tests `[TEC-95 AC-1]`) ; tests de `status` et du bandeau inchangés |
| AC-2 | atteint | `test-names.test.mjs`, `new-tests.test.mjs`, `new-tests-lists.test.mjs` (69 tests `[TEC-95 AC-2]`) ; limites connues dans `decisions.md` ; `architecture.test.mjs` importe `lib/test-names.mjs` |
| AC-3 | atteint | vérifié par la revue du chantier (`skills/write-tests/SKILL.md`) |
| AC-4 | atteint | vérifié par la revue du chantier ; ADR 0026 accepté par l'utilisateur le 2026-12-09 |
| AC-5 | atteint | vérifié par la revue du chantier (inventaire de `decisions.md`, 29 lignes de grep sur 78) |
| AC-6 | atteint | section « Comparaison prose contre code (AC-6) » de `review.md` |
| AC-7 | atteint | vérifié par la revue du chantier (`agents/test-reviewer.md`, « Fichiers à relire en entier ») |
| AC-8 | atteint | vérifié par la revue du chantier (`site/reference/commandes.md`) |
| AC-9 | atteint en local | `npm test` : 1349 tests verts ; CI à constater sur la PR |

Écarts : la spec a été amendée cinq fois (limites renvoyées à `decisions.md`, merge-base, OD9, OD10, OD12, ADR conforme à l'ADR 0014) ; la branche par défaut introuvable arrête aussi la commande avec `slice_base`, puisque le merge-base est toujours établi (amendement d'AC-1).

## 3. Choix techniques
- Une commande dédiée plutôt qu'un champ de `status --json` : `status` et le bandeau restent inchangés.
- Comparaison par nom complet (`describe > it`, étiquette retirée, clé `JSON.stringify`), jamais par corps ; fins de ligne normalisées ; fichier « identique » au même chemin.
- Point de départ : réouverture en cours, sinon `slice_base`, sinon merge-base ; le merge-base ne compte comme référence que s'il n'est pas un ancêtre du point de départ (OD9).
- Lectures à `codeRoot` : `ls-tree` puis un seul `cat-file --batch` au point de départ et au merge-base, `ls-files --cached --others --exclude-standard` pour l'arbre de travail.
- Base de la revue : la règle commune de `set-reviewed` et `check-commits` (`baseRefChoiceOf`, `integrationOfBase`), candidats de la branche par défaut dans `BASE_REF_CANDIDATES`.
- ADR 0026 : une CLI Node sans dépendance porte toutes les règles d'atelier, y compris les valeurs tirées de git (remplace l'ADR 0002).

## 4. Éléments de code principaux
- `plugins/atelier/lib/test-names.mjs` : lecture lexicale des déclarations `node:test` (lisibles et illisibles avec leur motif), partagée avec `test/architecture.test.mjs`.
- `plugins/atelier/lib/new-tests.mjs` : `newTests` (tests nouveaux, fichiers à relire en entier) et `testsStartOf` (point de départ et origine).
- `plugins/atelier/lib/cli/new-tests.mjs` : `commandNewTests`, lectures git, motifs d'erreur, règle OD9.
- `plugins/atelier/skills/write-tests/SKILL.md`, `plugins/atelier/agents/test-reviewer.md` : appel de la commande, arrêt, règle de décision des fichiers à relire en entier.

## 5. Pistes écartées
- Garder la recette en prose sous relecture renforcée : une revue de prose ne converge pas (FEAT-74).
- Amender l'ADR 0002 : un ADR en vigueur ne se modifie pas (ADR 0014) ; nouvel ADR qui le remplace.
- Détecter un test figé renommé en comparant les corps : pas de seuil sûr.
- Lire les fichiers suivis par `git diff --no-renames` : comparer les arbres ne perd jamais un fichier renommé ou scindé.
- Un seul lecteur lexical de JS pour `lib/` et `test/` (RD3) : contrats différents, `lib/` n'importe pas `test/`.

## 6. Dette assumée
- Limites connues de la lecture et des listes, tenues dans `decisions.md` : test figé renommé compté nouveau, sous-test indirect, test déclaré par un utilitaire ou un autre module, fichier de test ignoré par git, lien symbolique lu à travers sa cible.
- Règle OD9 dans `lib/cli/new-tests.mjs` et non dans une fonction pure (RD15, exception acceptée).
- Imports en double dans `new-tests.test.mjs` et `new-tests-lists.test.mjs` (RD18, exception acceptée).
- Oracle de la lecture des noms : environ 15 s par `npm test`, délai des contrôles porté à 600 s (RD4).

## 7. Suites
- F1 : TEC-96, remotes : choix du remote du fetch et du push et forme du push (`new` l. 39-40, 126, 129-130 ; `use` l. 41, 43-44 ; `follow-ups` l. 18, 62 ; `list` l. 14 ; `init` l. 90), voir l'inventaire de `decisions.md`.
- F2 : TEC-96, branches et bases : EPIC ouverts, point de départ d'un chantier, branche par défaut, base de la revue, branches de clôture (`new` l. 42, 48 ; `use` l. 42 ; `review` l. 34 ; `close` l. 23, 25, 28).
- F3 : TEC-96, état du dépôt : travail ou spec non commités, diff limité à `branch:`, dernier commit poussé, configuration du compagnon (`use` l. 27, 29 ; `review` l. 27, 28 ; `amend` l. 21 ; `init` l. 83).
- F4 : TEC-96, mesures du reviewer : tailles à la base et dans `HEAD`, fusions de la branche par défaut (`agents/reviewer.md` l. 28, 50).
- F5 : étendre aux agents l'interdiction de recoder une règle de la CLI (AD2, écarté de l'ADR 0026 par AC-4), dans un prochain ADR.
- F6 : fusionner les deux lecteurs lexicaux de JS si un contrat commun se dégage (RD3).
- F7 : mesurer le coût de l'oracle de `test-names.test.mjs` et le transmettre à EPIC-55 (RD4).
  - faite le 2026-12-24 : mesuré à la clôture d'EPIC-55 : test-names.test.mjs prend 3,5 s, lancé seul (Linux, 4 cœurs, Node 22.24.0) ; la durée sous Windows est suivie par EPIC-55/F1
- F8 : fusionner les imports en double des fichiers de tests à leur prochaine réouverture (RD18).
- F9 : rapatrier la règle OD9 dans `lib/new-tests.mjs` si un second appelant apparaît (RD15).
- F10 : l'ADR 0019 décrit comme ouverte la limite de la liste des tests nouveaux que TEC-95 a fermée : à reprendre par le prochain ADR qui le remplace.
- F11 : FIX-104, la trace d'acceptation d'un ADR prend `git user.name` (« Claude » en cloud), comme la signature : corrigée à la main ici (RD31).

## 8. Verdict de revue
Revues : tranche 1 (2), tranche 2 (2), tranche 3 (1), tranche 4 (2), tranche 5 (2), tranche 6 (2), chantier (2). Commit revu : 50cb0d9.

| Point | Traitement |
|---|---|
| RB1 | corrigé (b48723f) : deux lignes au tableau, sort TEC-96, comptes passés à 28 et 25 |
| RB2 | corrigé (634ffbf) : ajouté à la ligne de `init:95`, même sort ; compte passé à 29 |
| RB3 | corrigé (d65b917) : entrée datée, conséquence et option écartée |
| RD1 | spec amendée (aa80517) : `t.test` illisible à nom littéral, limites connues de la lecture nommées au § 3 et dans AC-2 comme écarts consignés dans `decisions.md` |
| RD2 | reporté (tranche 2) : classe Unicode (`\p{L}`, `\p{N}`) comme `test/helpers-source.mjs`, avec un test ajouté en tranche 2 (AC-2), plutôt qu'une cinquième réouverture des tests de la tranche 1 |
| RD3 | corrigé (f9c8957) : limite documentée dans `decisions.md` (contrats différents, `lib/` n'importe pas `test/`, fusion à proposer à TEC-96 ou à un REF), verdict du relecteur suivi |
| RD4 | corrigé (f9c8957) : coût et couplage assumés et documentés dans `decisions.md`, à mesurer et transmettre à EPIC-55, verdict du relecteur suivi |
| RD5 | corrigé (ca920c9) : fins de ligne normalisées avant la comparaison, test ajouté (67be66e) |
| RD6 | corrigé (ca920c9) : clé de comparaison distincte du nom affiché, test ajouté (67be66e) ; collision résiduelle par `\0` corrigée sous RD7 |
| RD7 | corrigé (cc6f365) : clé construite par `JSON.stringify`, sans collision possible |
| RD8 | reporté (tranche 4) : première ligne du stderr de git dans le message, avec un test, la tranche reprenant la commande et ses tests |
| RD9 | reporté (tranche 4) : `warning` exposé dans la sortie JSON, avec un test ; la prose de `write-tests` (tranche 5) l'affiche |
| RD10 | reporté (tranche 4) : message construit depuis `BASE_REF_CANDIDATES` |
| RD11 | reporté (tranche 4) : tests déplacés à l'identique dans `new-tests.test.mjs` à l'écriture des tests de la tranche 4, sans réouverture |
| RD12 | reporté (tranche 4) : variante tolérante exportée depuis `spec.mjs` |
| RD13 | corrigé (bd40435) |
| RD14 | corrigé (fbd1ffd) : messages construits depuis `BASE_REF_CANDIDATE_NAMES` |
| RD15 | exception acceptée (Didier, 2026-12-09) : verdict suivi, réouverture disproportionnée ; consignée (bd40435), à rapatrier si un second appelant apparaît |
| RD16 | corrigé (bd40435) : limite documentée dans `decisions.md` |
| RD17 | corrigé (fbd1ffd) : ligne `fatal:` ou `error:` d'abord, `shortRef` partagée |
| RD18 | exception acceptée (Didier, 2026-12-09) : verdict suivi, sans effet, à fusionner à une prochaine réouverture |
| RD19 | corrigé (303b53c) : `shortRef` retirée, `shortRefName` utilisée |
| RD20 | corrigé (bc9d645) : trois lignes, chacune avec les tests de `integration.test.mjs` et `integration-git.test.mjs` qui la couvrent |
| RD21 | corrigé (418fa62) : les deux listes de `atelier new-tests --json` |
| RD22 | corrigé (418fa62) : motif indicatif, la règle de relecture vaut quel qu'il soit |
| RD23 | corrigé (bc9d645) : entrée datée qui annule la phrase par renvoi à OD17 |
| RD24 | corrigé (ad70e71) : `integrationRefChoice` et `baseRefChoiceOf`, test I ajouté au cas « seulement distante » |
| RD25 | corrigé (634ffbf) |
| RD26 | corrigé (634ffbf) : `amend` après `review:34`, `init:83` avant `init:90` |
| RD27 | corrigé (d65b917) |
| RD28 | corrigé (3b8bba4) : test déclaré par un utilitaire, lien symbolique |
| RD29 | corrigé (55daa53) : ADR 0026 accepté (6413ac7), renvois passés à 0026, règle sur git ajoutée aux Conventions |
| RD30 | corrigé (50cb0d9) |
| RD31 | corrigé (50cb0d9) : « Opack », comme les signatures ; cause renvoyée à FIX-104 |

- Verdict : accepté
- Validé par : Didier
- Date : 2026-12-09
