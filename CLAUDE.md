# atelier

Plugin Claude Code (et sa marketplace) qui outille un process de développement avec l'IA : chantiers identifiés, spec signée avant le code, tests d'abord, revue indépendante, bilan versionné. La méthode est décrite sur le site (`site/`).

## Structure
- `.claude-plugin/marketplace.json` : la marketplace (un seul plugin).
- `site/` : le site VitePress de la méthode (`npm run dev` / `npm run build` dans `site/`). La page Référence > Templates inclut les fichiers de `plugins/atelier/templates/` au build : à mettre à jour si un template est ajouté ou renommé. La version affichée (nav, page d'installation) est lue au build dans `plugins/atelier/.claude-plugin/plugin.json` : ne jamais la recopier à la main.
- `docs/adr/` : les ADR acceptés (`superseded/` pour les remplacés) ; un ADR proposé vit dans `adr/` du dossier du chantier jusqu'à son acceptation par `/atelier:adr`.
- `plugins/atelier/` : le plugin. `skills/` (commandes `/atelier:*`, dont le cycle TDD `tests` puis `build`), `agents/`, `hooks/hooks.json` (hooks, et sous `modules` le mod `hooks/band.mjs` du bandeau d'état : JavaScript pur, sans import, sans logique d'état ni texte affiché hors le séparateur des segments, qui affiche `atelier status --band`, et ajoute aussi, avec l'option `status_footer`, le pied rangé dans l'état aux réponses finales ; son contrat d'état est `types/index.d.ts` ; voir ADR 0026), `templates/`, `bin/atelier` (CLI utilisée par les skills et les hooks, qui porte toutes les règles d'atelier : voir ADR 0026), `lib/<domaine>.mjs` (logique pure du domaine, testée ; `lib/common.mjs` pour le socle partagé, dont `FIXED_NAMES` (noms fixes des fichiers et dossiers de chantier) ; `lib/vocabulary.mjs` pour le vocabulaire des documents de chantier, sans import), `lib/cli/<domaine>.mjs` (entrées / sorties du domaine : commandes, hooks, lectures du disque et de git ; `lib/cli/common.mjs` pour les utilitaires partagés), `lib/cli.mjs` (table des commandes et `main`). Les domaines sont ceux des fichiers de tests ; un module se scinde en `<domaine>-<sous-domaine>.mjs` au-delà de 400 lignes.
- `plugins/atelier/test/` : un fichier `<domaine>.test.mjs` par domaine (`write-guard`, `review`, `close`, etc.), scindé en `<domaine>-<sous-domaine>.test.mjs` au-delà de 400 lignes ; `helpers.mjs` ne reçoit que les utilitaires partagés par plusieurs fichiers ; un test lié à un critère porte l'étiquette `[<ID> AC-x]` en suffixe de son nom.

## Commandes
- Tests : `npm test` (node:test, aucune dépendance).
- Vérification : préférer `atelier checks`, qui lance les contrôles et enregistre le vert : tant qu'aucun fichier ne change (documents compris), ni la fin de tour ni la clôture ne les relancent. `npm test` lancé à l'identique par l'agent, au premier plan depuis la racine, compte aussi (ADR 0027).
- CI : `.github/workflows/tests.yml` lance `npm test` (Node 22 et 24, Linux et Windows ; sous Windows, la suite est répartie en quatre jobs par `--test-shard`, passé par `NODE_OPTIONS`) à chaque PR vers `main` ou `epic/**` et à chaque push sur `main` ; le job `tests` est obligatoire pour fusionner sur `main` (pas sur `epic/**`). `npm run build` dans `site/` contrôle le site construit (`scripts/check-site.mjs`), et le workflow « Site » le construit aussi à chaque PR qui le touche, sans le déployer.
- Limite : un fichier de test lancé seul par `node --test <fichier>` n'est pas isolé de la configuration git de la machine ; ajouter `--import ./scripts/git-test-env.mjs`.
- Mesure : `npm run measure:tests` donne, par fichier de test, la durée, les `git` lancés par les tests et par la CLI et les `node` ; `-- --suite` donne la médiane de 3 `npm test` et les conditions de mesure (utilisé par EPIC-55 : lots 2 et 7, clôture).
- Validation du plugin : `claude plugin validate .` et `claude plugin validate ./plugins/atelier`.
- Essai local : `claude --plugin-dir ./plugins/atelier` dans un autre projet ; `/reload-plugins` après modification.
- Version : avant chaque fusion sur `main`, `npm run version:patch` (ou `version:minor`) ; Claude Code ne récupère une nouvelle version du plugin que si son numéro change.
- Sessions sur ce dépôt : le plugin actif est celui de `main` (`.claude/settings.json` en local, script d'installation de l'environnement en cloud), pas celui de la branche (voir ADR 0008). Pour éprouver la version de la branche : `claude --plugin-dir ./plugins/atelier`.

## Conventions
- Node ≥ 22, ESM, **aucune dépendance** : le plugin doit fonctionner partout sans `npm install` (voir ADR 0026).
- Nouvelle logique dans le module de son domaine, sous forme de fonctions pures testées (`lib/<domaine>.mjs`) ; les lectures, écritures et affichages vont dans `lib/cli/<domaine>.mjs` (voir ADR 0026).
- Une skill ou un agent ne déduit jamais une valeur de git (ref, hash, remote, branche, liste de fichiers ou de tests) qui conditionne une commande ou une décision : une commande de la CLI la calcule, la skill enchaîne les commandes git avec les valeurs qu'elle lui donne (voir ADR 0026).
- `lib/common.mjs` n'importe aucun module de `lib/`, un module pur n'importe jamais `lib/cli/`, aucun cycle d'import : `test/architecture.test.mjs` le vérifie.
- Les termes des documents de chantier lus ou écrits par le code (titres de section, colonnes, mots-clés, marqueurs) viennent de `VOCABULARY` (`lib/vocabulary.mjs`), jamais en dur ; un terme nouveau s'y ajoute. `test/architecture-vocabulary.test.mjs` le vérifie pour les termes déjà présents. Voir ADR 0009.
- Les noms de fichiers et de dossiers des chantiers et le prefix et le scope des commits de documents lus ou écrits par le code (`spec.md`, `plan.md`, `review.md`, `report.md`, `decisions.md`, `docs/work-items`, `docs/adr`, `adr`, `rejected`, `superseded`, `docs`, `work-items` ; jamais la forme composée `docs(work-items)`) viennent de `FIXED_NAMES` (`lib/common.mjs`), identiques dans toutes les langues, jamais en dur dans `lib/`. `test/architecture-names.test.mjs` le vérifie. Voir ADR 0015.
- Les identifiants du code (variables, fonctions, clés, propriétés, noms de modules) sont en anglais, jamais `chantier`, `revue`, `bilan`, `tranche` (`work item`, `review`, `report`, `slice`) : `test/architecture-identifiers.test.mjs` le vérifie.
- Texte du site (`site/`) : registre de documentation technique, sans adresse au lecteur, consignes à l'infinitif, titres jamais interrogatifs ; `test/docs-style.test.mjs` refuse les marqueurs visibles. Voir ADR 0049.
- Textes destinés à l'utilisateur en français ; code et commentaires en anglais. Un chantier qui rend la langue réglable distingue la langue du projet (documents, commits, PR) de celle de l'utilisateur (échanges), jamais un seul réglage : voir ADR 0009.
- Ni repli pour une ancienne version d'un outil (documenter la version requise), ni compatibilité pour un usage sans cas réel. Un changement de format lu par atelier est une rupture : ni migration ni double lecture, mais une lecture stricte qui signale l'ancien format en nommant le fichier et l'élément, une annonce au bilan et sur le site, et une version mineure au moins. Un format comprend le nom et l'emplacement du fichier ; un changement qui garde la forme d'un élément mais en change le sens doit aussi en changer la forme (clé, section, colonne, domaine de valeurs). À réexaminer dès qu'atelier sert un autre utilisateur que son auteur : voir ADR 0037.
- Les skills ne posent de questions que sur ce qui manque dans les documents.
- Un document de chantier ou un ADR ne se commite que par `atelier commit-docs`, qui sait où il vit (projet ou compagnon) : `test/architecture-commits.test.mjs` le vérifie.
- Toute évolution du comportement d'un hook : test dans `plugins/atelier/test/`.
- Les tests appellent la CLI dans leur propre processus, par `runCli` (`test/helpers.mjs`) ou les utilitaires bâtis dessus ; ils ne lancent `bin/atelier` que pour un test de bout en bout : le lanceur, une commande qui lit l'entrée standard (`hook-guard`, `hook-gate`, `hook-title`, `hook-checks`, `close-follow-up`) ou dont `main` rend une promesse (`open`, `overview`), ou un besoin d'un processus séparé. Voir ADR 0033.
- Un test de la suite protège un comportement durable : un test qui ne sert qu'à valider son chantier devient un invariant positif durable, ou une preuve ponctuelle nommée d'avance puis retirée (ADR 0058).

## Process (atelier)
- Toute modification passe par un chantier : `docs/work-items/<ID>-<slug>/`, branche `<type>/<ID>-<slug>` (convention recommandée : atelier ne lit plus le nom de la branche, le chantier actif se désigne par `/atelier:use <ID>`).
- Pas de modification de code tant que `spec.md` n'a pas `status: signed`.
- Avant de déclarer une tâche terminée : contrôles de `.claude/atelier.json` verts.
- Commits : `<prefix>(<scope>): [<ID>] <description>` ; titre de PR : `[<ID>] <titre>`.
- Décision prise en cours de chantier : une entrée datée dans `decisions.md`.
- Décision de portée projet : un ADR proposé (dossier `adr/` du chantier, ligne `- Portée : projet, ADR NNNN` dans `decisions.md`), accepté par l'utilisateur via `/atelier:adr` (il passe alors dans `docs/adr/`) ; respecter les ADR en vigueur (`atelier adr list`).
- Sujet qui couvre plusieurs livrables : un EPIC d'abord (`/atelier:new`), puis des chantiers rattachés par `rel_parent` ; les autres liens se déclarent dans l'en-tête de la spec (`rel_depends_on`, `rel_origin`, `rel_replaces`).
