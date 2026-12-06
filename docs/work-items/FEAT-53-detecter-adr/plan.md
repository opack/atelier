# Plan : FEAT-53 Détecter les ADR au fil du chantier

## Approche
<!-- 2 à 5 lignes : la solution retenue et pourquoi elle plutôt qu'une autre. -->
Un domaine `adr` découpé selon l'ADR 0002. `lib/adr.mjs` (pur) reconnaît un fichier d'ADR, lit son en-tête, calcule le numéro suivant à partir d'un inventaire, contrôle la forme, produit le plan des déplacements et les problèmes de clôture. `lib/cli/adr.mjs` porte `atelier adr new|accept|reject|list` et l'inventaire des branches, lu comme l'index des relations (`for-each-ref` puis `git cat-file --batch` par niveau : nombre d'appels fixe, ADR 0001). L'acceptation calcule tout avant d'écrire, puis rend en JSON les chemins touchés. La migration `docs/decisions` → `docs/adr` vient en premier : toutes les tranches suivantes lisent `FIXED_NAMES`, `DEFAULT_CONFIG.adrDir` et `VOCABULARY.adr`.

## Fichiers et couches touchés
<!-- - chemin : rôle du changement -->
- `lib/common.mjs` : `FIXED_NAMES` (`adrDir: 'docs/adr'`, `adr`, `rejected`, `superseded`, sans `decisionsDir`), `DEFAULT_CONFIG.adrDir`.
- `lib/vocabulary.mjs` : bloc `adr` (champs d'en-tête, sections, ligne de portée, entrées de trace).
- `lib/adr.mjs`, `lib/cli/adr.mjs` (nouveaux) ; `lib/cli.mjs` : commande `adr`.
- `lib/close.mjs`, `lib/cli/close.mjs` : problèmes de clôture des ADR.
- `lib/write-guard.mjs` : règle des ADR avant les chemins libres et le débrayage.
- `lib/stop-hook.mjs`, `lib/cli/stop-hook.mjs`, `lib/cli/common.mjs` : contrôle des ADR avant les sorties anticipées, lecture des renommages avec leurs deux chemins.
- `lib/review-points.mjs` : préfixes `AB` et `AD`.
- `lib/cli/relations.mjs` : `catFileBatch` exporté (ou déplacé dans `lib/cli/common.mjs`), `Remplace` tiré de `VOCABULARY`.
- `skills/adr/SKILL.md` (nouveau) ; `skills/new`, `sign`, `plan`, `review`, `close`, `init` ; `agents/planner.md`, `reviewer.md`, `spec-critic.md` (mode ADR).
- `templates/adr.md`, `decisions.md`, `process.md`, `report.md`.
- `docs/decisions/` → `docs/adr/` ; `.claude/atelier.json` (clé `adrDir`, fichier protégé : renommée par Claude sur l’accord de Didier, voir `decisions.md`) ; `CLAUDE.md`, `README.md`.
- Site : `projet/pret-pour-ia.md`, `reference/limites.md`, `reference/commandes.md`, `reference/glossaire.md`, `fondations/trace.md`, `agent/revue.md`, `reference/configuration.md`, `projet/installation.md`, `guide/demarrage-rapide.md`, `cycle/signature.md`, `reference/templates.md`.
- `.claude-plugin/plugin.json` : version 0.19.0, descriptions des options du spec-critic.
- Tests : `adr.test.mjs`, `adr-new.test.mjs`, `adr-accept.test.mjs`, `adr-form.test.mjs`, `write-guard-adr.test.mjs`, `close-adr.test.mjs`, `docs-adr.test.mjs` (nouveaux) ; `stop-hook`, `review-points-numbering`, `architecture-names`, `vocabulary`, `docs`, `agent-settings-docs` complétés. Tout fichier sous 400 lignes ; un test lié à un critère porte `[FEAT-53 AC-x]`.

## Tranches
<!-- Une entrée numérotée de premier niveau par tranche, dans l'ordre : atelier y lit le nombre de tranches.
Chaque tranche : livrable seule, relisible en moins de 15 minutes ; tests, build et revue se font par tranche.
Une tranche garde son numéro ; on ne retire du plan que des tranches à venir.
Chaque tranche déclare son TDD : une tranche qui n'a rien à tester (doc, site, version) se déclare « TDD : non » ; « TDD : oui » exige au moins un AC.
1. <tranche> — AC couverts : AC-1, AC-2 — TDD : oui|non -->
1. Socle et migration vers `docs/adr` : `FIXED_NAMES`, `adrDir`, `VOCABULARY.adr`, `git mv` des ADR 0001 à 0013 sans changement de contenu, `/atelier:init`, ligne des noms fixes de `CLAUDE.md`, pages de configuration et d'installation du site — AC couverts : AC-13 — TDD : oui
2. Lecture et création : fichier d'ADR, en-tête, inventaire des branches, numéro suivant, `atelier adr new` et `atelier adr list`, template `adr.md` au format du §4 amendé — AC couverts : AC-1, AC-2, AC-11, AC-12 — TDD : oui
3. Acceptation et rejet : contrôle de forme (`--check`), doublons sur les branches, déplacements, remplacement, entrée de trace, chemins rendus en JSON — AC couverts : AC-3, AC-4, AC-5, AC-6, AC-11 — TDD : oui
4. Garde et fin de tour sur les ADR — AC couverts : AC-8, AC-9 — TDD : oui
5. Clôture : problèmes des ADR dans `close-check` — AC couverts : AC-10, AC-11 — TDD : oui
6. Commande `/atelier:adr` et spec-critic en mode ADR, numéros `AB` et `AD` — AC couverts : AC-7, AC-14 — TDD : oui
7. Consignes des skills et des agents : liste des ADR en vigueur passée aux sous-agents, critère du §4, `adr new` dans `/atelier:plan`, retrait de la ligne ADR de `/atelier:close`, préfixes `AB` et `AD` dans `/atelier:amend` (OD33) — AC couverts : AC-15 — TDD : non
8. Templates `decisions.md`, `process.md`, `report.md`, `CLAUDE.md` et `README.md` — AC couverts : AC-16 — TDD : non
9. Site : section ADR, limites, commandes, glossaire, nomenclature (préfixes `AB` et `AD`, OD33), trace, revue — AC couverts : AC-17 — TDD : non
10. ADR en compagnon (ajoutée le 2026-12-06 après la fusion de FEAT-52, revue 3 de la tranche 9) : commandes `adr` sur la racine d'atelier, garde, fin de tour et `close-check` bornés aux ADR du compagnon, `adrDir` de la section Process rendue, `commit-docs` d'un ADR jamais commité, site (`compagnon.md`, `commandes.md`) — AC couverts : AC-19, AC-20 — TDD : oui
11. Version 0.21.0, essais d'AC-14 et AC-15 avec `claude --plugin-dir ./plugins/atelier`, acceptation des ADR 0014 à 0018 par le `/atelier:adr` de la branche avant la revue de la tranche — AC couverts : AC-17, AC-18 — TDD : non

## Risques et points d'attention
<!-- - risque : parade -->
- Garde et acceptation, zones critiques : relecture ligne à ligne de l'ordre des règles de la garde, et de l'acceptation qui n'écrit rien avant que tous les contrôles soient passés.
- `architecture-names` refuse un littéral `adr` isolé dans `lib/` : écrire `FIXED_NAMES.adr` (journal).
- `Remplace` écrit en dur dans `lib/cli/relations.mjs` : à tirer de `VOCABULARY` ; `Date`, mot courant, dans `COMMON_WORDS` si besoin.
- Un renommage indexé perd son chemin source dans la lecture des fichiers non commités : lecture dédiée aux ADR qui garde les deux chemins, sans changer celle des autres contrôles.
- Plugin actif de `main` (ADR 0008) : la garde de la branche ne protège pas `docs/adr` pendant le chantier ; les essais et l'acceptation passent par `--plugin-dir`, sur le poste de Didier.
- `.claude/atelier.json` est protégé : Claude renomme la clé en tranche 1 sur l’accord de Didier (`decisions.md`) ; une clé `decisionsDir` oubliée est ignorée sans message (ADR 0011).
- FEAT-52 (EPIC-14 lot 3) prévoit des ADR dans `docs/decisions/` à partir de 0014 : prévenir son fil dès le push du plan (0014 et 0015 réservés), et l'amender après la fusion de FEAT-53.
- Collision de numéros avec une branche jamais poussée : détectée à l'acceptation et à la clôture seulement (conséquence de l'ADR 0014).
- L'ADR 0014 a plusieurs volets : le spec-critic en mode ADR peut demander de le scinder ; c'est à trancher à l'acceptation.
