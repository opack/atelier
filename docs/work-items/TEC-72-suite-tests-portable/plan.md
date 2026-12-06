# Plan : TEC-72 Suite de tests portable

## Approche
D'abord rendre la suite portable (dossiers temporaires résolus, puis isolation de la configuration git par un module préchargé avec `node --import`), ensuite brancher la CI : une CI posée en premier mêlerait les écarts de configuration des runners (pas d'identité git sur Ubuntu) aux vraies régressions. Le module préchargé pose `GIT_CONFIG_NOSYSTEM`, `GIT_CONFIG_GLOBAL` (fichier statique versionné) et `XDG_CONFIG_HOME`, et retire les variables `GIT_*` héritées ; il ne lance pas git et n'écrit rien. La CI suit le modèle de `site.yml` : une matrice Node 22 / 24 × Ubuntu / Windows, plus un job agrégateur `tests` exigé par la protection de `main`.

## Fichiers et couches touchés
- `scripts/git-test-env.mjs` (nouveau) : préchargement ; pose les trois variables, supprime la liste en dur et les clés `GIT_CONFIG_(KEY|VALUE)_\d+` (regex insensible à la casse, pour Windows) ; garde `GIT_EXEC_PATH` et `GIT_TRACE*`.
- `scripts/git-test-env.gitconfig` (nouveau) : configuration des tests ; le nom ne contient pas `.test.` (sinon il tombe dans les `testPaths`) ; `excludesFile =` et `attributesFile =` écrits avec le `=` (sans lui, git lit un booléen) ; sans `init.templateDir` (sous réserve de l'amendement, voir `decisions.md`).
- `plugins/atelier/test/git-test-env.test.mjs` (nouveau) : AC-1, AC-2 ; `--import` par `pathToFileURL(...).href` ; `git config --show-origin -z` comparé après `path.resolve`.
- `plugins/atelier/test/helpers.mjs` : `temporaryDirectory` renvoie `realpathSync.native(mkdtempSync(...))` (AC-3).
- `package.json` (racine) : script `test` = `node --import ./scripts/git-test-env.mjs --test plugins/atelier/test/*.test.mjs` (le `*` est développé par Node ≥ 21, cmd ne le fait pas) ; `engines`.
- `plugins/atelier/package.json` : `engines`.
- `.github/workflows/tests.yml` (nouveau) : `actions/checkout@v4`, `actions/setup-node@v4` sans `cache: npm` (aucun lockfile à la racine) ; une étape `git --version` ; le job de la matrice s'appelle `suite` ; le job agrégateur `tests` (sans `name:`) lance `test "${{ needs.suite.result }}" = success`.
- `CLAUDE.md` : Commandes (limite du `--import` : un fichier de test lancé seul n'est pas isolé) ; Conventions (Node ≥ 22).
- `site/guide/demarrage-rapide.md` (ligne 8), `site/projet/installation.md` (lignes 11 et 23) : Node 22.
- `docs/decisions/0002-…` : inchangé (un ADR ne se modifie pas ; sous réserve de l'amendement de l'AC-6, voir `decisions.md`).
- `plugins/atelier/.claude-plugin/plugin.json` : version mineure suivante.
- `lib/` : inchangé, sauf correction révélée par la CI (tranche 4), avec son test.
- Hors périmètre : les `-c user.name…` de `helpers.mjs` et les `GIT_ENV` des tests compagnon, devenus redondants mais valables.

## Tranches
1. Dossiers temporaires résolus : `temporaryDirectory` passe par `realpathSync.native`, test de l'AC-3 (comparaison à `realpathSync.native` et à `rev-parse --show-toplevel`) — AC couverts : AC-3 — TDD : non
2. Isolation de la configuration git par préchargement : phase tests, le fichier `git-test-env.test.mjs` ; phase build, le module, le `.gitconfig`, le script `test`, la limite dans `CLAUDE.md` (Commandes) — AC couverts : AC-1, AC-2 — TDD : oui
3. CI et Node 22 minimum : `tests.yml`, `engines` des deux `package.json`, mentions de Node 20 (`CLAUDE.md`, site) ; PR ouverte en brouillon dès cette tranche pour que la CI tourne — AC couverts : AC-4, AC-6 — TDD : non
4. Corrections révélées par la CI : chaque échec consigné dans `decisions.md` avec sa cause ; chaque correction de `lib/` avec son test ; un défaut trop gros ouvre un FIX et le test passe en `skip` ; tranche retirée si la CI est verte du premier coup — AC couverts : AC-4 — TDD : non
5. Version, protection de `main`, essai en échec : `npm run version:minor` après intégration de `main` à jour ; entrée de `decisions.md` avec les lectures d'avant (`/branches/main/protection`, `/rules/branches/main`), le corps exact du `PUT` et la commande de retour arrière, relue en revue avant exécution ; puis, avec l'accord de l'utilisateur, dans l'ordre SD20 : poser la protection, essai en échec, relire la protection — AC couverts : AC-4, AC-5, AC-7 — TDD : non

## Risques et points d'attention
- Casses découvertes seulement au build de la tranche 2, tests figés : avant de commiter les tests, lancer `npm test` à la main avec les trois variables pointant vers une copie de travail du `.gitconfig` (dossier temporaire), et corriger dans la phase tests ce qui casse.
- `core.autocrlf=false` sous Windows (la configuration système de Git for Windows, désormais ignorée, le met à `true`) : `.gitattributes` force LF partout, risque faible ; le reste relève de la tranche 4.
- Le `PUT` de la protection (zone critique) remplace toute la protection classique, et le format du GET n'est pas celui du PUT (`enforce_admins` objet en lecture, booléen en écriture ; restrictions de revue en objets en lecture, en listes de logins et de slugs en écriture ; quatre clés de premier niveau obligatoires, `null` permis) : corps construit à la main depuis la lecture, relu en revue, exécuté avec l'accord de l'utilisateur. Un 403 (dépôt privé sur plan gratuit) rendrait l'AC-5 impossible : à vérifier dès la lecture d'avant.
- Essai en échec : jamais de `gh pr merge --admin` sur la PR jetable ; la fermer et supprimer sa branche distante dès l'observation faite.
- Version : `bump-version.mjs` part de la version de la branche ; intégrer `main` juste avant la montée.
- Suppression des variables `GIT_*` (zone critique) : `GIT_INDEX_FILE` et `GIT_DIR` doivent partir (hérités d'un hook git ou d'une passerelle) ; `GIT_EXEC_PATH` et `GIT_TRACE*` doivent rester.
- AC-3 prouve peu en local (TEMP en nom long : le test passerait avant le correctif) ; la preuve du nom court vient de la CI `windows-latest`, en tranche 3.
