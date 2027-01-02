---
id: TEC-72
type: TEC
title: Suite de tests portable
status: done
branch: tec/TEC-72-suite-tests-portable
created_at: 2026-12-06
signed_by: Opack
signed_at: 2026-12-06
rel_parent: EPIC-55
rel_origin: FIX-25/F1, FEAT-52/F3
slice_tdd: 
slice: work-item
slice_base: 50ce621a1c7670a5b69f7981efd265652b75e7f2
tests_commit: 
last_slice: 4
reviewed_commit: a90b62351b962a1ef59c20c5e81e476f1a87787e
done_at: 2026-12-06
---

# TEC-72 Suite de tests portable

<!-- Chantier technique sans impact utilisateur direct : CI, outillage, dépendances, configuration, sécurité, infra, migration.
Petite tâche (règle ESLint, montée de version) : seules les sections 1, 2 et 5 sont obligatoires. -->

## 1. Quoi
<!-- Le changement technique, en une ou deux phrases. -->
Lot 1 d'EPIC-55. Lancée par `npm test`, la suite de tests du plugin donne le même résultat sur toute machine du point de vue de git : chaque `git` lancé par un test, directement ou par la CLI, ignore la configuration git de la machine (fichiers de configuration système, globale et XDG, fichiers d'exclusion et d'attributs par défaut, variables `GIT_*` héritées). Une CI lance `npm test` sous Node 22 et 24, sur Linux et sur Windows, à chaque PR vers `main`, et bloque la fusion en cas d'échec. Node 22 devient la version minimale déclarée.

## 2. Pourquoi
<!-- Le déclencheur : risque, dépréciation, échéance, douleur récurrente, faille. Ce qui arrive si on ne fait rien. -->
- Le résultat des tests dépend de la machine et de sa plateforme. Pendant la tranche 6 de FEAT-52, le `~/.config/git/ignore` de l'utilisateur ignorait `.claude/settings.local.json` et cassait 3 tests (suite `FEAT-52/F3`). Aujourd'hui, `test/helpers.mjs` ne fixe que l'identité et `commit.gpgsign` ; la configuration de la machine reste lue.
- Aucune CI ne lance les tests : seul le site est construit (`.github/workflows/site.yml`). Une régression ou une casse propre à une plateforme n'est vue que sur la machine de celui qui lance `npm test` (suite `FIX-25/F1`).
- Node 20, le minimum déclaré, est en fin de vie depuis avril 2026.
- Ce lot passe en premier dans l'EPIC : la CI protège tous les lots suivants, et les accélérations du lot 2 sont vérifiées sur les deux plateformes.

## 3. Périmètre
<!-- Fichiers, services, environnements concernés. Hors périmètre. Optionnel pour une petite tâche. -->
**Isolation de la configuration git** (SB1, SB2, SD5 à SD7, SD10).
- Un module d'environnement de test, `scripts/git-test-env.mjs`, hors des `testPaths` (pour que la garde du gel le laisse modifiable en phase build, SB4), est préchargé par `node --test --import` dans le script `test` du `package.json` racine. `npm test`, donc `atelier checks` et la CI, le chargent avant tout fichier de test : aucun test n'a à y penser, qu'il importe `helpers.mjs` ou non (`windows-launcher.test.mjs` lance `git` sans l'importer).
- Ce module règle `process.env`, hérité par tout `git` et tout `node` lancé par les tests :
  - `GIT_CONFIG_NOSYSTEM=1` ;
  - `GIT_CONFIG_GLOBAL` vers un fichier statique versionné à côté du module (chemin absolu résolu depuis `import.meta.url`, aucune écriture au lancement), qui porte l'identité (`user.name`, `user.email`), `commit.gpgsign=false`, `tag.gpgsign=false`, `core.autocrlf=false`, `init.defaultBranch=main`, `core.excludesFile` et `core.attributesFile` vides (aucun fichier lu : un fichier statique ne peut pas porter le chemin absolu d'un fichier du dépôt ; comportement vérifié par l'AC-1) ;
  - `XDG_CONFIG_HOME` vers le dossier du module, qui ne contient aucun sous-dossier `git/` (SD14 : git ne versionne pas un dossier vide) ;
  - suppression des variables héritées qui primeraient sur ces fichiers (SD18) : celles de `git rev-parse --local-env-vars` recopiées en dur, sans lancer `git` au préchargement (`GIT_ALTERNATE_OBJECT_DIRECTORIES`, `GIT_CONFIG`, `GIT_CONFIG_PARAMETERS`, `GIT_CONFIG_COUNT`, `GIT_OBJECT_DIRECTORY`, `GIT_DIR`, `GIT_WORK_TREE`, `GIT_IMPLICIT_WORK_TREE`, `GIT_GRAFT_FILE`, `GIT_INDEX_FILE`, `GIT_NO_REPLACE_OBJECTS`, `GIT_REPLACE_REF_BASE`, `GIT_PREFIX`, `GIT_SHALLOW_FILE`, `GIT_COMMON_DIR`), plus `GIT_CONFIG_KEY_n` / `GIT_CONFIG_VALUE_n`, `GIT_CONFIG_SYSTEM`, `GIT_TEMPLATE_DIR`, `GIT_NAMESPACE`, `GIT_SSH`, `GIT_SSH_COMMAND` ; les autres `GIT_*`, dont `GIT_TRACE*` (mesure du lot 2), sont gardés.
- Les variables `GIT_CONFIG_*` que des tests posent eux-mêmes (`helpers-companion.mjs`, `companion-flow.test.mjs`, `commit-docs.test.mjs`) restent valables : elles s'ajoutent au fichier des tests.
- Limites : un fichier lancé seul par `node --test <fichier>`, sans `--import`, n'est pas isolé ; `CLAUDE.md` (Commandes) le dit. `safe.directory` venant de la configuration globale neutralisée, un test qui lancerait `git` dans un dépôt d'un autre propriétaire échouerait (« dubious ownership ») ; aucun test ne le fait. L'isolation porte sur git : la configuration de Claude Code (`~/.claude`, lue sans `CLAUDE_CONFIG_DIR`) est hors périmètre.

**Répertoire temporaire résolu** (SD1). Les dossiers temporaires des utilitaires de test passent par `realpathSync.native`, qui développe sous Windows les noms courts (`RUNNER~1`), comme `git rev-parse` ; `lib/` l'utilise déjà (`lib/cli/companion-roots.mjs`). On corrige les utilitaires, pas chaque test.

**CI** (SD8, SD11, SD2). Un workflow `.github/workflows/tests.yml` :
- déclenché sur `pull_request` vers `main` et `epic/**`, et sur `push` vers `main`, sans filtre `paths` (un contrôle obligatoire jamais lancé bloquerait les PR de documentation) ;
- matrice Node 22 et 24 × `ubuntu-latest` et `windows-latest`, `fail-fast: false` (chaque exécution montre toutes les plateformes en échec) ;
- `permissions: contents: read`, `timeout-minutes: 30` par job, aucune installation (aucune dépendance) ;
- version de git des runners affichée dans le journal ; git 2.36, le minimum documenté, n'est pas testé (limite connue) ;
- un job agrégateur `tests` (`needs` sur la matrice, `if: always()`, en échec si l'un des 4 lancements n'est pas réussi) : c'est le seul contrôle déclaré obligatoire, pour qu'un renommage de la matrice ne laisse pas les PR en attente.

**Protection de `main`** (SD2), posée par `gh api` avec l'accord de l'utilisateur au moment de le faire, juste avant la fusion de TEC-72 (SD15 : posée plus tôt, elle bloque toute autre PR vers `main` en attente d'un contrôle `tests` que `main` ne lance pas encore) :
- ordre de fin (SD20) : poser la protection, faire l'essai en échec de l'AC-4, relire la protection (AC-5), écrire le bilan, puis fusionner ; pendant cette fenêtre, les autres PR vers `main` attendent ;
- d'abord lire la protection classique (`/branches/main/protection` ; un 404 signifie qu'il n'y en a pas, consigné tel quel) et les règles actives sur `main` (`/rules/branches/main`, SD21), consignées dans le bilan ; le `PUT` remplace toute la protection classique : la requête reprend les règles lues ;
- contrôle obligatoire : le job `tests` ; `strict: false` (pas d'obligation d'être à jour de `main`, chaque fusion parallèle relancerait les 4 jobs) ;
- `enforce_admins: false` : l'administrateur garde un contournement explicite, et ses pushes directs sur `main` restent possibles ; « bloque la fusion » s'entend ainsi ;
- réglage et commande de retour arrière consignés dans le bilan.

**Node 22 minimum** (SD12). `engines` (`"node": ">=22"`) dans `package.json` (racine) et `plugins/atelier/package.json`, `CLAUDE.md` (Conventions), le site (`guide/demarrage-rapide.md`, `projet/installation.md` aux deux endroits). L'ADR 0002 n'est pas modifié (un ADR ne se modifie pas) : sa mention de Node 20 reste, historique. Les specs des autres chantiers ne sont pas modifiées (EPIC-14 mentionne encore Node 20 : à lui de s'amender).

**Tranche de corrections** (SD4). Les échecs révélés par les premiers passages en CI se corrigent dans une tranche dédiée, chacun listé dans `decisions.md` avec sa cause. Une correction de `lib/` vient avec son test. Un défaut qui demande plus qu'un petit correctif ouvre un FIX : le test concerné est marqué `skip` avec l'identifiant du FIX, consigné au bilan.

**Version** (SD9). Montée mineure (`npm run version:minor`) : la mineure suivant la version de `main` au moment de la fusion (0.21.0 aujourd'hui), le prérequis de Node changeant.

Hors périmètre :
- Toute accélération de la suite (dépôts partagés, mesures, CLI dans le processus) : lots 2 et 7 d'EPIC-55.
- Le retrait de tests et la règle des tests de chantier : lots 3 à 6.
- macOS dans la matrice : aucun utilisateur connu ; Linux couvre le comportement POSIX.
- Une vérification de la version de Node au lancement de la CLI : `engines` documente le minimum, sans l'imposer.
- La protection des branches `epic/*` : la CI y tourne, sans contrôle obligatoire.
- La CI du site (`site.yml`) : inchangée.

## 4. Impacts indirects
<!-- Comportement visible malgré tout ? Données, déploiement, coûts, autres développeurs. Optionnel pour une petite tâche.
Question si manquant : qu'est-ce qui pourrait changer pour l'utilisateur malgré tout ? -->
- Utilisateurs du plugin : Node 22 devient le prérequis documenté. Rien ne bloque Node 20 à l'exécution, mais il n'est plus testé.
- Contributeurs : une PR vers `main` ne fusionne plus tant que le job `tests` n'est pas vert, sauf contournement explicite de l'administrateur. Pendant la fenêtre de fin de TEC-72, une PR ouverte vers `main` reste bloquée (contrôle attendu) ; après la fusion, son prochain push (ou une fermeture puis réouverture) lance `tests.yml`, pris par GitHub dans le commit de fusion avec `main`, sans mise à jour de sa branche ; d'ici là, contournement par l'administrateur (SD15, SD22).
- Lancer un seul fichier de test sans `npm test` (`node --test <fichier>`) n'isole plus rien : il faut ajouter `--import ./scripts/git-test-env.mjs`.
- Durée : un lancement Windows de la CI peut dépasser les 269 s de la référence locale ; le `timeout-minutes` de 30 min le borne. Le délai des contrôles locaux (300 s) n'est pas en jeu : le préchargement ne coûte rien de mesurable.

## 5. Vérification
<!-- Comment prouve-t-on que ça marche : CI verte, test de règles, déploiement sur un environnement, mesure avant / après.
Format : - AC-1 : Étant donné …, quand …, alors … -->
- AC-1 (SB2, SB3, SB5) : Étant donné deux machines piégées, A (un `HOME` et un `USERPROFILE` vers un dossier personnel dont `.config/git/ignore` ignore `*.md` et dont `.gitconfig` porte `core.autocrlf=true`, `commit.gpgsign=true`, `gpg.program` vers un programme inexistant et `init.defaultBranch=trunk`, avec `XDG_CONFIG_HOME` absent ; un `GIT_CONFIG_SYSTEM` vers un fichier piégé ; `GIT_CONFIG_PARAMETERS` et `GIT_DIR` hérités) et B (un `XDG_CONFIG_HOME` dont `git/ignore` ignore `.claude/`, avec un `HOME` et un `USERPROFILE` vers un dossier vide et un `GIT_CONFIG_SYSTEM` vers un fichier vide), l'environnement de chacune partant de `process.env` sans les variables que pose le préchargement (SD19), quand un `node` lancé avec le préchargement de `scripts/git-test-env.mjs` interroge git dans un dépôt temporaire, alors, pour chaque piège, une observation qui lui est propre montre qu'il n'est pas lu : `git check-ignore` ne voit ignoré ni un `.md` (A) ni un fichier de `.claude/` (B) ; `git config --show-origin` donne `core.autocrlf`, `init.defaultBranch` et `commit.gpgsign` depuis le fichier des tests (`false`, `main`, `false`) et ne voit ni la clé de `GIT_CONFIG_PARAMETERS` ni celle du fichier `GIT_CONFIG_SYSTEM` ; `git rev-parse --git-dir` désigne le dépôt temporaire ; et sous A, `init`, `add` puis `commit` réussissent sans signature. Un témoin, les mêmes observations (sans le commit) sous les mêmes machines sans le préchargement, voit chaque piège : le test échoue si le témoin n'en voit pas un. Test automatique qui ne relance pas la suite.
- AC-2 (SB1, SD13) : Étant donné un fichier de test lancé par `npm test`, quand il interroge git depuis son propre processus (`git config --show-origin init.defaultBranch`, dans un dossier temporaire), alors la valeur vient du fichier des tests : retirer `--import` du script `test` fait échouer ce test, et c'est voulu qu'il échoue lancé seul sans `--import` (limite du §3) ; test automatique.
- AC-3 (SD1) : Étant donné un dossier temporaire créé par les utilitaires de test, quand on le compare à son `realpathSync.native` et, après normalisation par `path.resolve`, au `git rev-parse --show-toplevel` d'un dépôt créé dedans, alors ils sont égaux ; test automatique ; le cas d'un `TEMP` en nom court est prouvé par la CI `windows-latest`.
- AC-4 (SD3) : Étant donné une PR vers `main`, quand elle est ouverte ou mise à jour, alors `tests.yml` lance `npm test` sous Node 22 et 24 sur `ubuntu-latest` et `windows-latest`, le job `tests` est en échec si l'un des 4 lancements échoue, et la PR ne peut pas fusionner sans contournement de l'administrateur ; vérifié par la CI de la PR de ce chantier, verte sur les 4, et par un essai en échec une fois la protection posée (SD16) : une PR jetable vers `main`, depuis une branche dérivée de celle du chantier avec un commit qui casse un fichier de `lib/`, observée puis fermée sans fusion et sa branche supprimée ; le bilan cite `gh pr view --json headRefOid,mergeStateStatus,statusCheckRollup` relevé une fois les jobs terminés (relu tant que l'état vaut `UNKNOWN`) : commit de tête cassé, `tests` en `FAILURE`, état `BLOCKED`.
- AC-5 (SD2, SD17) : Étant donné la protection de la branche `main`, quand on la lit (`gh api repos/{owner}/{repo}/branches/main/protection` et `gh api repos/{owner}/{repo}/rules/branches/main`), alors le contrôle `tests` y est obligatoire, `strict` et `enforce_admins` valent `false`, et les règles qui existaient avant (protection classique et règles actives, lues avant la pose) y sont toujours ; lectures d'avant et d'après consignées dans le bilan.
- AC-6 : Étant donné `CLAUDE.md`, le site et les deux `package.json`, quand on les lit, alors ils déclarent Node 22 au minimum, sans autre mention de Node 20 comme minimum ; vérifié en revue.
- AC-7 (SD9) : Étant donné la branche du chantier au moment de la fusion, quand on lit `plugins/atelier/.claude-plugin/plugin.json`, alors sa version est la mineure suivant celle de `main` ; vérifié en revue.

## 6. Retour arrière
<!-- Comment annuler si ça casse en production. Optionnel pour une petite tâche. -->
- CI qui bloque à tort : retirer le contrôle obligatoire de la protection de `main` (`gh api`, commande consignée dans le bilan), puis corriger.
- Isolation qui casse des tests : revert des commits de la tranche ; le script `test` retrouve sa forme d'avant.
- Node 22 : revert des mentions et de `engines` ; aucune donnée en jeu.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
- 2026-12-06 : retrait de `init.templateDir` vide du fichier de configuration des tests (§3), parce que la configuration globale et système neutralisée et `GIT_TEMPLATE_DIR` supprimé suffisent, et que ce réglage ferait disparaître `.git/info/exclude` sous deux utilitaires de test (décision du plan, `decisions.md`) ; l'ADR 0002 retiré du § Node 22 et de l'AC-6, parce que la règle des ADR sur `main` interdit de modifier un ADR et qu'un ADR de remplacement est disproportionné pour une ligne de coût : 0002 garde sa mention de Node 20, historique.
- 2026-12-06 : tests rouverts (gel quitté : 1b43b93) : OD3 : les tests ne vérifient que 3 des variables GIT_* à retirer et pas la conservation de GIT_TRACE* et GIT_EXEC_PATH ; le défaut OD1 est passé
- 2026-12-06 : tests regelés : fc2de5d
- 2027-01-01 : `tdd: yes` retiré de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
