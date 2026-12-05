# Plan : TEC-71 Ton de documentation pour le site

## Approche
<!-- 2 à 5 lignes : la solution retenue et pourquoi elle plutôt qu'une autre. -->

L'ADR du style est écrit d'abord (statut « proposée ») avec son renvoi dans `CLAUDE.md` : chaque réécriture suit une règle écrite, ajustable tant que l'ADR n'est pas accepté. Le garde-fou vient ensuite, avec une liste temporaire `PAGES_NOT_YET_REWRITTEN` (les 31 pages au départ) : les ancres sont contrôlées sur tout le site dès la tranche 2, les marqueurs de ton sur toutes les pages hors de la liste ; chaque tranche de réécriture retire ses pages de la liste, la dernière supprime la liste et fait accepter l'ADR. La réécriture suit l'ordre de la barre latérale, par groupes relisibles en une revue, pour que AC-2 (aucune règle perdue) se vérifie page par page.

Les détecteurs vivent dans le fichier de test (comme `oldNamesIn` dans `architecture-old-names.test.mjs`) : `slugify` copiée de VitePress (`site/node_modules/vitepress/dist/node/chunk-D3CUZ4fa.js`, NFKD, accents retirés, ponctuation dont `’` en `-`, `_` devant un chiffre), slug calculé sur le texte rendu du titre (backticks retirés), `-1`, `-2` pour les doublons ; blocs de code à 3 ou 4 backticks ignorés (templates inclus dans `reference/templates.md`), code en ligne masqué en gardant les numéros de ligne.

## Fichiers et couches touchés
<!-- - chemin : rôle du changement -->

- `site/**/*.md` (31 pages, front matter de `index.md` compris) : réécriture de la forme.
- `site/.vitepress/config.mjs` : entrée de barre latérale « Pourquoi atelier ? ».
- `docs/decisions/0014-<slug>.md` : ADR du style (0014 est libre aujourd'hui, à revérifier avant la fusion).
- `CLAUDE.md`, section « Conventions » : renvoi vers l'ADR.
- `plugins/atelier/test/docs-style.test.mjs` (nouveau) : garde-fou `[TEC-71 AC-4]` ; `docs.test.mjs` (319 lignes) dépasserait 400.
- `docs/work-items/TEC-71-ton-documentation-site/decisions.md` : choix de style tranchés en cours de route, tests adaptés (AC-6).

Aucun fichier de `lib/`, des skills, des agents ni des templates.

## Tranches
<!-- Une entrée numérotée de premier niveau par tranche, dans l'ordre : atelier y lit le nombre de tranches.
Chaque tranche : livrable seule, relisible en moins de 15 minutes ; tests, build et revue se font par tranche.
Une tranche garde son numéro ; on ne retire du plan que des tranches à venir.
Chaque tranche déclare son TDD : une tranche qui n'a rien à tester (doc, site, version) se déclare « TDD : non » ; « TDD : oui » exige au moins un AC.
1. <tranche> — AC couverts : AC-1, AC-2 — TDD : oui|non -->

1. ADR du style (statut « proposée » : règles du §1, alternatives rejetées, garde-fou et ses limites, dont le lien de nav `/projet/installation#mettre-a-jour` de `config.mjs` non contrôlé) et renvoi dans `CLAUDE.md` — AC couverts : AC-5 — TDD : non
   - L'acceptation de l'ADR vient en tranche 9.
2. Garde-fou `docs-style.test.mjs` avec la liste temporaire `PAGES_NOT_YET_REWRITTEN` ; correction d'une ancre déjà morte si le test en trouve une — AC couverts : AC-3, AC-4, AC-6 — TDD : non
   - Pas de TDD : les détecteurs vivent dans le fichier de test (`plugins/atelier/test/**` est dans `testPaths`), la phase d'implémentation ne pourrait pas les écrire.
   - Faux positifs « ez » à vérifier sur le site actuel (« chez », « assez ») ; vérifier aussi le SVG et le `<style>` de `guide/vue-ensemble.md`.
3. Étalonnage : `index.md` (front matter), `guide/pourquoi.md`, `guide/demarrage-rapide.md`, `guide/vue-ensemble.md`, `config.mjs` — AC couverts : AC-1, AC-2, AC-3, AC-6 — TDD : non
   - Ce que l'utilisateur tranche ici va dans `decisions.md` et, si besoin, dans l'ADR.
   - « Pourquoi atelier ? » change à trois endroits : H1, barre latérale, bouton de `index.md`. Colonne « Vous » du tableau de `vue-ensemble.md`.
   - Tests : aucun ne cite ces pages ; règles générales seulement (pas de « tour » au sens de passage de revue, FEAT-7 AC-27 ; pas de `CA-n`, TEC-37 AC-6 ; pas de « Dette et suites », FEAT-45 AC-8). Dans `config.mjs`, garder `text: 'Référence'` suivi de `/reference/nomenclature` (TEC-37 AC-7).
4. Fondations : `principes`, `chantier`, `types`, `trace` — AC couverts : AC-1, AC-2, AC-3, AC-6 — TDD : non
   - Tests : `docs.test.mjs` FEAT-4 AC-13 (`/Six types/`, `/^## EPIC/m` dans `types.md`), FEAT-21 AC-12 (branche d'intégration dans `chantier.md` et `types.md`).
   - Ancres visées ailleurs : `types#epic-a-branche-d-integration`, `chantier#relations-entre-chantiers`, `chantier#le-chantier-actif`.
5. Cycle 1 à 5 : `intention`, `signature`, `conception`, `tests`, `implementation` — AC couverts : AC-1, AC-2, AC-3, AC-6 — TDD : non
   - Tests : `docs.test.mjs` FEAT-30 AC-7 (liens `revue#bilan-de-chaque-point`, `revue#relance` dans `signature.md` et `implementation.md` ; `/option la moins chère/` dans `implementation.md`), FEAT-21 AC-12 (`conception.md`), FEAT-43 AC-7 (`/accepte une ligne de test[^]*réapparaît ajoutée ailleurs/`, `/autre fichier de tests/` dans `tests.md`) ; `agent-settings-docs.test.mjs` FEAT-49 AC-5 (`` `planner` `` dans `conception.md`, ni « mode plan » ni `opusplan`).
   - Titre d'encadré « Seul votre « oui » vaut signature » à réécrire. Ancres visées ailleurs : `tests#ou-ranger-les-tests`, `implementation#ou-ranger-le-code`.
6. Cycle 6, 7 et annexes : `revue`, `cloture`, `amendement`, `correction`, `debrayage` — AC couverts : AC-1, AC-2, AC-3, AC-6 — TDD : non
   - Tests : `docs.test.mjs` FEAT-30 AC-7 sur `revue.md` (`### Bilan de chaque point`, « coût de la non-correction », « silencieux », « option la moins chère », `### Relance`, « que s’il est bloquant », « idées »), FEAT-21 AC-12 (`revue.md`, `cloture.md`, « revue d’ensemble »), FEAT-7 AC-27 (jamais « à chaque tour », « tour de revue ») ; `docs-follow-ups.test.mjs` FEAT-45 AC-8 (`cloture.md` sans « Dette et suites »).
   - Ancres visées ailleurs : `revue#_3-traiter-chaque-point`, `revue#_4-consigner-valider-passer-a-la-suite`, `revue#bilan-de-chaque-point`, `revue#relance`, `cloture#cloture-d-un-spike`.
7. Préparer le projet et Travailler avec l'agent : `installation`, `pret-pour-ia`, `modes`, `sessions`, `revue`, `responsabilites`, `collaborer` — AC couverts : AC-1, AC-2, AC-3, AC-6 — TDD : non
   - Tests : `agent-settings-docs.test.mjs` FEAT-27 AC-14 (`/plugin configure atelier`, « argument de la commande », « Valeurs recommandées » dans `modes.md`), FEAT-49 AC-5 (ligne `` `planner` `` avec `` `opus` `` et `` `high` ``, pas d'`opusplan`) ; `agent-settings.test.mjs` FEAT-27 AC-10 (lignes du tableau des défauts de `modes.md`).
   - Ancres visées ailleurs : `installation#dans-une-session-cloud`, `installation#mettre-a-jour` (aussi visée par la nav de `config.mjs` : garder le titre « Mettre à jour »), `pret-pour-ia#les-regles-par-dossier-claude-rules`.
   - Les sections « Mise à jour vers 0.11 » et « vers 0.16 » d'`installation.md` sont identiques à celles de `reference/configuration.md` : la tranche 8 reprend à l'identique ce qu'écrit celle-ci.
8. Référence dense : `configuration`, `limites` — AC couverts : AC-1, AC-2, AC-3, AC-6 — TDD : non
   - Tests : `agent-settings-docs.test.mjs` FEAT-27 AC-14 (8 options en backticks dans `configuration.md`, lien `](../agent/modes…)`, `CLAUDE_CODE_EFFORT_LEVEL` et `CLAUDE_CODE_SUBAGENT_MODEL_FORCE` dans `limites.md`), FEAT-49 AC-5 (`planner_model`, `planner_effort`, pas d'`opusplan`).
   - Ancres visées ailleurs : `configuration#garde-d-ecriture`, `#bandeau-d-etat`, `#statut-en-fin-de-reponse`, `#claude-atelier-json`, `#conventions-de-branche-et-de-commit` ; `limites#la-version-de-git`, `#la-version-de-claude-code`, `#l-identifiant-non-reserve`, `#le-pied-de-reponse`, `#les-arguments-sous-powershell-et-cmd`.
9. Référence liée aux tests : `commandes`, `templates`, `nomenclature`, `glossaire` ; suppression de `PAGES_NOT_YET_REWRITTEN` ; acceptation de l'ADR (statut et entrée datée dans `decisions.md`, même commit) — AC couverts : AC-1, AC-2, AC-3, AC-4, AC-5, AC-6 — TDD : non
   - Tests : `docs.test.mjs` TEC-15 AC-19 (lignes `atelier review-ids`, `set-reviewed`, `close-check` ; glossaire `| **Point de relecture**`, `| **Traitement**`), FEAT-4 AC-13 (`@include` de `spec-epic`, `plan-epic`), FEAT-21 AC-12 (`atelier base --parent`), TEC-37 AC-7 (nomenclature, `` `FEAT-12/AC-2` ``, liens `](./nomenclature)` du glossaire), FEAT-43 AC-7 (« seulement déplacées (autre place, autre fichier de tests »), FEAT-45 AC-10 (ligne F, `atelier follow-ups` avec `--json`) ; `docs-follow-ups.test.mjs` FEAT-45 AC-11 (`/atelier:follow-ups`) ; `agent-settings-docs.test.mjs` FEAT-27 AC-14 et FEAT-49 AC-5 (lignes `/atelier:build|review|sign|plan`, `implementer`, `planner`).
   - Le gras du glossaire (`| **Terme**`) est une définition : il reste.

## Risques et points d'attention
<!-- - risque : parade -->

- Règle perdue (AC-2) : à chaque revue, `git diff --word-diff` page par page, et un script jetable (hors dépôt) qui compare avant / après le code en ligne et les cibles de lien de chaque page.
- Garde-fou silencieux : `slugify` et le masquage du code relus ligne à ligne ; détecteurs testés sur des textes d'exemple ; assertion de pages parcourues et d'ancre contrôlée.
- Phrases citées par les tests : listées par tranche ci-dessus ; toute adaptation consignée dans `decisions.md` (AC-6).
- Liste temporaire oubliée : sa suppression fait partie de la tranche 9.
- Conflits avec FEAT-62, FEAT-63, EPIC-61 (31 pages touchées) : enchaîner les tranches, fusionner `main` au début de chaque tranche.
- Lien de nav `/projet/installation#mettre-a-jour` hors du garde-fou : garder le titre « Mettre à jour ».
- Gras en tête d'élément de liste ou de tableau : précisé par amendement de la spec avant la tranche 3.
- Clôture : `npm run version:patch` avant la fusion, et numéro de l'ADR revérifié.
