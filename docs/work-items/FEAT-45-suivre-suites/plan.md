# Plan : FEAT-45 Suivre les suites des chantiers

## Approche
<!-- 2 à 5 lignes : la solution retenue et pourquoi elle plutôt qu'une autre. -->

Un domaine pur `lib/follow-ups.mjs` (tests dans `test/follow-ups.test.mjs`) lit la section « Suites » d'un bilan, ses lignes de fermeture et les références `<ID>/Fn`, calcule l'état d'une suite et contrôle la section à la clôture. `lib/cli/follow-ups.mjs` réutilise l'index des chantiers (`workItemIndex` : statut dans l'arbre courant, en-têtes des autres branches, donc leurs `rel_origin`) ; seule la lecture de `report.md` dans l'arbre courant est nouvelle. Les branchements restent minces : `relations.mjs` accepte `<ID>/Fn` dans `rel_origin`, `cli/spec.mjs` ajoute le contrôle des références, `cli/close.mjs` lit le bilan. Base : `main` après la fusion de FIX-42.

## Fichiers et couches touchés
<!-- - chemin : rôle du changement -->

- `plugins/atelier/lib/follow-ups.mjs` (nouveau) : identifiant `Fn`, référence `<ID>/Fn`, lecture de la section, lignes de fermeture, état d'une suite, problèmes de la section à la clôture, sélection et tri pour la commande.
- `plugins/atelier/lib/vocabulary.mjs` : titres « Dette assumée », « Suites », ancien titre « Dette et suites », mots-clés « écartée », « faite », « Aucune. ».
- `plugins/atelier/lib/relations.mjs` : `rel_origin` accepte `<ID>/Fn` (aujourd'hui « mal formé »), auto-citation refusée.
- `plugins/atelier/lib/cli/spec.mjs`, `plugins/atelier/lib/cli/relations.mjs` : contrôle des références dans `check-spec`, lecture du bilan de l'arbre courant.
- `plugins/atelier/lib/close.mjs`, `plugins/atelier/lib/cli/close.mjs` : contrôle de la section « Suites » sur la copie de travail de `report.md`.
- `plugins/atelier/lib/cli/follow-ups.mjs` (nouveau), `plugins/atelier/lib/cli.mjs` : commande `follow-ups` et `--json`.
- `plugins/atelier/test/follow-ups*.test.mjs` (nouveaux), `plugins/atelier/test/docs.test.mjs` : tests.
- `docs/work-items/*/report.md` : migration des 31 bilans.
- `plugins/atelier/templates/report.md`, `templates/review.md`, skills `close`, `new`, `review` ; site `reference/nomenclature.md`, `reference/commandes.md`, `cycle/cloture.md`, `cycle/revue.md`, `reference/glossaire.md` ; `plugin.json` (version mineure).

## Tranches
<!-- Une entrée numérotée de premier niveau par tranche, dans l'ordre : atelier y lit le nombre de tranches.
Chaque tranche : livrable seule, relisible en moins de 15 minutes ; tests, build et revue se font par tranche.
Une tranche garde son numéro ; on ne retire du plan que des tranches à venir.
Chaque tranche déclare son TDD : une tranche qui n'a rien à tester (doc, site, version) se déclare « TDD : non » ; « TDD : oui » exige au moins un AC.
1. <tranche> — AC couverts : AC-1, AC-2 — TDD : oui|non -->

1. Lecture et état : section « Suites », texte et sous-éléments, lignes de fermeture bien ou mal formées, priorité des états avec un ou plusieurs chantiers citants, termes du vocabulaire — AC couverts : AC-1, AC-2, AC-3, AC-4 — TDD : oui
2. Contrôles : `rel_origin` accepte `<ID>/Fn`, `check-spec` vérifie la référence dans le bilan de l'arbre courant, `close-check` lit `report.md` et applique les règles de la section — AC couverts : AC-6, AC-7 — TDD : oui
3. Commande `atelier follow-ups` : sélection des chantiers `done`, tri, sortie texte avec « ici » ou les branches, `--json`, lignes mal formées signalées — AC couverts : AC-5 — TDD : oui
4. Migration des bilans, textes et site : test qui applique le contrôle de clôture à tous les bilans de `main`, tableau de répartition puce par puce validé par Didier, puis migration ; templates `report.md` et `review.md`, skills `close`, `new` et `review`, nomenclature, commandes, pages clôture et revue, glossaire, commande `/atelier:follow-ups` (AC-11, ajoutée par amendement), avec leurs tests (tests rouverts), version mineure — AC couverts : AC-8, AC-9, AC-10, AC-11 — TDD : oui

## Risques et points d'attention
<!-- - risque : parade -->

- Conflits avec FIX-42 (`vocabulary.mjs`, skill `new`) : tests de la tranche 1 écrits après sa fusion, `main` fusionnée juste avant.
- Branche ouverte avant FEAT-45 avec un bilan à l'ancien format : le test de la tranche 4 échouerait après sa fusion ; `close-check` la refuse avant, et elle répartit son bilan en fusionnant `main`.
- Répartition contestable dans la migration : rien n'est écrit sans l'accord de Didier sur le tableau.
- Lecture de `report.md` hors index : limitée à l'arbre courant, une lecture de fichier par bilan, aucune lecture git supplémentaire (§6 de la spec).
