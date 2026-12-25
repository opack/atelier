# Plan : FEAT-109 Rendre les relectures obligatoires

## Approche
<!-- 2 à 5 lignes : la solution retenue et pourquoi elle plutôt qu'une autre. -->
Un domaine pur `review-traces` porte les règles de trace (quel relecteur s'enregistre à quelle étape, quelles valeurs écrire, quelle trace manque) ; les commandes gardées l'appellent. La commande `atelier record-review <spec-critic|test-reviewer|overfit-checker> [--adr NNNN]` écrit quatre champs d'en-tête, un par trace : `spec_reviewed_at`, `tests_reviewed_at`, `overfit_checked_at` (dates) et `adrs_reviewed` (numéros sans doublon), plus simples à protéger et à effacer qu'un champ composé. `reopen-tests` et le passage de tranche par `set-reviewed` vident les traces devenues sans objet. La lecture des portées de `review.md` reste hors de `reviewPointProblems`, pour que `close-check` ne change pas. Aucun hook, aucun `git` de plus, sauf le test d'ascendance d'AC-22.

## Fichiers et couches touchés
<!-- - chemin : rôle du changement -->
- `plugins/atelier/lib/review-traces.mjs`, `lib/cli/review-traces.mjs`, `lib/cli.mjs` : domaine et commande `record-review`.
- `lib/write-guard.mjs` : les quatre champs dans `COMMAND_SPEC_FIELDS`.
- `lib/vocabulary.mjs` : « Revue », portées « tranche », « chantier », « ensemble », « Commit revu ».
- `lib/review-points.mjs` (ou un sous-domaine `review-sections` au-delà de 400 lignes), `lib/review.mjs`, `lib/cli/review.mjs` : sections par portée, AC-22.
- `lib/review-points-validation.mjs` : titres de revue lus par `review-sections` (tranche 10, après la fusion de main 0.32.0 : voir `decisions.md`).
- `lib/tdd.mjs`, `lib/cli/tdd.mjs` : garde du gel, effacements.
- `lib/cli/spec.mjs` : garde de la signature.
- `lib/cli/adr.mjs` : garde de l'acceptation, refus en code 2 ; `--check` n'exige pas la trace.
- `lib/next-step.mjs`, `lib/cli/next-step.mjs` : `reviewTraces`, `head`, prochaine étape et `nextCommand`.
- `plugins/atelier/test/` : `review-traces.test.mjs`, `review-sections.test.mjs`, ajouts dans les fichiers de domaine, `helpers.mjs`, migration des fixtures.
- Skills `sign`, `write-tests`, `build`, `adr`, `review` ; `agents/test-reviewer.md` ; `templates/review.md`.
- Site : `cycle/signature`, `cycle/tests`, `cycle/implementation`, `cycle/revue`, `fondations/supervision`, `agent/modes`, `reference/commandes`, `reference/limites`, page du process.
- `plugins/atelier/.claude-plugin/plugin.json` : version minor.

## Tranches
<!-- Une entrée numérotée de premier niveau par tranche, dans l'ordre : atelier y lit le nombre de tranches.
Chaque tranche : livrable seule, relisible en moins de 15 minutes ; tests, build et revue se font par tranche.
Une tranche garde son numéro ; on ne retire du plan que des tranches à venir.
Chaque tranche déclare son TDD : une tranche qui n'a rien à tester (doc, site, version) se déclare « TDD : non » ; « TDD : oui » exige au moins un AC.
1. <tranche> — AC couverts : AC-1, AC-2 — TDD : oui|non -->
1. Commande `record-review`, champs de trace protégés par la garde, `reviewTraces` dans `status --json` — AC couverts : AC-1, AC-4, AC-5, AC-23 — TDD : oui
2. Migration des tests existants : traces et sections de revue à portée et vrai commit dans les fixtures et `helpers.mjs`, sans changer ce qu'ils vérifient — AC couverts : aucun — TDD : non
3. `sign` exige la trace de la spec ; débrayage sans effet — AC couverts : AC-2, AC-3, AC-16, AC-17 — TDD : oui
4. `freeze-tests` exige la trace des tests ; effacements par `reopen-tests` et par `set-reviewed` — AC couverts : AC-6, AC-7, AC-8, AC-16 — TDD : oui
5. `set-reviewed` exige la vérification du surapprentissage d'une tranche TDD — AC couverts : AC-9, AC-10, AC-16 — TDD : oui
6. `set-reviewed` exige une section de la portée en cours, portées lues par `VOCABULARY` — AC couverts : AC-11, AC-12, AC-13, AC-14, AC-16 — TDD : oui
7. Revue du chantier périmée : nouvelle section postérieure exigée, `head` fourni par `status --json` — AC couverts : AC-22 — TDD : oui
8. `adr accept` exige la trace de l'ADR (code 2) — AC couverts : AC-15, AC-16 — TDD : oui
9. Prochaine étape et `nextCommand` selon la trace manquante — AC couverts : AC-18 — TDD : oui
10. Skills, agent `test-reviewer`, modèle `review.md`, site, acceptation des ADR 0035 et 0036, `npm run version:minor` — AC couverts : AC-19, AC-20, AC-21 — TDD : non

## Risques et points d'attention
<!-- - risque : parade -->
- Environ 120 appels existants (`sign`, `freeze-tests`, `set-reviewed`, `adr accept`) cassent dès qu'une garde arrive : la tranche 2, sans TDD donc sans contrôle de lignes retirées au gel, migre fixtures et helpers d'un coup, avant toute garde ; ensuite, seulement des ajouts. Toute assertion changée revient à l'utilisateur (`full`), avec une entrée dans `decisions.md`. Tranche à relire ligne à ligne.
- `close-check` partage `reviewPointProblems` : le refus d'un titre mal formé reste dans une fonction séparée ; un test vérifie que `close-check` ne change pas (AC-17).
- Dans `write-tests`, la trace des tests doit être commitée avant le commit des tests, sinon `freeze-tests` refuse (« le dernier commit ne contient aucun fichier de test »).
- Une réécriture du brouillon par `Write` qui oublierait un champ de trace sera refusée par la garde : le message nomme le champ.
- FIX-58, FIX-104 et TEC-102 touchent les mêmes commandes : le second à fusionner rebase ; si FIX-58 gèle les tranches « TDD : non » avant, la tranche 2 se refait autrement.
- Après la livraison, tout chantier en cours enregistre ses relectures et renomme ses titres de `review.md` sans portée : à écrire dans la note de PR.
- À relire ligne à ligne : `COMMAND_SPEC_FIELDS`, les effacements de `setReviewedUpdate` et `reopen-tests`, l'ordre des refus dans `setReviewedRefusal`, le test d'ascendance d'AC-22.
