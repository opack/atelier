# Plan : TEC-80 Retirer les tests de chantier restants

## Approche
<!-- 2 à 5 lignes : la solution retenue et pourquoi elle plutôt qu'une autre. -->
Le chantier ne touche que `plugins/atelier/test/`, rien dans `lib/`. Les tranches suivent les catégories du §3 de la spec ; tout ce qui ne dépend pas de TEC-95 passe d'abord, `architecture.test.mjs` et le recensement de l'AC-4 en dernier, sur `main` à jour après la fusion de TEC-95. Pour chaque test retiré ou réduit, la tranche note le test qui garde la moitié positive (AC-2), repris au bilan. Le recensement de l'AC-4 se fait à la main (recherche et lecture) : il n'est pas commité comme test (AC-3), sa commande et son résultat vont au bilan. Un test réduit garde son étiquette `[ID AC-x]` d'origine ; seul son nom change.

## Fichiers et couches touchés
<!-- - chemin : rôle du changement -->
- `plugins/atelier/test/migration.test.mjs`, `architecture-old-names.test.mjs` : supprimés.
- `review-names.test.mjs`, `identifiers-work-items.test.mjs`, `criteria.test.mjs`, `architecture-names.test.mjs`, `identifiers.test.mjs` : tests A retirés, réduits ou réécrits, renommés ; commentaires d'en-tête alignés (amendement du 2026-12-09).
- `vocabulary.test.mjs` : instantanés et doublons retirés, ordre des traitements sur les clés, invariant des critères ajouté, imports devenus inutiles retirés.
- `common.test.mjs` : reçoit le test d'`escapeRegExp`.
- `band-mod-footer`, `next-step`, `tdd-slice`, `checks`, `review`, `list-open`, `list-versions`, `plan`, `identifiers` (`.test.mjs`) : renommages seulement.
- `architecture.test.mjs` : règle `RETIRED_CRITERION_ID` retirée, test « une ancienne forme est refusée » réduit et renommé, sur la version issue de TEC-95.
- Tous les fichiers restent sous 400 lignes (le plus gros, `next-step.test.mjs`, 330 lignes, n'est que renommé).

## Tranches
<!-- Une entrée numérotée de premier niveau par tranche, dans l'ordre : atelier y lit le nombre de tranches.
Chaque tranche : livrable seule, relisible en moins de 15 minutes ; tests, build et revue se font par tranche.
Une tranche garde son numéro ; on ne retire du plan que des tranches à venir.
Chaque tranche déclare son TDD : une tranche qui n'a rien à tester (doc, site, version) se déclare « TDD : non » ; « TDD : oui » exige au moins un AC.
1. <tranche> — AC couverts : AC-1, AC-2 — TDD : oui|non -->
1. Catégorie A hors `architecture.test.mjs` : suppression de `migration.test.mjs` et `architecture-old-names.test.mjs` (dans la même tranche que les exemples `CA-` de `criteria.test.mjs`, que `migration.test.mjs` cherche), réductions, réécritures et renommages dans `review-names`, `identifiers-work-items`, `criteria`, `architecture-names`, `identifiers` — AC couverts : AC-1, AC-2, AC-3 — TDD : non
2. Catégorie D : `vocabulary.test.mjs` (instantanés et doublons retirés, ordre sur les clés, invariant des critères) et `escapeRegExp` vers `common.test.mjs` — AC couverts : AC-1, AC-2, AC-3, AC-5 — TDD : non
3. Renommages par le comportement : onze noms de tests et trois `describe`, étiquettes inchangées — AC couverts : AC-1 — TDD : non
4. `architecture.test.mjs` et recensement final, après la fusion de TEC-95 : retrait de `RETIRED_CRITERION_ID`, réduction et renommage du test « une ancienne forme est refusée », recensement de l'AC-4 sur `main` à jour et traitement de tout test A ou D apparu depuis hors lot 4 — AC couverts : AC-1, AC-2, AC-3, AC-4 — TDD : non

## Risques et points d'attention
<!-- - risque : parade -->
- Un comportement positif perd son seul test (AC-2) : pour chaque retrait, citer le test qui garde la moitié positive (« sans AC couvert » : `plan.test.mjs` ; lecture par défaut de `docs/work-items` : `identifiers-work-items.test.mjs` ; `isTreatment` : `review-points-checks.test.mjs` ; `parseReviewPoints` : `review-points-reading.test.mjs`) ; le refus d'un template inconnu est réécrit, pas retiré (amendement du 2026-12-09).
- Conflit avec une branche en cours : au début de chaque tranche, `git diff origin/main...<branche> -- <fichiers de la tranche>` sur toutes les branches distantes ; la tranche 4 ne se construit pas avant la fusion de TEC-95.
- Étiquettes trompeuses : un test réduit qui garde `[TEC-39 AC-1, AC-4]` ou `[FEAT-53 AC-13]` peut ne plus couvrir tous les AC cités ; vérifier en revue, choix consigné dans `decisions.md`.
- Refus d'une étiquette `[FEAT-4 CA-3]` : sans `RETIRED_CRITERION_ID`, il n'est plus testé, comme le veut la spec ; aucune assertion d'absence ajoutée (AC-3).
