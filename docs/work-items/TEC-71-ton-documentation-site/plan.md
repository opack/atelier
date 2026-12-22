# Plan : TEC-71 Ton de documentation pour le site

## Approche
<!-- 2 à 5 lignes : la solution retenue et pourquoi elle plutôt qu'une autre. -->

L'ADR du style est écrit d'abord (statut « proposée ») avec son renvoi dans `CLAUDE.md` : chaque réécriture suit une règle écrite, ajustable tant que l'ADR n'est pas accepté. Le garde-fou vient ensuite, avec une liste temporaire `PAGES_NOT_YET_REWRITTEN` (les 35 pages au départ, `agent/autopilot.md` ajouté en tranche 3) : les marqueurs de ton sont contrôlés sur toutes les pages hors de la liste ; chaque tranche de réécriture retire ses pages de la liste, la dernière supprime la liste et fait accepter l'ADR. La réécriture suit l'ordre de la barre latérale, par groupes relisibles en une revue, pour que AC-2 (aucune règle perdue) se vérifie page par page.

Les détecteurs vivent dans le fichier de test (comme `oldNamesIn` dans `architecture-old-names.test.mjs`) : blocs de code à 3 ou 4 backticks ignorés (templates inclus dans `reference/templates.md`), code en ligne masqué en gardant les numéros de ligne. Les ancres sont déjà contrôlées par `[TEC-76 AC-2]` (`docs-contracts.test.mjs`) : le garde-fou ne les reprend pas.

## Fichiers et couches touchés
<!-- - chemin : rôle du changement -->

- `site/**/*.md` (35 pages, front matter de `index.md` compris) : réécriture de la forme.
- `site/.vitepress/config.mjs` : entrée de barre latérale « Pourquoi atelier ? ».
- `docs/adr/0049-style-d-ecriture-du-site.md` : ADR du style, numéro 0049 réservé dès sa création en tranche 1 (ADR 0047), à revérifier avant la fusion.
- `CLAUDE.md`, section « Conventions » : renvoi vers l'ADR.
- `plugins/atelier/test/docs-style.test.mjs` (nouveau) : garde-fou `[TEC-71 AC-4]` ; fichier à part : le style est un sous-domaine de `docs`, distinct des contrats (`docs-contracts`).
- `docs/work-items/TEC-71-ton-documentation-site/decisions.md` : choix de style tranchés en cours de route, tests adaptés (AC-6).

Aucun fichier de `lib/`, des skills, des agents ni des templates.

## Tranches
<!-- Une entrée numérotée de premier niveau par tranche, dans l'ordre : atelier y lit le nombre de tranches.
Chaque tranche : livrable seule, relisible en moins de 15 minutes ; tests, build et revue se font par tranche.
Une tranche garde son numéro ; on ne retire du plan que des tranches à venir.
Chaque tranche déclare son TDD : une tranche qui n'a rien à tester (doc, site, version) se déclare « TDD : non » ; « TDD : oui » exige au moins un AC.
1. <tranche> — AC couverts : AC-1, AC-2 — TDD : oui|non -->

1. ADR du style (statut « proposée » : règles du §1, alternatives rejetées, garde-fou et ses limites) et renvoi dans `CLAUDE.md` — AC couverts : AC-5 — TDD : non
   - L'acceptation de l'ADR vient en tranche 9.
2. Garde-fou `docs-style.test.mjs` avec la liste temporaire `PAGES_NOT_YET_REWRITTEN` — AC couverts : AC-4, AC-6 — TDD : non
   - Pas de TDD : les détecteurs vivent dans le fichier de test (`plugins/atelier/test/**` est dans `testPaths`), la phase d'implémentation ne pourrait pas les écrire.
   - Faux positifs « ez » à vérifier sur le site actuel (« chez », « assez ») ; vérifier aussi le SVG et le `<style>` de `guide/vue-ensemble.md`.
3. Étalonnage : `index.md` (front matter), `guide/pourquoi.md`, `guide/demarrage-rapide.md`, `guide/vue-ensemble.md`, `guide/commande-reduite.md`, `config.mjs` ; ajout de `agent/autopilot.md` à `PAGES_NOT_YET_REWRITTEN` et seuil du garde-fou à 35 pages (fusion de `main` du 2026-12-21, amendement du même jour) — AC couverts : AC-1, AC-2, AC-3, AC-6 — TDD : non
   - Ce que l'utilisateur tranche ici va dans `decisions.md` et, si besoin, dans l'ADR.
   - « Pourquoi atelier ? » change à trois endroits : H1, barre latérale, bouton de `index.md`. Colonne « Vous » du tableau de `vue-ensemble.md`.
   - Tests : aucun ne cite ces pages ; règles générales seulement (pas de « tour » au sens de passage de revue, FEAT-7 AC-27 ; pas de `CA-n`, TEC-37 AC-6 ; pas de « Dette et suites », FEAT-45 AC-8). Dans `config.mjs`, garder `text: 'Référence'` suivi de `/reference/nomenclature` (TEC-37 AC-7).
4. Fondations : `principes`, `chantier`, `types`, `trace`, `supervision` — AC couverts : AC-1, AC-2, AC-3, AC-6 — TDD : non
   - Tests : `docs.test.mjs` FEAT-4 AC-13 (`/Six types/`, `/^## EPIC/m` dans `types.md`), FEAT-21 AC-12 (branche d'intégration dans `chantier.md` et `types.md`).
   - Ancres visées ailleurs : `types#epic-a-branche-d-integration`, `chantier#relations-entre-chantiers`, `chantier#le-chantier-actif`.
5. Cycle 1 à 5 : `intention`, `signature`, `conception`, `tests`, `implementation` — AC couverts : AC-1, AC-2, AC-3, AC-6 — TDD : non
   - Tests : `docs.test.mjs` FEAT-30 AC-7 (liens `revue#bilan-de-chaque-point`, `revue#relance` dans `signature.md` et `implementation.md` ; `/option la moins chère/` dans `implementation.md`), FEAT-21 AC-12 (`conception.md`), FEAT-43 AC-7 (`/accepte une ligne de test[^]*réapparaît ajoutée ailleurs/`, `/autre fichier de tests/` dans `tests.md`) ; `agent-settings-docs.test.mjs` FEAT-49 AC-5 (`` `planner` `` dans `conception.md`, ni « mode plan » ni `opusplan`).
   - Titre d'encadré « Seul votre « oui » vaut signature » à réécrire. Ancres visées ailleurs : `tests#ou-ranger-les-tests`, `implementation#ou-ranger-le-code`.
   - Tests : `docs-slices-no-code.test.mjs` TEC-64 AC-11 : un paragraphe de `conception.md` contient « sans livrable de code », `spec.md` et `review.md`.
6. Cycle 6, 7 et annexes : `revue`, `cloture`, `amendement`, `correction`, `debrayage` — AC couverts : AC-1, AC-2, AC-3, AC-6 — TDD : non
   - Tests : `docs.test.mjs` FEAT-30 AC-7 sur `revue.md` (`### Bilan de chaque point`, « coût de la non-correction », « silencieux », « option la moins chère », `### Relance`, « que s’il est bloquant », « idées »), FEAT-21 AC-12 (`revue.md`, `cloture.md`, « revue d’ensemble »), FEAT-7 AC-27 (jamais « à chaque tour », « tour de revue ») ; `docs-follow-ups.test.mjs` FEAT-45 AC-8 (`cloture.md` sans « Dette et suites »).
   - Ancres visées ailleurs : `revue#_3-traiter-chaque-point`, `revue#_4-consigner-valider-passer-a-la-suite`, `revue#bilan-de-chaque-point`, `revue#relance`, `cloture#cloture-d-un-spike`.
   - Tests : `docs-slices-no-code.test.mjs` TEC-64 AC-11 : un paragraphe de `revue.md` contient « tranche vide » et « sans livrable de code ».
7. Préparer le projet et Travailler avec l'agent : `pret-pour-ia`, `installation`, `compagnon`, `modes`, `sessions`, `revue`, `responsabilites`, `collaborer`, `autopilot` — AC couverts : AC-1, AC-2, AC-3, AC-6 — TDD : non
   - Tests : `agent-settings-docs.test.mjs` FEAT-27 AC-14 (`/plugin configure atelier`, « argument de la commande », « Valeurs recommandées » dans `modes.md`), FEAT-49 AC-5 (ligne `` `planner` `` avec `` `opus` `` et `` `high` ``, pas d'`opusplan`) ; `agent-settings.test.mjs` FEAT-27 AC-10 (lignes du tableau des défauts de `modes.md`).
   - Ancres visées ailleurs : `installation#dans-une-session-cloud` (devenue `installation#installation-dans-une-session-cloud`), `installation#mettre-a-jour` (aussi visée par la nav de `config.mjs` : garder le titre « Mettre à jour »), `pret-pour-ia#les-regles-par-dossier-claude-rules`.
   - Sections « Mise à jour vers 0.11 », « 0.16 » et « 0.29 » d'`installation.md` retirées (amendement du 2026-12-22), après vérification que chaque règle encore actuelle se lit ailleurs.
   - Tests : `docs-slices-no-code.test.mjs` TEC-64 AC-11 : un paragraphe de `compagnon.md` ou de `reference/limites.md` (tranche 8) contient « sans livrable de code » et « compagnon ».
   - `autopilot.md` (FEAT-79) : page ajoutée après la conception, aucun test ne la cite au 2026-12-21 (à revérifier au début de la tranche).
8. Référence dense : `configuration`, `limites` — AC couverts : AC-1, AC-2, AC-3, AC-6 — TDD : non
   - Retirer les sections « Mise à jour vers 0.11 », « 0.16 » et « 0.18 » de `configuration.md` (amendement du 2026-12-22) ; vérifier avant que chaque règle encore actuelle se lit ailleurs sur le site, sinon la déplacer.
   - Tests : `agent-settings-docs.test.mjs` FEAT-27 AC-14 (8 options en backticks dans `configuration.md`, lien `](../agent/modes…)`, `CLAUDE_CODE_EFFORT_LEVEL` et `CLAUDE_CODE_SUBAGENT_MODEL_FORCE` dans `limites.md`), FEAT-49 AC-5 (`planner_model`, `planner_effort`, pas d'`opusplan`).
   - Ancres visées ailleurs : `configuration#garde-d-ecriture`, `#bandeau-d-etat`, `#statut-en-fin-de-reponse`, `#claude-atelier-json`, `#conventions-de-branche-et-de-commit` ; `limites#la-version-de-git`, `#la-version-de-claude-code`, `#l-identifiant-non-reserve`, `#le-pied-de-reponse`, `#les-arguments-sous-powershell-et-cmd`.
   - Tests : `docs-slices-no-code.test.mjs` TEC-64 AC-11 : si `compagnon.md` ne le porte plus, un paragraphe de `limites.md` contient « sans livrable de code » et « compagnon ».
9. Référence liée aux tests : `commandes`, `templates`, `nomenclature`, `glossaire` ; suppression de `PAGES_NOT_YET_REWRITTEN` ; acceptation de l'ADR (statut et entrée datée dans `decisions.md`, même commit) — AC couverts : AC-1, AC-2, AC-3, AC-4, AC-5, AC-6 — TDD : non
   - Tests : `docs.test.mjs` TEC-15 AC-19 (lignes `atelier review-ids`, `set-reviewed`, `close-check` ; glossaire `| **Point de relecture**`, `| **Traitement**`), FEAT-4 AC-13 (`@include` de `spec-epic`, `plan-epic`), FEAT-21 AC-12 (`atelier base --parent`), TEC-37 AC-7 (nomenclature, `` `FEAT-12/AC-2` ``, liens `](./nomenclature)` du glossaire), FEAT-43 AC-7 (« seulement déplacées (autre place, autre fichier de tests »), FEAT-45 AC-10 (ligne F, `atelier follow-ups` avec `--json`) ; `docs-follow-ups.test.mjs` FEAT-45 AC-11 (`/atelier:follow-ups`) ; `agent-settings-docs.test.mjs` FEAT-27 AC-14 et FEAT-49 AC-5 (lignes `/atelier:build|review|sign|plan`, `implementer`, `planner`).
   - Le gras du glossaire (`| **Terme**`) est une définition : il reste.
   - Tests : `docs-slices-no-code.test.mjs` TEC-64 AC-11 : les lignes de `atelier set-reviewed` et de `atelier check-plan` dans `commandes.md` contiennent « sans livrable de code ».

## Risques et points d'attention
<!-- - risque : parade -->

- Règle perdue (AC-2) : à chaque revue, `git diff --word-diff` page par page, et un script jetable (hors dépôt) qui compare avant / après le code en ligne et les cibles de lien de chaque page.
- Garde-fou silencieux : masquage du code relu ligne à ligne ; détecteurs testés sur des textes d'exemple ; assertion de pages parcourues.
- Phrases citées par les tests : listées par tranche ci-dessus ; toute adaptation consignée dans `decisions.md` (AC-6).
- Liste temporaire oubliée : sa suppression fait partie de la tranche 9.
- Conflits avec les chantiers qui touchent le site (35 pages touchées) : enchaîner les tranches, fusionner `main` au début de chaque tranche.
- Lien de nav `/projet/installation#mettre-a-jour` de `config.mjs` : contrôlé par `[TEC-76 AC-2]` ; garder le titre « Mettre à jour ».
- Gras en tête d'élément de liste ou de tableau : précisé par amendement de la spec avant la tranche 3.
- Clôture : `npm run version:patch` avant la fusion, et numéro de l'ADR revérifié.
