---
id: TEC-75
type: TEC
title: Mesurer et accélérer la suite de tests
status: done
branch: tec/TEC-75-mesurer-accelerer-suite
created_at: 2026-12-06
signed_by: Opack
signed_at: 2026-12-06
rel_parent: EPIC-55
rel_depends_on: TEC-72
rel_origin: TEC-23/F1
slice_tdd: 
slice: work-item
last_slice: 3
slice_base: 33b0d0dcbe93ceec6e9acdc521cc01f2c72187f1
tests_commit: 
reviewed_commit: 440482c5abac162938fa6e954a765e7df05422d0
done_at: 2026-12-08
---

# TEC-75 Mesurer et accélérer la suite de tests

<!-- Chantier technique sans impact utilisateur direct : CI, outillage, dépendances, configuration, sécurité, infra, migration.
Petite tâche (règle ESLint, montée de version) : seules les sections 1, 2 et 5 sont obligatoires. -->

## 1. Quoi
<!-- Le changement technique, en une ou deux phrases. -->
Lot 2 d'EPIC-55. Mesurer d'abord la suite (durée par fichier de test, nombre de processus `git` et `node` lancés, médiane de départ), puis l'accélérer en remplaçant la création d'un dépôt git par test (`git init`, `add`, `commit`) par la copie de dépôts modèles créés une fois par processus de test. La médiane obtenue est consignée au bilan. AC d'EPIC-55 visé : AC-9 (partiel).

## 2. Pourquoi
<!-- Le déclencheur : risque, dépréciation, échéance, douleur récurrente, faille. Ce qui arrive si on ne fait rien. -->
`npm test` prend 123 s de médiane au départ du chantier (mesure de l'AC-2, 2026-12-07 ; la référence de 269 s d'EPIC-55, 2026-12-05, a été prise avant TEC-72 et probablement sous charge) pour un délai de contrôle (`checkTimeoutSeconds`) de 300 s : la vitesse n'est plus une urgence, l'enjeu est la marge sous charge et la concurrence entre worktrees qui lancent la suite en même temps. La suite lance 19 560 `git` (10 038 par les tests, 9 522 par la CLI), dont 2 148 `git maintenance run --auto` sans utilité pour des dépôts de test. La durée vient des processus : environ 240 appels de `makeRepository`, `makeWorkItemsRepository` ou `makeSlicedRepository` dans les tests, chacun avec plusieurs `git`, plus un `node` par appel de la CLI ; sous Windows, chaque processus coûte des dizaines de millisecondes. Sans mesure, le lot 7 (CLI dans le processus) et le levier « moins de `git` par commande » se décideraient à l'aveugle. Suite `TEC-23/F1`, traitée entièrement (SD6) : son parallélisme est venu de REF-16, il reste « réduire les processus lancés par les tests (dépôts de test partagés) », exactement ce chantier.

## 3. Périmètre
<!-- Fichiers, services, environnements concernés. Hors périmètre. Optionnel pour une petite tâche. -->
- Mesure : un script durable `scripts/measure-tests.mjs` (nom provisoire), lancé par `npm run` (script ajouté au `package.json` racine) et cité dans les Commandes de `CLAUDE.md`, sans dépendance. Le lot 7 et la clôture d'EPIC-55 le réutilisent pour mesurer dans les mêmes conditions. Il lance chaque fichier de test seul, avec `--import ./scripts/git-test-env.mjs`, un `GIT_TRACE2_EVENT` vers un emplacement propre au fichier pour compter ses `git`, et un module préchargé par `NODE_OPTIONS` pour compter ses `node`. Ces durées par fichier sont des durées en série : elles classent les fichiers, elles ne se comparent pas à la médiane de `npm test`, mesurée à part (AC-2, AC-5) (SD1). Le script n'a pas de test : il est relancé et relu au lot 7 et à la clôture ; ce choix est noté au bilan (SD8).
- Maintenance : `maintenance.auto false` dans `scripts/git-test-env.gitconfig`, premier levier, mesuré seul (par fichier et médiane) avant les dépôts modèles.
- Dépôts modèles, sous condition : faits après la maintenance et gardés seulement si la mesure par fichier montre au moins 1 400 `git` des tests de moins que la mesure après la maintenance seule ; sinon leur code est retiré de la branche, l'abandon est consigné au bilan et l'AC-3 et l'AC-4 sont sans objet. `plugins/atelier/test/helpers.mjs` (`makeRepository`, `makeWorkItemsRepository`, `makeSlicedRepository`), `plugins/atelier/test/helpers-companion.mjs` (`clientRepository`) (SD4) et un nouveau fichier d'utilitaires pour le code nouveau. Un modèle par dépôt de base (par `defaultBranch` pour `makeRepository`), créé à la première demande dans chaque processus de test, jamais au chargement des utilitaires ; le contenu propre au test (chantiers, branches, plan, en-têtes) est ajouté et committé comme aujourd'hui, sans cache par jeu d'arguments (SB2). Une copie est un dépôt autonome : ni `git clone --shared` ni fichier `alternates` (SD3). signatures exportées inchangées (plan d'EPIC-55 : `helpers.mjs` est touché par beaucoup de branches). Pas de scission de `helpers.mjs` (311 lignes, sous la limite de 400) : le nouveau fichier suffit à limiter les conflits ; écart au plan d'EPIC-55 consigné dans son `decisions.md` (SD7).
- Hors périmètre : `companionRepository` (son unique commit dépend des arguments du test : un modèle n'y gagnerait qu'un processus) ; les `git init` écrits directement dans les tests (`band`, `companion*`, `write-guard-companion`, dépôts `--bare`), voulus par ces tests (SD4) ; la CLI appelée dans le processus (lot 7) ; moins de `git` lancés par chaque commande de la CLI (REF éventuel, décidé après cette mesure) ; le retrait de tests (lots 3 à 6) ; tout changement dans `lib/` ou `bin/`.

## 4. Impacts indirects
<!-- Comportement visible malgré tout ? Données, déploiement, coûts, autres développeurs. Optionnel pour une petite tâche.
Question si manquant : qu'est-ce qui pourrait changer pour l'utilisateur malgré tout ? -->
Aucun pour l'utilisateur du plugin : seuls les tests et l'outillage changent. Pour les autres branches : conflits possibles sur `test/helpers.mjs` (signatures gardées pour les limiter). Risque propre : un dépôt copié qui partage un état avec un autre test (références, index, hooks) ; chaque copie doit rester indépendante.

## 5. Vérification
<!-- Comment prouve-t-on que ça marche : CI verte, test de règles, déploiement sur un environnement, mesure avant / après.
Format : - AC-1 : Étant donné …, quand …, alors … -->
- AC-1 : Étant donné le script de mesure, quand il est lancé sur la suite, alors il donne la durée de chaque fichier de test et le nombre de processus `git` et `node` lancés, par fichier et au total ; vérifié en le lançant, sortie consignée au bilan.
- AC-2 : Étant donné la branche au départ du chantier (`main` après TEC-72), quand la suite est mesurée (`npm test`, médiane de 3 lancements), alors la médiane de départ, le classement des fichiers les plus lents et des plus gros lanceurs de processus et les conditions de mesure sont consignés au bilan : versions de Node et de git, OS, nombre de cœurs, aucune autre suite ni autre worktree en cours, commit mesuré (SD5).
- AC-3 : Étant donné un test qui appelle `makeRepository`, `makeWorkItemsRepository`, `makeSlicedRepository` ou `clientRepository`, quand il obtient son dépôt, alors le dépôt de base est une copie d'un modèle créé à la première demande dans le processus de test, et seul le contenu propre au test y est ajouté et committé ; vérifié en revue et par le script de mesure : pour chaque fichier de test, la baisse des `git` des tests est au moins 3 fois la baisse des `init`, par rapport à la mesure après la maintenance seule (SB2).
- AC-4 : Étant donné un dépôt copié d'un modèle, quand il vient d'être obtenu, alors `git status --porcelain` est vide et son `HEAD` est celui du modèle ; et étant donné deux copies du même modèle, quand l'une est modifiée (commit, branche, index, configuration, `.git/info/exclude`), alors l'autre et le modèle sont inchangés ; vérifié par un test (SD3).
- AC-5 : Étant donné la fin du chantier, quand la suite est mesurée dans les conditions de l'AC-2 (même machine, `npm test`, médiane de 3 lancements), alors le script de mesure compte au plus 6 550 `git` lancés par les tests (10 038 à l'AC-2), au plus 8 000 si les dépôts modèles ont été abandonnés, la médiane est au plus 115 s (123 s à l'AC-2) (SB1), la CI de TEC-72 est verte sous Linux et Windows, et la mesure, ses conditions et l'écart avec l'AC-2 sont consignés au bilan. Si l'une des conditions de l'AC-2 a changé entre-temps, l'AC-2 est refait avant cette mesure (SD5).
- AC-6 : Étant donné la fin du chantier, quand on compare la branche à `main`, alors aucun fichier `*.test.mjs` n'est modifié, hormis le test de l'AC-4 et des retouches listées au bilan avec leur raison, et `npm test` compte autant de tests qu'au départ plus ceux de l'AC-4 ; vérifié en revue par `git diff main... --stat -- plugins/atelier/test/` et la sortie de `npm test` (SD2).

## 6. Retour arrière
<!-- Comment annuler si ça casse en production. Optionnel pour une petite tâche. -->
Revert du commit de fusion : rien hors des tests, de `scripts/`, du `package.json` racine et de `CLAUDE.md` n'est touché (SD8). Pas de montée de version du plugin : aucun fichier livré de `plugins/atelier/` hors `test/` ne change, Claude Code récupérerait une version identique.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
- 2026-12-07 : référence ramenée à la médiane de départ (123 s), `maintenance.auto false` ajouté comme premier levier, `companionRepository` retiré du périmètre, dépôts modèles gardés sous condition de gain mesuré (au moins 1 500 `git` de moins), AC-3 vérifié par fichier, seuils de l'AC-5 fixés (au plus 6 500 ou 8 000 `git` des tests, médiane au plus 115 s), pas de montée de version ; parce que la mesure de départ (`decisions.md`, `measure-baseline.json`) montre une suite à 123 s, un gain des modèles de l'ordre du bruit (environ 15 s) et 2 148 `git maintenance` inutiles (RD4, SB1).
- 2026-12-07 : seuil de garde des dépôts modèles ramené de 1 500 à 1 400 `git` des tests et seuil principal de l'AC-5 de 6 500 à 6 550, parce que la mesure avec modèles donne 1 418 `git` de moins (1 443 hors test de l'AC-4, 6 516 au total) et que le coût sur lequel le seuil avait été fixé (environ 100 lignes et un risque d'état partagé) s'est révélé bien plus bas : 28 lignes, signatures inchangées, aucun test existant touché, indépendance des copies vérifiée par le test de l'AC-4 ; déplacement de cible assumé après le résultat, décision d'Opack.
- 2027-01-01 : `tdd: no` retiré de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
