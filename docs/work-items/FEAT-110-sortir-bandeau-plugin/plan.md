# Plan : FEAT-110 Sortir le bandeau d'état du plugin principal

## Approche
Le mod est déplacé tel quel (`git mv`) dans `plugins/atelier-band/`, avec ses clés d'état sous `atelier-band`. Une seule logique y est ajoutée : une fonction asynchrone qui trouve la racine d'atelier, appelée dans le `try` du rafraîchissement après la pose du jeton de lancement, pour que toute erreur garde le dernier état (AC-6). Elle découpe `$.plugin.root` sur `/` ou `\` : s'il se termine par `cache/<marketplace>/atelier-band/<version>`, elle lit l'entrée `atelier@<marketplace>` d'`installed_plugins.json` (format actuel seulement), sinon le dossier `cache/<marketplace>/atelier/<version>` ; sinon, le dossier voisin `../atelier`. Le mod ne lit aucune variable d'environnement et ne vérifie pas l'existence du dossier : une CLI absente fait échouer `node`, et l'AC-6 s'applique. `scripts/bump-version.mjs` monte les deux manifestes. Les tests restent dans `plugins/atelier/test/`.

## Fichiers et couches touchés
- `plugins/atelier-band/.claude-plugin/plugin.json` : nouveau manifeste (`dependencies`, `types`, `userConfig.status_footer`, `displayName`, même version qu'atelier).
- `plugins/atelier-band/hooks/hooks.json` : `modules` seul, sans clé `hooks`.
- `plugins/atelier-band/hooks/band.mjs` : déplacé ; clés d'état `atelier-band` ; recherche de la CLI.
- `plugins/atelier-band/types/index.d.ts` : déplacé ; clé `'atelier-band'` entre guillemets.
- `plugins/atelier/hooks/hooks.json` : sans `modules`, description sans le bandeau.
- `plugins/atelier/.claude-plugin/plugin.json` : sans `types` ni `status_footer`.
- `plugins/atelier/lib/band.mjs` : commentaire (emplacement du mod, ADR 0026 au lieu de 0002).
- `.claude-plugin/marketplace.json` : entrée `atelier-band`, description au pluriel.
- `scripts/bump-version.mjs` : fonction exportée qui monte les deux manifestes, garde `isMain` (modèle : `scripts/affected-tests.mjs`).
- `plugins/atelier/test/helpers-mod.mjs` : chemin du mod, clé d'état, `$.fs.read` simulé, `$.env.get` en espion.
- `plugins/atelier/test/band-mod.test.mjs`, `band-mod-footer.test.mjs` : chemins, déclaration des deux plugins, argv de la CLI voisine.
- `plugins/atelier/test/band-mod-locate.test.mjs` : nouveau, recherche de la CLI.
- `plugins/atelier/test/bump-version.test.mjs` : nouveau, versions accordées.
- `plugins/atelier/test/affected-tests.test.mjs`, `docs-contracts.test.mjs` : nouveaux chemins, options des deux manifestes.
- `README.md`, `CLAUDE.md`, `site/projet/installation.md`, `site/reference/configuration.md`, `site/reference/limites.md`, `site/reference/commandes.md` : documentation.
- `.claude/settings.json` : `atelier-band@atelier` activé (dernière tranche).

## Tranches

### 1. Le mod passe dans `atelier-band`, manifestes, marketplace et versions accordées ; le mod lance la CLI du dossier voisin

| Champ       | Valeur                       | Détail |
|-------------|------------------------------|--------|
| AC couverts | AC-1, AC-2, AC-3, AC-5, AC-7 |        |
| TDD         | oui                          |        |
| Supervision | full                         |        |

### 2. Recherche de la CLI installée (cache, `installed_plugins.json`, chargement en place avec une entrée présente, chemins Windows, échecs silencieux)

| Champ       | Valeur                 | Détail |
|-------------|------------------------|--------|
| AC couverts | AC-4, AC-5, AC-6, AC-7 |        |
| TDD         | oui                    |        |
| Supervision | full                   |        |

### 3. Documentation et publication : site, README, CLAUDE.md, fusion de `main`, version, `.claude/settings.json`, essais et validation consignés

| Champ       | Valeur                   | Détail |
|-------------|--------------------------|--------|
| AC couverts | AC-8, AC-9, AC-10, AC-11 |        |
| TDD         | non                      |        |
| Supervision | full                     |        |

## Risques et points d'attention
- Tests existants rendus faux par la spec (FEAT-44 AC-8 et AC-9, FEAT-65 AC-12, FEAT-98 AC-12 : argv `/plugin/bin/atelier`, déclaration du mod) : retouchés à l'écriture des tests de la tranche 1, avant le gel, et signalés.
- Essai AC-8 (fil de Projet) : après la revue de la tranche 1, script cloud modifié pour l'essai puis rétabli, consigné dans `decisions.md`.
- Essai AC-9 (desktop Windows) : après la revue de la tranche 2, pour qu'un blocage de `$.fs.read` n'amende que la tranche 2. Branche et `main` sont en 0.29.0 : désinstaller atelier et vider `cache/atelier/atelier/0.29.0` avant l'essai, sinon le mod de `main` en cache fausse l'essai (double bandeau).
- `claude plugin validate` sur les trois cibles dès la tranche 1, pour savoir tôt si `dependencies`, un `hooks.json` sans `hooks` et `displayName` sont acceptés.
- API des mods (`$.fs.read`) non documentée dans le dépôt : un seul point d'appel, toute valeur qui n'est pas une chaîne vaut fichier absent ; signature retenue et source consignées dans `decisions.md`.
- Version : 0.30.0 réservée à FEAT-100 ; fusionner `main` avant la tranche 3 et monter la version suivante dans la tranche 3 (une montée après la revue la périme).
- `.claude/settings.json` dans la tranche 3, relue : un changement après la revue du chantier la rendrait obsolète.
- Tests de chemins : chaînes explicites, jamais `node:path`, la CI tournant sous Windows et Linux.
