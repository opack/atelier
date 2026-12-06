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
rel_origin: FIX-25/F1
---

# TEC-72 Suite de tests portable

<!-- Chantier technique sans impact utilisateur direct : CI, outillage, dépendances, configuration, sécurité, infra, migration.
Petite tâche (règle ESLint, montée de version) : seules les sections 1, 2 et 5 sont obligatoires. -->

## 1. Quoi
<!-- Le changement technique, en une ou deux phrases. -->
Lot 1 d'EPIC-55. La suite de tests du plugin donne le même résultat sur toute machine : chaque `git` lancé par un test, directement ou par la CLI, ignore la configuration git de la machine. Une CI lance `npm test` sous Node 22 et 24, sur Linux et sur Windows, à chaque PR vers `main`, et bloque la fusion en cas d'échec. Node 22 devient la version minimale déclarée.

## 2. Pourquoi
<!-- Le déclencheur : risque, dépréciation, échéance, douleur récurrente, faille. Ce qui arrive si on ne fait rien. -->
- Des tests écrits sous Linux cassent sous Windows. Pendant la tranche 6 de FEAT-52, le `~/.config/git/ignore` de l'utilisateur, que git lit par `XDG_CONFIG_HOME`, ignorait `.claude/settings.local.json` et cassait 3 tests. Aujourd'hui, `test/helpers.mjs` ne fixe que l'identité et `commit.gpgsign` ; la configuration globale, système et XDG de la machine reste lue.
- Aucune CI ne lance les tests : seul le site est construit (`.github/workflows/site.yml`). Une régression ou une casse propre à une plateforme n'est vue que sur la machine de celui qui lance `npm test` (suite `FIX-25/F1`).
- Node 20, le minimum déclaré, est en fin de vie depuis avril 2026.
- Ce lot passe en premier dans l'EPIC : la CI protège tous les lots suivants, et les accélérations du lot 2 sont vérifiées sur les deux plateformes.

## 3. Périmètre
<!-- Fichiers, services, environnements concernés. Hors périmètre. Optionnel pour une petite tâche. -->
- **Isolation de la configuration git** dans les utilitaires de test (`plugins/atelier/test/helpers*.mjs`, ou un module chargé par tous les fichiers de test) : `GIT_CONFIG_NOSYSTEM`, `XDG_CONFIG_HOME` vide, `GIT_CONFIG_GLOBAL` vers un fichier propre aux tests qui porte l'identité, `commit.gpgsign=false`, `core.autocrlf=false` et `init.templateDir` vide. Elle couvre aussi les fichiers de test qui n'importent pas `helpers.mjs` et lancent `git` (`commit-docs`, `companion-flow`), et ceux qui ont leurs propres variables `GIT_CONFIG_*`, sans qu'aucun test n'ait à y penser.
- **Répertoire temporaire résolu** : les dossiers temporaires des tests passent par leur chemin réel (`realpathSync`). Sous Windows, `mkdtempSync` peut rendre un chemin court (`RUNNER~1`), alors que `git rev-parse` rend le chemin long ; on corrige les utilitaires, pas chaque test.
- **CI** : un workflow `.github/workflows/tests.yml` lance `npm test` sur `pull_request` vers `main` et sur `push` vers `main`, en matrice Node 22 et 24 × `ubuntu-latest` et `windows-latest`, sans `npm install` (aucune dépendance). La version de git des runners est affichée dans le journal (minimum documenté : 2.36).
- **Protection de `main`** : le contrôle de chacune des 4 combinaisons est déclaré obligatoire par `gh api`, avec l'accord de l'utilisateur au moment de le faire. Les règles déjà en place sur `main` sont lues d'abord et conservées. Le réglage appliqué est consigné dans le bilan.
- **Node 22 minimum** : `engines` (`"node": ">=22"`) dans `package.json` (racine) et `plugins/atelier/package.json`, `CLAUDE.md` (Conventions), le site (`guide/demarrage-rapide.md`, `projet/installation.md` aux deux endroits), l'ADR 0002 mis à jour selon la règle des ADR en vigueur sur `main`.
- **Tranche de corrections** : les échecs que révèlent les premiers passages en CI (chemins, casse, fins de ligne, lanceur `.cmd`) se corrigent dans une tranche dédiée, chacun listé dans `decisions.md` avec sa cause.
- **Version** : montée mineure (`npm run version:minor`, 0.21.0), le prérequis de Node changeant.

Hors périmètre :
- Toute accélération de la suite (dépôts partagés, mesures, CLI dans le processus) : lots 2 et 7 d'EPIC-55.
- Le retrait de tests et la règle des tests de chantier : lots 3 à 6.
- macOS dans la matrice : aucun utilisateur connu ; Linux couvre le comportement POSIX.
- Une vérification de la version de Node au lancement de la CLI : `engines` documente le minimum, sans l'imposer.
- La CI du site (`site.yml`) : inchangée.

## 4. Impacts indirects
<!-- Comportement visible malgré tout ? Données, déploiement, coûts, autres développeurs. Optionnel pour une petite tâche.
Question si manquant : qu'est-ce qui pourrait changer pour l'utilisateur malgré tout ? -->
- Utilisateurs du plugin : Node 22 devient le prérequis documenté. Rien ne bloque Node 20 à l'exécution, mais il n'est plus testé.
- Contributeurs : une PR vers `main` ne fusionne plus tant que les 4 lancements ne sont pas verts. Une PR ouverte avant la protection passe sous la règle à sa prochaine mise à jour.
- Branches en cours : la protection ne vise que `main`. Les branches d'intégration (`epic/*`) ne sont pas protégées.
- Coût : 4 lancements par PR et par push sur `main`. Les minutes Windows comptent double sur un dépôt privé ; sur un dépôt public, elles sont gratuites.
- Durée : un lancement Windows de la CI peut dépasser les 269 s de la référence locale. Le délai des contrôles locaux (300 s) n'est pas en jeu ; un délai de job de 30 min borne la CI.

## 5. Vérification
<!-- Comment prouve-t-on que ça marche : CI verte, test de règles, déploiement sur un environnement, mesure avant / après.
Format : - AC-1 : Étant donné …, quand …, alors … -->
- AC-1 : Étant donné une configuration git de machine piégée (un `XDG_CONFIG_HOME` dont `git/ignore` ignore `.claude/` et `*.md`, une configuration globale avec `core.autocrlf=true`, `commit.gpgsign=true` et `init.defaultBranch=trunk`, une configuration système désignée par `GIT_CONFIG_SYSTEM`), quand un `git` est lancé par les utilitaires de test, directement ou par la CLI, alors aucun de ces réglages n'est lu : les fichiers ne sont pas ignorés, aucune signature n'est tentée, la branche initiale et les fins de ligne sont celles de la configuration des tests ; test automatique qui lance la suite ou les utilitaires sous cet environnement piégé.
- AC-2 : Étant donné un fichier de test qui n'importe pas `helpers.mjs` et lance `git` (`commit-docs.test.mjs`, `companion-flow.test.mjs`), quand la suite est lancée sous l'environnement piégé de l'AC-1, alors il passe aussi ; vérifié par le même lancement que l'AC-1.
- AC-3 : Étant donné un dossier temporaire créé par les utilitaires de test, quand un test compare son chemin à celui que rend `git rev-parse --show-toplevel` ou la CLI, alors les deux sont identiques, y compris sous Windows avec un `TEMP` en chemin court ; vérifié par un test automatique et par la CI `windows-latest`.
- AC-4 : Étant donné une PR vers `main`, quand elle est ouverte ou mise à jour, alors le workflow `tests.yml` lance `npm test` sous Node 22 et 24 sur `ubuntu-latest` et `windows-latest`, et la PR est en échec si l'un des 4 lancements échoue ; vérifié par la CI de la PR de ce chantier, verte sur les 4, et par un essai en échec (un commit temporaire qui casse un test, poussé puis retiré, dont l'exécution rouge est citée dans le bilan).
- AC-5 : Étant donné la protection de la branche `main`, quand on la lit (`gh api repos/{owner}/{repo}/branches/main/protection`), alors les 4 contrôles de `tests.yml` y figurent comme obligatoires, et les règles qui existaient avant y sont toujours ; réglage et sortie consignés dans le bilan.
- AC-6 : Étant donné `CLAUDE.md`, le site, l'ADR 0002 et les deux `package.json`, quand on les lit, alors ils déclarent Node 22 au minimum, sans autre mention de Node 20 comme minimum ; vérifié en revue.
- AC-7 : Étant donné la branche du chantier avant fusion, quand on lit `plugins/atelier/.claude-plugin/plugin.json`, alors sa version est 0.21.0 ; vérifié en revue.

## 6. Retour arrière
<!-- Comment annuler si ça casse en production. Optionnel pour une petite tâche. -->
- CI qui bloque à tort : retirer les contrôles obligatoires de la protection de `main` (`gh api`, même commande avec la liste précédente, consignée dans le bilan), puis corriger.
- Isolation qui casse des tests : revert du commit de la tranche ; la suite retrouve son comportement d'avant.
- Node 22 : revert des mentions et de `engines` ; aucune donnée en jeu.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
