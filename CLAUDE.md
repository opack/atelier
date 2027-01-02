# atelier

Plugin Claude Code (et sa marketplace) qui outille un process de développement avec l'IA : chantiers identifiés, spec signée avant le code, tests d'abord, revue indépendante, bilan versionné. La méthode est décrite sur le site (`site/`).

## Structure
- `.claude-plugin/marketplace.json` : la marketplace (un seul plugin).
- `site/` : le site VitePress de la méthode (`npm run dev` / `npm run build` dans `site/`).
  - La page Référence > Templates inclut les fichiers de `plugins/atelier/templates/` au build : à mettre à jour si un template est ajouté ou renommé.
  - La version affichée (nav, page d'installation) est lue au build dans `plugins/atelier/.claude-plugin/plugin.json` : ne jamais la recopier à la main.
- `docs/adr/` : les ADR acceptés (`superseded/` pour les remplacés) ; un ADR proposé vit dans `adr/` du dossier du chantier jusqu'à son acceptation par `/atelier:adr`.
- `docs/code-references/` : copies de fichiers à imiter pour leur style (leur `README.md` dit quoi), réservées à l'utilisateur : lui seul les écrit.
- `plugins/atelier/` : le plugin.
  - `skills/` (commandes `/atelier:*`, dont le cycle TDD `tests` puis `build`)
  - `agents/`
  - `hooks/hooks.json` (hooks, et sous `modules` le mod `hooks/band.mjs` du bandeau d'état) :
    - ni import, ni logique d'état, ni texte affiché hors le séparateur des segments (ADR 0026)
    - contrat d'état : `types/index.d.ts`
  - `templates/` (français ; `templates/en/`, mêmes fichiers ; `templates.test.mjs` vérifie la parité)
  - `bin/atelier` (CLI utilisée par les skills et les hooks, qui porte toutes les règles d'atelier : voir ADR 0026)
  - `lib/<domaine>.mjs` (logique pure du domaine, testée)
    - `lib/common.mjs` pour le socle partagé, dont `FIXED_NAMES` (noms fixes des fichiers et dossiers de chantier)
    - `lib/vocabulary.mjs` pour le vocabulaire des documents de chantier, par langue, sans import
    - `lib/language.mjs` pour la langue d'un chantier, du projet et d'un ADR, et la consigne de langue
  - `lib/cli/<domaine>.mjs` (entrées / sorties du domaine : commandes, hooks, lectures du disque et de git)
    - `lib/cli/common.mjs` pour les utilitaires partagés
  - `lib/cli.mjs` (table des commandes et `main`)
  - Les domaines sont ceux des fichiers de tests ; un module se scinde en `<domaine>-<sous-domaine>.mjs` au-delà de 400 lignes.
- `plugins/atelier/test/` :
  - un fichier `<domaine>.test.mjs` par domaine (`write-guard`, `review`, `close`, etc.), scindé en `<domaine>-<sous-domaine>.test.mjs` au-delà de 400 lignes
  - `helpers.mjs` ne reçoit que les utilitaires partagés par plusieurs fichiers
  - un test lié à un critère porte l'étiquette `[<ID> AC-x]` en suffixe de son nom

## Commandes
- Tests : `npm test` (node:test, aucune dépendance).
- Vérification :
  - préférer `atelier checks`, qui lance les contrôles et enregistre le vert : tant qu'aucun fichier ne change (documents compris), ni la fin de tour ni la clôture ne les relancent
  - `npm test` lancé à l'identique par l'agent, au premier plan depuis la racine, compte aussi (ADR 0027)
- CI :
  - `.github/workflows/tests.yml` lance `npm test` sous Linux et Windows, à chaque PR vers `main` ou `epic/**` et à chaque push sur `main`
  - le job `tests` est obligatoire pour fusionner sur `main` (pas sur `epic/**`)
  - les filtres de branches du workflow (`main`, `epic/**`) sont à adapter aux bases déclarées (`branchBase`, `branch_base`) et à la branche d'un EPIC livré d'un bloc
  - sur les PR, il lance aussi `atelier check-merge`, qui refuse le code d'un chantier pas encore clos
  - `npm run build` dans `site/` contrôle le site construit
- Limite : un fichier de test lancé seul par `node --test <fichier>` n'est pas isolé de la configuration git de la machine ; ajouter `--import ./scripts/git-test-env.mjs`.
- Mesure : `npm run measure:tests` mesure la durée et les processus lancés par fichier de test ; `-- --suite`, la durée de la suite entière.
- Validation du plugin : `claude plugin validate .` et `claude plugin validate ./plugins/atelier`.
- Essai local : `claude --plugin-dir ./plugins/atelier` dans un autre projet ; `/reload-plugins` après modification.
- Version : montée à la clôture par `/atelier:close [patch|minor|major|none]` (clé `version` de `.claude/atelier.json`), jamais à la main avant la fusion ; Claude Code ne récupère une nouvelle version du plugin que si son numéro change.
- Sessions sur ce dépôt :
  - le plugin actif est celui de `main` (`.claude/settings.json` en local, script d'installation de l'environnement en cloud), pas celui de la branche (voir ADR 0008)
  - Pour éprouver la version de la branche : `claude --plugin-dir ./plugins/atelier`

## Conventions
Un test cité entre parenthèses (`plugins/atelier/test/`) vérifie la règle ; son en-tête et son message d'échec en donnent le détail.
- Node ≥ 22, ESM, **aucune dépendance** : le plugin doit fonctionner partout sans `npm install` (voir ADR 0026).
- Atelier ne parle à un dépôt distant que par git, jamais par un hébergeur ni ses outils (ADR 0079).
- Nouvelle logique dans le module de son domaine, sous forme de fonctions pures testées (`lib/<domaine>.mjs`) ; les lectures, écritures et affichages vont dans `lib/cli/<domaine>.mjs` (voir ADR 0026).
- Une skill ou un agent ne déduit jamais une valeur de git (ref, hash, remote, branche, liste de fichiers ou de tests) qui conditionne une commande ou une décision : une commande de la CLI la calcule, la skill enchaîne les commandes git avec les valeurs qu'elle lui donne (voir ADR 0026).
- Imports : `lib/common.mjs` n'importe rien de `lib/`, un module pur jamais `lib/cli/`, aucun cycle (`architecture.test.mjs`).
- Termes des documents de chantier : tirés de `VOCABULARIES` (`lib/vocabulary.mjs`, `fr` et `en`), jamais en dur ; y ajouter tout terme nouveau dans chaque langue, que les tests ne peuvent pas détecter (`architecture-vocabulary.test.mjs`, ADR 0056).
  - Une fonction qui lit ou écrit un document prend la langue dans l'en-tête du chantier ou un dernier paramètre `vocabulary` (français par défaut, expressions régulières compilées par `perVocabulary`), que chaque appel de `lib/` transmet, jamais le français en dur (`architecture-vocabulary-calls.test.mjs`).
- Noms de fichiers et de dossiers des chantiers, prefix et scope des commits de documents : tirés de `FIXED_NAMES` (`lib/common.mjs`), jamais en dur dans `lib/` (`architecture-names.test.mjs`, ADR 0015).
  - `FIXED_NAMES` porte aussi les noms du registre des numéros (branche `atelier`, fichiers `last-work-item-id` et `last-adr-id`, fichier local `atelier-pending-ids`, mot `reserve` des sujets ; voir ADR 0055).
  - `atelier` et `reserve`, trop courants dans les messages, ne sont pas vérifiés par le test et doivent toujours venir de `FIXED_NAMES`.
- Identifiants du code en anglais : `work item`, `review`, `report`, `slice`, jamais `chantier`, `revue`, `bilan`, `tranche` (`architecture-identifiers.test.mjs`).
- Texte du site (`site/`) : documentation technique, sans adresse au lecteur, consignes à l'infinitif, titres jamais interrogatifs (ADR 0049 ; `docs-style.test.mjs` ne refuse que les marqueurs visibles).
- Textes destinés à l'utilisateur en français ; code et commentaires en anglais.
  - La langue des documents, commits et PR est celle du chantier (clé `language` de sa spec ; celle de la configuration pour les nouveaux chantiers et la section Process), distincte de celle de l'utilisateur (messages, échanges), jamais un seul réglage (ADR 0056).
  - Les clés et valeurs d'en-tête et les codes JSON sont en anglais, hors vocabulaire (ADR 0057).
  - Les deux-points s'écrivent « Libellé : » dans toutes les langues, l'espace facultatif à la lecture (ADR 0059).
- Ni repli pour une ancienne version d'un outil (documenter la version requise), ni compatibilité pour un usage sans cas réel, tant qu'atelier ne sert que son auteur.
  - Un changement de format lu par atelier (nom et emplacement du fichier compris) est une rupture : ni migration ni double lecture, mais
    - une lecture stricte qui signale l'ancien format
    - une annonce au bilan et sur le site (section « Mise à jour vers X.Y » de `site/reference/mises-a-jour.md`, la plus récente en haut)
    - et une version mineure au moins
  - Un élément qui change de sens change aussi de forme (ADR 0037).
- Les skills ne posent de questions que sur ce qui manque dans les documents.
- Un document de chantier ou un ADR ne se commite que par `atelier commit-docs` (`architecture-commits.test.mjs`).
- Toute évolution du comportement d'un hook : test dans `plugins/atelier/test/`.
- Les tests appellent la CLI dans leur propre processus, par `runCli` (`test/helpers.mjs`) ou les utilitaires bâtis dessus ; ils ne lancent `bin/atelier` que pour un test de bout en bout (cas : ADR 0033).
- Un test de la suite protège un comportement durable : un test qui ne sert qu'à valider son chantier devient un invariant positif durable, ou une preuve ponctuelle nommée d'avance puis retirée (ADR 0058).

## Process (atelier)
- Toute modification passe par un chantier : `docs/work-items/<ID>-<slug>/`, branche `<type>/<ID>-<slug>` (convention recommandée : atelier ne lit plus le nom de la branche, le chantier actif se désigne par `/atelier:use <ID>`).
- Pas de modification de code ni de test tant que `spec.md` n'a pas `status: signed` et que son plan n'est pas accepté (`/atelier:plan`).
- Avant de déclarer une tâche terminée : contrôles de `.claude/atelier.json` verts.
- Commits : `<prefix>(<scope>): [<ID>] <description>` ; titre de PR : `[<ID>] <titre>`.
- Décision prise en cours de chantier : une entrée datée dans `decisions.md`.
- Décision de portée projet : un ADR proposé (dossier `adr/` du chantier, ligne `- Portée : projet, ADR NNNN` dans `decisions.md`), accepté par l'utilisateur via `/atelier:adr` (il passe alors dans `docs/adr/`) ; respecter les ADR en vigueur (`atelier adr list`).
- Sujet qui couvre plusieurs livrables : un EPIC d'abord (`/atelier:new`), puis des chantiers rattachés par `rel_parent` ; les autres liens se déclarent dans l'en-tête de la spec (`rel_depends_on`, `rel_origin`, `rel_replaces`).
- Autorisation permanente, sessions cloud comprises, sauf en mode compagnon : pousser la branche d'un chantier (celle que déclare le `branch:` de sa spec) sans demander. Elle ne vaut ni pour une branche protégée (branche par défaut ou base déclarée), ni pour un push forcé, ni pour la suppression d'une branche distante.
