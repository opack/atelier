# Plan : FEAT-47 Conventions de branche et de commit déclarées

## Approche
<!-- 2 à 5 lignes : la solution retenue et pourquoi elle plutôt qu'une autre. -->
Un domaine pur `lib/conventions.mjs` porte tout ce qui touche aux modèles : valeurs par défaut, validation des modèles et des valeurs, construction d'un nom de branche ou d'un sujet, test d'un sujet contre un modèle (expression régulière construite à partir du modèle, texte littéral échappé), extraction de l'identifiant d'un sujet, rendu de la section Process. `lib/cli/conventions.mjs` porte les commandes `atelier conventions branch|commit|reserves-id` et `atelier check-commits` (lecture du `git log`, en-têtes `branch:` des chantiers). Les skills ne substituent plus rien eux-mêmes : ils appellent ces commandes. On avance du cœur (modèles) vers la vérification, puis la réservation, puis les textes de la CLI, et les textes des skills et du site en dernier.

## Fichiers et couches touchés
<!-- - chemin : rôle du changement -->
- `plugins/atelier/lib/conventions.mjs` (nouveau) : logique pure des conventions.
- `plugins/atelier/lib/cli/conventions.mjs` (nouveau) : `conventions`, `check-commits`.
- `plugins/atelier/lib/cli.mjs` : table des commandes.
- `plugins/atelier/lib/common.mjs` : `DEFAULT_CONFIG` (conventions par défaut), `FIXED_NAMES` (`commitScope` scindé en prefix `docs` et scope `work-items`).
- `plugins/atelier/lib/cli/next-step.mjs` : `conventions` dans `status --json`.
- `plugins/atelier/lib/identifiers.mjs`, `plugins/atelier/lib/cli/identifiers.mjs` : `next-id` lit les sujets au format déclaré.
- `plugins/atelier/lib/review.mjs` : indication de commit de `set-reviewed`.
- `plugins/atelier/lib/integration.mjs` : message de divergence.
- `plugins/atelier/lib/docs.mjs`, `plugins/atelier/lib/cli/docs.mjs` : section Process rendue (`template process`, `check-process`).
- `plugins/atelier/lib/vocabulary.mjs` : formulations du cas `null`.
- `plugins/atelier/templates/process.md` : défauts en clair, remplacés au rendu.
- `plugins/atelier/skills/{new,use,sign,amend,plan,write-tests,build,review,close,init}/SKILL.md`, `plugins/atelier/agents/reviewer.md` : conventions appliquées par les commandes, `check-commits`, `git merge --no-edit`.
- `plugins/atelier/test/` : `conventions.test.mjs`, `conventions-commits.test.mjs` (et sous-domaines si besoin), ajouts dans les tests de `identifiers`, `review`, `docs`, `integration`, `architecture-names`.
- `site/` (pages qui citent les formats, configuration, commandes, limites), `README.md`, `plugins/atelier/.claude-plugin/plugin.json` (0.18.0).

## Tranches
<!-- Une entrée numérotée de premier niveau par tranche, dans l'ordre : atelier y lit le nombre de tranches.
Chaque tranche : livrable seule, relisible en moins de 15 minutes ; tests, build et revue se font par tranche.
Une tranche garde son numéro ; on ne retire du plan que des tranches à venir.
Chaque tranche déclare son TDD : une tranche qui n'a rien à tester (doc, site, version) se déclare « TDD : non » ; « TDD : oui » exige au moins un AC.
1. <tranche> — AC couverts : AC-1, AC-2 — TDD : oui|non -->
1. Modèles et construction : valeurs par défaut, validation des modèles et des valeurs, `atelier conventions branch|commit`, `conventions` dans `status --json`, garde d'écriture non bloquée par une configuration fautive, scission de `FIXED_NAMES.commitScope` — AC couverts : AC-1, AC-2, AC-3, AC-4, AC-5, AC-6 — TDD : oui
2. Vérification des commits : test d'un sujet contre un modèle (tolérance `Revert` / `fixup!`), `atelier check-commits` (plage depuis la base ou le commit de la spec, fusions exclues, identifiants des chantiers dont `branch:` porte la branche, codes 0, 1 et 2) — AC couverts : AC-7, AC-8, AC-9, AC-10 — TDD : oui
3. Réservation de l'identifiant : `next-id` lit les sujets au format déclaré, `atelier conventions reserves-id` — AC couverts : AC-11, AC-17 — TDD : oui
4. Textes de la CLI : indication de commit de `set-reviewed`, section Process rendue (`template process`, `check-process`, formulations `null` dans `VOCABULARY`), message de divergence sans message de commit imposé — AC couverts : AC-12, AC-13, AC-14 — TDD : oui
5. Skills, reviewer, site, README, dispense des commits de fermeture de suite dans `check-commits` et version 0.18.0 — AC couverts : AC-15, AC-16, AC-18 — TDD : non

## Risques et points d'attention
<!-- - risque : parade -->
- `test/helpers.mjs` est à 400 lignes : les utilitaires git des nouveaux tests (commits aux sujets choisis, chantiers au `branch:` partagé) restent dans les fichiers de test du domaine ; s'ils doivent être partagés, scinder d'abord `helpers.mjs`.
- Version : montée dans la tranche 5 (0.18.0), pas après la revue (elle la périmerait).
- À relire ligne à ligne : la construction de l'expression régulière (échappement, variables adjacentes, `<ID>` exact) et la plage de commits de `check-commits` (branche d'intégration, base introuvable ou divergée).
- Tranches menées chacune dans son propre fil, l'une après l'autre sur la même branche : chaque fil part de la branche poussée, relance `atelier use FEAT-47` (pointeur local) et utilise la CLI de la branche (`node plugins/atelier/bin/atelier`) tant que le plugin installé est plus ancien.
