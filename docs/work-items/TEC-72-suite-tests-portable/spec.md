---
id: TEC-72
type: TEC
title: Suite de tests portable
status: draft
tdd: yes
branch: tec/TEC-72-suite-tests-portable
created_at: 2026-12-06
signed_by:
signed_at:
rel_parent: EPIC-55
rel_origin: FIX-25/F1, FEAT-52/F3
---

# TEC-72 Suite de tests portable

<!-- Chantier technique sans impact utilisateur direct : CI, outillage, dépendances, configuration, sécurité, infra, migration.
Petite tâche (règle ESLint, montée de version) : seules les sections 1, 2 et 5 sont obligatoires. -->

## 1. Quoi
<!-- Le changement technique, en une ou deux phrases. -->
Lot 1 d'EPIC-55. Lancée par `npm test`, la suite de tests du plugin donne le même résultat sur toute machine : chaque `git` lancé par un test, directement ou par la CLI, ignore la configuration git de la machine (fichiers de configuration système, globale et XDG, fichiers d'exclusion et d'attributs par défaut, variables `GIT_*` héritées). Une CI lance `npm test` sous Node 22 et 24, sur Linux et sur Windows, à chaque PR vers `main`, et bloque la fusion en cas d'échec. Node 22 devient la version minimale déclarée.

## 2. Pourquoi
<!-- Le déclencheur : risque, dépréciation, échéance, douleur récurrente, faille. Ce qui arrive si on ne fait rien. -->
- Des tests écrits sous Linux cassent sous Windows. Pendant la tranche 6 de FEAT-52, le `~/.config/git/ignore` de l'utilisateur ignorait `.claude/settings.local.json` et cassait 3 tests (suite `FEAT-52/F3`). Aujourd'hui, `test/helpers.mjs` ne fixe que l'identité et `commit.gpgsign` ; la configuration de la machine reste lue.
- Aucune CI ne lance les tests : seul le site est construit (`.github/workflows/site.yml`). Une régression ou une casse propre à une plateforme n'est vue que sur la machine de celui qui lance `npm test` (suite `FIX-25/F1`).
- Node 20, le minimum déclaré, est en fin de vie depuis avril 2026.
- Ce lot passe en premier dans l'EPIC : la CI protège tous les lots suivants, et les accélérations du lot 2 sont vérifiées sur les deux plateformes.

## 3. Périmètre
<!-- Fichiers, services, environnements concernés. Hors périmètre. Optionnel pour une petite tâche. -->
**Isolation de la configuration git** (SB1, SB2, SD5 à SD7, SD10).
- Un module d'environnement de test, `scripts/git-test-env.mjs`, hors des `testPaths` (pour que la garde du gel le laisse modifiable en phase build, SB4), est préchargé par `node --test --import` dans le script `test` du `package.json` racine. `npm test`, donc `atelier checks` et la CI, le chargent avant tout fichier de test : aucun test n'a à y penser, qu'il importe `helpers.mjs` ou non (`windows-launcher.test.mjs` lance `git` sans l'importer).
- Ce module règle `process.env`, hérité par tout `git` et tout `node` lancé par les tests :
  - `GIT_CONFIG_NOSYSTEM=1` ;
  - `GIT_CONFIG_GLOBAL` vers un fichier statique versionné à côté du module (chemin absolu résolu depuis `import.meta.url`, aucune écriture au lancement), qui porte l'identité (`user.name`, `user.email`), `commit.gpgsign=false`, `tag.gpgsign=false`, `core.autocrlf=false`, `init.defaultBranch=main`, `init.templateDir` vide, `core.excludesFile` et `core.attributesFile` vers un fichier vide versionné ;
  - `XDG_CONFIG_HOME` vers un dossier vide versionné ;
  - suppression des variables héritées qui primeraient sur ces fichiers : `GIT_DIR`, `GIT_WORK_TREE`, `GIT_INDEX_FILE`, `GIT_OBJECT_DIRECTORY`, `GIT_TEMPLATE_DIR`, `GIT_CONFIG`, `GIT_CONFIG_PARAMETERS`, `GIT_CONFIG_COUNT` et ses `GIT_CONFIG_KEY_n` / `GIT_CONFIG_VALUE_n`, `GIT_CONFIG_SYSTEM`, `GIT_SSH`, `GIT_SSH_COMMAND`.
- Les variables `GIT_CONFIG_*` que des tests posent eux-mêmes (`helpers-companion.mjs`, `companion-flow.test.mjs`, `commit-docs.test.mjs`) restent valables : elles s'ajoutent au fichier des tests.
- Limite : un fichier lancé seul par `node --test <fichier>`, sans `--import`, n'est pas isolé ; `CLAUDE.md` (Commandes) le dit.

**Répertoire temporaire résolu** (SD1). Les dossiers temporaires des utilitaires de test passent par `realpathSync.native`, qui développe sous Windows les noms courts (`RUNNER~1`), comme `git rev-parse` ; `lib/` l'utilise déjà (`lib/cli/companion-roots.mjs`). On corrige les utilitaires, pas chaque test.

**CI** (SD8, SD11, SD2). Un workflow `.github/workflows/tests.yml` :
- déclenché sur `pull_request` vers `main` et `epic/**`, et sur `push` vers `main`, sans filtre `paths` (un contrôle obligatoire jamais lancé bloquerait les PR de documentation) ;
- matrice Node 22 et 24 × `ubuntu-latest` et `windows-latest`, `fail-fast: false` (chaque exécution montre toutes les plateformes en échec) ;
- `permissions: contents: read`, `timeout-minutes: 30` par job, aucune installation (aucune dépendance) ;
- version de git des runners affichée dans le journal ; git 2.36, le minimum documenté, n'est pas testé (limite connue) ;
- un job agrégateur `tests` (`needs` sur la matrice, `if: always()`, en échec si l'un des 4 lancements n'est pas réussi) : c'est le seul contrôle déclaré obligatoire, pour qu'un renommage de la matrice ne laisse pas les PR en attente.

**Protection de `main`** (SD2), posée par `gh api` avec l'accord de l'utilisateur au moment de le faire :
- d'abord lire la protection classique (`/branches/main/protection`) et les rulesets (`/rulesets`) ; le `PUT` remplace toute la protection classique : la requête reprend les règles lues ;
- contrôle obligatoire : le job `tests` ; `strict: false` (pas d'obligation d'être à jour de `main`, chaque fusion parallèle relancerait les 4 jobs) ;
- `enforce_admins: false` : l'administrateur garde un contournement explicite, et ses pushes directs sur `main` restent possibles ; « bloque la fusion » s'entend ainsi ;
- réglage et commande de retour arrière consignés dans le bilan.

**Node 22 minimum** (SD12). `engines` (`"node": ">=22"`) dans `package.json` (racine) et `plugins/atelier/package.json`, `CLAUDE.md` (Conventions), le site (`guide/demarrage-rapide.md`, `projet/installation.md` aux deux endroits), l'ADR 0002 mis à jour selon la règle des ADR en vigueur sur `main`. Les specs des autres chantiers ne sont pas modifiées (EPIC-14 mentionne encore Node 20 : à lui de s'amender).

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
- Contributeurs : une PR vers `main` ne fusionne plus tant que le job `tests` n'est pas vert, sauf contournement explicite de l'administrateur. Une PR ouverte avant la protection passe sous la règle à sa prochaine mise à jour.
- Lancer un seul fichier de test sans `npm test` (`node --test <fichier>`) n'isole plus rien : il faut ajouter `--import ./scripts/git-test-env.mjs`.
- Durée : un lancement Windows de la CI peut dépasser les 269 s de la référence locale ; le `timeout-minutes` de 30 min le borne. Le délai des contrôles locaux (300 s) n'est pas en jeu : le préchargement ne coûte rien de mesurable.

## 5. Vérification
<!-- Comment prouve-t-on que ça marche : CI verte, test de règles, déploiement sur un environnement, mesure avant / après.
Format : - AC-1 : Étant donné …, quand …, alors … -->
- AC-1 (SB2, SB3) : Étant donné une machine piégée (un `HOME` et un `USERPROFILE` vers un dossier personnel dont `.config/git/ignore` ignore `*.md`, avec `XDG_CONFIG_HOME` absent ; un `XDG_CONFIG_HOME` dont `git/ignore` ignore `.claude/` ; une configuration globale de ce `HOME` avec `core.autocrlf=true`, `commit.gpgsign=true` et `init.defaultBranch=trunk` ; un `GIT_CONFIG_SYSTEM` vers un fichier piégé ; `GIT_CONFIG_PARAMETERS` et `GIT_DIR` hérités), quand un `node` lancé avec le préchargement de `scripts/git-test-env.mjs` fait `git init`, `add` et `commit` dans un dossier temporaire, alors : `git check-ignore` ne voit ignoré ni un `.md` ni un fichier de `.claude/`, `git config --show-origin` donne `core.autocrlf` et `init.defaultBranch` depuis le fichier des tests (`false`, `main`), et le commit réussit sans signature ; et un témoin, les mêmes commandes sous la même machine piégée sans le préchargement, voit chaque piège (le test échoue si le témoin ne le voit pas). Test automatique qui ne relance pas la suite.
- AC-2 (SB1) : Étant donné un fichier de test qui lance `git` sans importer `helpers.mjs` (`windows-launcher.test.mjs`, et un fichier qui n'importe rien des utilitaires), quand `npm test` le lance, alors son `git` voit l'environnement du module préchargé ; vérifié par un test automatique qui lit, dans un processus lancé comme `npm test` lance un fichier de test, l'origine de `init.defaultBranch` (`git config --show-origin`).
- AC-3 (SD1) : Étant donné un dossier temporaire créé par les utilitaires de test, quand on le compare à son `realpathSync.native` et, après normalisation par `path.resolve`, au `git rev-parse --show-toplevel` d'un dépôt créé dedans, alors ils sont égaux ; test automatique ; le cas d'un `TEMP` en nom court est prouvé par la CI `windows-latest`.
- AC-4 (SD3) : Étant donné une PR vers `main`, quand elle est ouverte ou mise à jour, alors `tests.yml` lance `npm test` sous Node 22 et 24 sur `ubuntu-latest` et `windows-latest`, le job `tests` est en échec si l'un des 4 lancements échoue, et la PR ne peut pas fusionner sans contournement de l'administrateur ; vérifié par la CI de la PR de ce chantier, verte sur les 4, et par un essai en échec, une fois la protection posée : un commit qui casse un fichier de `lib/` (pas un test, protégé par le gel), poussé puis annulé par `git revert` poussé à son tour, dans le même tour ; le bilan cite l'exécution rouge et `gh pr view --json mergeStateStatus` (`BLOCKED`) relevé pendant l'essai. Un vrai rouge de la tranche de corrections, relevé une fois la protection posée, en tient lieu.
- AC-5 (SD2) : Étant donné la protection de la branche `main`, quand on la lit (`gh api repos/{owner}/{repo}/branches/main/protection`), alors le contrôle `tests` y est obligatoire, `strict` et `enforce_admins` valent `false`, et les règles qui existaient avant (protection classique et rulesets) y sont toujours ; réglage et sortie consignés dans le bilan.
- AC-6 : Étant donné `CLAUDE.md`, le site, l'ADR 0002 et les deux `package.json`, quand on les lit, alors ils déclarent Node 22 au minimum, sans autre mention de Node 20 comme minimum ; vérifié en revue.
- AC-7 (SD9) : Étant donné la branche du chantier au moment de la fusion, quand on lit `plugins/atelier/.claude-plugin/plugin.json`, alors sa version est la mineure suivant celle de `main` ; vérifié en revue.

## 6. Retour arrière
<!-- Comment annuler si ça casse en production. Optionnel pour une petite tâche. -->
- CI qui bloque à tort : retirer le contrôle obligatoire de la protection de `main` (`gh api`, commande consignée dans le bilan), puis corriger.
- Isolation qui casse des tests : revert des commits de la tranche ; le script `test` retrouve sa forme d'avant.
- Node 22 : revert des mentions et de `engines` ; aucune donnée en jeu.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
