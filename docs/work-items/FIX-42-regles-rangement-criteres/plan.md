# Plan : FIX-42 Règles de rangement des tests et du code, critères des TEC et REF

## Approche
<!-- 2 à 5 lignes : la solution retenue et pourquoi elle plutôt qu'une autre. -->
Aucun code nouveau hors du vocabulaire : `check-spec` hérite des trois clés ajoutées à `VOCABULARY.criteria`. Le reste est fait de consignes (skills et agents), protégées par des tests par mots-clés courts, comme ceux de FEAT-30. Une tranche par nature de livrable : la règle, puis les consignes, puis le site et la version.

## Fichiers et couches touchés
<!-- - chemin : rôle du changement -->
- `plugins/atelier/lib/vocabulary.mjs` : `criteria` gagne `TEC`, `REF` et `EPIC`.
- `plugins/atelier/test/spec.test.mjs` : tests de AC-1 à AC-3.
- `plugins/atelier/test/helpers.mjs` : le corps TEC « complet » reçoit un `AC-1` (la règle change).
- `plugins/atelier/test/vocabulary.test.mjs` : le `deepEqual` de `criteria` reçoit les trois clés.
- `plugins/atelier/skills/write-tests/SKILL.md`, `plugins/atelier/skills/build/SKILL.md`, `plugins/atelier/agents/implementer.md` : rangement par domaine, scission, étiquette et son repli.
- `plugins/atelier/agents/reviewer.md` : taille, renommages, mélange de domaines, AC vérifié hors test.
- `plugins/atelier/test/docs-placement.test.mjs` (nouveau) : tests de AC-4 à AC-7. `docs.test.mjs` (311 lignes) dépasserait 400 lignes.
- `plugins/atelier/skills/new/SKILL.md`, `plugins/atelier/agents/spec-critic.md`, `plugins/atelier/templates/spec-feat.md` : critère vérifié hors test admis (AC-7 et point 6 de la §4, amendements) ; `plugins/atelier/skills/amend/SKILL.md` : ajouter un `AC-1` à une spec signée sans critère (RD1).
- `site/cycle/tests.md`, `site/cycle/implementation.md`, `site/cycle/revue.md`, `site/cycle/signature.md`, `site/fondations/types.md`, `site/cycle/intention.md`, `site/cycle/amendement.md` : mêmes règles.
- `plugins/atelier/.claude-plugin/plugin.json` : version mineure (0.12.0).

## Tranches
<!-- Une entrée numérotée de premier niveau par tranche, dans l'ordre : atelier y lit le nombre de tranches.
Chaque tranche : livrable seule, relisible en moins de 15 minutes ; tests, build et revue se font par tranche.
Une tranche garde son numéro ; on ne retire du plan que des tranches à venir.
Chaque tranche déclare son TDD : une tranche qui n'a rien à tester (doc, site, version) se déclare « TDD : non » ; « TDD : oui » exige au moins un AC.
1. <tranche> — AC couverts : AC-1, AC-2 — TDD : oui|non -->
1. check-spec exige des AC pour TEC, REF et EPIC — AC couverts : AC-1, AC-2, AC-3 — TDD : oui
2. Consignes de rangement et grille du reviewer — AC couverts : AC-4, AC-5, AC-6, AC-7 — TDD : oui
3. Site, template `spec-feat.md` et version — AC couverts : aucun — TDD : non

## Risques et points d'attention
<!-- - risque : parade -->
- FEAT-43 (lot 4) touche aussi `reviewer.md` et monte la version : le second fusionné refusionne `main` et reprend le numéro de version. Les deux ajouts sont indépendants.
- Tests par motifs trop rigides : mots-clés courts (« 400 », `--find-renames`, « domaine », « déplace »), pas de phrases entières.
- La note de version signale qu'une spec TEC, REF ou EPIC en brouillon sans critère numéroté sera refusée à la signature.
