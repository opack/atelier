---
id: TEC-75
type: TEC
title: Mesurer et accélérer la suite de tests
status: signed
tdd: no
branch: tec/TEC-75-mesurer-accelerer-suite
created_at: 2026-12-06
signed_by: Opack
signed_at: 2026-12-06
rel_parent: EPIC-55
rel_depends_on: TEC-72
rel_origin: TEC-23/F1
slice_tdd: no
---

# TEC-75 Mesurer et accélérer la suite de tests

<!-- Chantier technique sans impact utilisateur direct : CI, outillage, dépendances, configuration, sécurité, infra, migration.
Petite tâche (règle ESLint, montée de version) : seules les sections 1, 2 et 5 sont obligatoires. -->

## 1. Quoi
<!-- Le changement technique, en une ou deux phrases. -->
Lot 2 d'EPIC-55. Mesurer d'abord la suite (durée par fichier de test, nombre de processus `git` et `node` lancés, médiane de départ), puis l'accélérer en remplaçant la création d'un dépôt git par test (`git init`, `add`, `commit`) par la copie de dépôts modèles créés une fois par processus de test. La médiane obtenue est consignée au bilan. AC d'EPIC-55 visé : AC-9 (partiel).

## 2. Pourquoi
<!-- Le déclencheur : risque, dépréciation, échéance, douleur récurrente, faille. Ce qui arrive si on ne fait rien. -->
`npm test` prend 269 s de médiane (référence d'EPIC-55, 2026-12-05) pour un délai de contrôle (`checkTimeoutSeconds`) de 300 s : un lancement sous charge (300 s mesurés) le dépasse déjà, et deux worktrees qui lancent la suite en même temps se gênent. La durée vient des processus : environ 240 appels de `makeRepository`, `makeWorkItemsRepository` ou `makeSlicedRepository` dans les tests, chacun avec plusieurs `git`, plus un `node` par appel de la CLI ; sous Windows, chaque processus coûte des dizaines de millisecondes. Sans mesure, le lot 7 (CLI dans le processus) et le levier « moins de `git` par commande » se décideraient à l'aveugle. Suite `TEC-23/F1`, traitée entièrement (SD6) : son parallélisme est venu de REF-16, il reste « réduire les processus lancés par les tests (dépôts de test partagés) », exactement ce chantier.

## 3. Périmètre
<!-- Fichiers, services, environnements concernés. Hors périmètre. Optionnel pour une petite tâche. -->
- Mesure : un script durable `scripts/measure-tests.mjs` (nom provisoire), lancé par `npm run` (script ajouté au `package.json` racine) et cité dans les Commandes de `CLAUDE.md`, sans dépendance. Le lot 7 et la clôture d'EPIC-55 le réutilisent pour mesurer dans les mêmes conditions. Il lance chaque fichier de test seul, avec `--import ./scripts/git-test-env.mjs`, un `GIT_TRACE2_EVENT` vers un emplacement propre au fichier pour compter ses `git`, et un module préchargé par `NODE_OPTIONS` pour compter ses `node`. Ces durées par fichier sont des durées en série : elles classent les fichiers, elles ne se comparent pas à la médiane de `npm test`, mesurée à part (AC-2, AC-5) (SD1). Le script n'a pas de test : il est relancé et relu au lot 7 et à la clôture ; ce choix est noté au bilan (SD8).
- Dépôts modèles : `plugins/atelier/test/helpers.mjs` (`makeRepository`, `makeWorkItemsRepository`, `makeSlicedRepository`), `plugins/atelier/test/helpers-companion.mjs` (`clientRepository`, `companionRepository`) (SD4) et un nouveau fichier d'utilitaires pour le code nouveau. Un modèle par dépôt de base (par `defaultBranch` pour `makeRepository`), créé à la première demande dans chaque processus de test, jamais au chargement des utilitaires ; le contenu propre au test (chantiers, branches, plan, en-têtes) est ajouté et committé comme aujourd'hui, sans cache par jeu d'arguments (SB2). Une copie est un dépôt autonome : ni `git clone --shared` ni fichier `alternates` (SD3). signatures exportées inchangées (plan d'EPIC-55 : `helpers.mjs` est touché par beaucoup de branches). Pas de scission de `helpers.mjs` (311 lignes, sous la limite de 400) : le nouveau fichier suffit à limiter les conflits ; écart au plan d'EPIC-55 consigné dans son `decisions.md` (SD7).
- Hors périmètre : les `git init` écrits directement dans les tests (`band`, `companion*`, `write-guard-companion`, dépôts `--bare`), voulus par ces tests (SD4) ; la CLI appelée dans le processus (lot 7) ; moins de `git` lancés par chaque commande de la CLI (REF éventuel, décidé après cette mesure) ; le retrait de tests (lots 3 à 6) ; tout changement dans `lib/` ou `bin/`.

## 4. Impacts indirects
<!-- Comportement visible malgré tout ? Données, déploiement, coûts, autres développeurs. Optionnel pour une petite tâche.
Question si manquant : qu'est-ce qui pourrait changer pour l'utilisateur malgré tout ? -->
Aucun pour l'utilisateur du plugin : seuls les tests et l'outillage changent. Pour les autres branches : conflits possibles sur `test/helpers.mjs` (signatures gardées pour les limiter). Risque propre : un dépôt copié qui partage un état avec un autre test (références, index, hooks) ; chaque copie doit rester indépendante.

## 5. Vérification
<!-- Comment prouve-t-on que ça marche : CI verte, test de règles, déploiement sur un environnement, mesure avant / après.
Format : - AC-1 : Étant donné …, quand …, alors … -->
- AC-1 : Étant donné le script de mesure, quand il est lancé sur la suite, alors il donne la durée de chaque fichier de test et le nombre de processus `git` et `node` lancés, par fichier et au total ; vérifié en le lançant, sortie consignée au bilan.
- AC-2 : Étant donné la branche au départ du chantier (`main` après TEC-72), quand la suite est mesurée (`npm test`, médiane de 3 lancements), alors la médiane de départ, le classement des fichiers les plus lents et des plus gros lanceurs de processus et les conditions de mesure sont consignés au bilan : versions de Node et de git, OS, nombre de cœurs, aucune autre suite ni autre worktree en cours, commit mesuré (SD5).
- AC-3 : Étant donné un test qui appelle `makeRepository`, `makeWorkItemsRepository`, `makeSlicedRepository`, `clientRepository` ou `companionRepository`, quand il obtient son dépôt, alors le dépôt de base est une copie d'un modèle créé à la première demande dans le processus de test, et seul le contenu propre au test y est ajouté et committé ; vérifié en revue et par le script de mesure : au moins 3 processus `git` de moins par appel au-delà du premier de chaque processus de test, par rapport à l'AC-2 (SB2).
- AC-4 : Étant donné un dépôt copié d'un modèle, quand il vient d'être obtenu, alors `git status --porcelain` est vide et son `HEAD` est celui du modèle ; et étant donné deux copies du même modèle, quand l'une est modifiée (commit, branche, index, configuration, `.git/info/exclude`), alors l'autre et le modèle sont inchangés ; vérifié par un test (SD3).
- AC-5 : Étant donné la fin du chantier, quand la suite est mesurée dans les conditions de l'AC-2 (même machine, `npm test`, médiane de 3 lancements), alors la médiane est inférieure à celle de l'AC-2 et au plus égale au seuil chiffré fixé par amendement juste après l'AC-2, une fois connue la part des processus de création de dépôts (SB1), la CI de TEC-72 est verte sous Linux et Windows, et la mesure, ses conditions et l'écart avec l'AC-2 sont consignés au bilan. Si l'une des conditions de l'AC-2 a changé entre-temps, l'AC-2 est refait avant cette mesure (SD5).
- AC-6 : Étant donné la fin du chantier, quand on compare la branche à `main`, alors aucun fichier `*.test.mjs` n'est modifié, hormis le test de l'AC-4 et des retouches listées au bilan avec leur raison, et `npm test` compte autant de tests qu'au départ plus ceux de l'AC-4 ; vérifié en revue par `git diff main... --stat -- plugins/atelier/test/` et la sortie de `npm test` (SD2).

## 6. Retour arrière
<!-- Comment annuler si ça casse en production. Optionnel pour une petite tâche. -->
Revert du commit de fusion : rien hors des tests, de `scripts/`, du `package.json` racine et de `CLAUDE.md` n'est touché (SD8).

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
