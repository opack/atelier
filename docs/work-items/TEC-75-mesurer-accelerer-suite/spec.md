---
id: TEC-75
type: TEC
title: Mesurer et accélérer la suite de tests
status: draft
tdd: no
branch: tec/TEC-75-mesurer-accelerer-suite
created_at: 2026-12-06
signed_by:
signed_at:
rel_parent: EPIC-55
rel_depends_on: TEC-72
rel_origin: TEC-23/F1
---

# TEC-75 Mesurer et accélérer la suite de tests

<!-- Chantier technique sans impact utilisateur direct : CI, outillage, dépendances, configuration, sécurité, infra, migration.
Petite tâche (règle ESLint, montée de version) : seules les sections 1, 2 et 5 sont obligatoires. -->

## 1. Quoi
<!-- Le changement technique, en une ou deux phrases. -->
Lot 2 d'EPIC-55. Mesurer d'abord la suite (durée par fichier de test, nombre de processus `git` et `node` lancés, médiane de départ), puis l'accélérer en remplaçant la création d'un dépôt git par test (`git init`, `add`, `commit`) par la copie de dépôts modèles créés une fois par processus de test. La médiane obtenue est consignée au bilan. AC d'EPIC-55 visé : AC-9 (partiel).

## 2. Pourquoi
<!-- Le déclencheur : risque, dépréciation, échéance, douleur récurrente, faille. Ce qui arrive si on ne fait rien. -->
`npm test` prend 269 s de médiane (référence d'EPIC-55, 2026-12-05) pour un délai de contrôle (`checkTimeoutSeconds`) de 300 s : un lancement sous charge (300 s mesurés) le dépasse déjà, et deux worktrees qui lancent la suite en même temps se gênent. La durée vient des processus : environ 240 appels de `makeRepository`, `makeWorkItemsRepository` ou `makeSlicedRepository` dans les tests, chacun avec plusieurs `git`, plus un `node` par appel de la CLI ; sous Windows, chaque processus coûte des dizaines de millisecondes. Sans mesure, le lot 7 (CLI dans le processus) et le levier « moins de `git` par commande » se décideraient à l'aveugle. Suite `TEC-23/F1`.

## 3. Périmètre
<!-- Fichiers, services, environnements concernés. Hors périmètre. Optionnel pour une petite tâche. -->
- Mesure : un script durable `scripts/measure-tests.mjs` (nom provisoire), lancé par `npm run`, sans dépendance : durée par fichier de test, processus `git` comptés par `GIT_TRACE2_EVENT`, processus `node`. Le lot 7 et la clôture d'EPIC-55 le réutilisent pour mesurer dans les mêmes conditions.
- Dépôts modèles : `plugins/atelier/test/helpers.mjs` (`makeRepository`, `makeWorkItemsRepository`, `makeSlicedRepository`) et un nouveau fichier d'utilitaires pour le code nouveau ; signatures exportées inchangées (plan d'EPIC-55 : `helpers.mjs` est touché par beaucoup de branches). Pas de scission de `helpers.mjs` (311 lignes, sous la limite de 400) : le nouveau fichier suffit à limiter les conflits.
- Hors périmètre : la CLI appelée dans le processus (lot 7) ; moins de `git` lancés par chaque commande de la CLI (REF éventuel, décidé après cette mesure) ; le retrait de tests (lots 3 à 6) ; tout changement dans `lib/` ou `bin/`.

## 4. Impacts indirects
<!-- Comportement visible malgré tout ? Données, déploiement, coûts, autres développeurs. Optionnel pour une petite tâche.
Question si manquant : qu'est-ce qui pourrait changer pour l'utilisateur malgré tout ? -->
Aucun pour l'utilisateur du plugin : seuls les tests et l'outillage changent. Pour les autres branches : conflits possibles sur `test/helpers.mjs` (signatures gardées pour les limiter). Risque propre : un dépôt copié qui partage un état avec un autre test (références, index, hooks) ; chaque copie doit rester indépendante.

## 5. Vérification
<!-- Comment prouve-t-on que ça marche : CI verte, test de règles, déploiement sur un environnement, mesure avant / après.
Format : - AC-1 : Étant donné …, quand …, alors … -->
- AC-1 : Étant donné le script de mesure, quand il est lancé sur la suite, alors il donne la durée de chaque fichier de test et le nombre de processus `git` et `node` lancés, par fichier et au total ; vérifié en le lançant, sortie consignée au bilan.
- AC-2 : Étant donné la branche au départ du chantier (`main` après TEC-72), quand la suite est mesurée (`npm test`, médiane de 3 lancements), alors la médiane de départ, le classement des fichiers les plus lents et des plus gros lanceurs de processus et l'état de la machine sont consignés au bilan.
- AC-3 : Étant donné un test qui appelle `makeRepository`, `makeWorkItemsRepository` ou `makeSlicedRepository`, quand il obtient son dépôt, alors ce dépôt est une copie d'un dépôt modèle créé une fois par processus de test, et non un `git init` suivi de `add` et `commit` ; vérifié en revue et par le compte de processus `git` du script de mesure, en baisse par rapport à l'AC-2.
- AC-4 : Étant donné deux dépôts copiés du même modèle, quand l'un est modifié (commit, branche, index, configuration), alors l'autre et le modèle sont inchangés ; vérifié par un test.
- AC-5 : Étant donné la fin du chantier, quand la suite est mesurée dans les conditions de l'AC-2 (même machine, `npm test`, médiane de 3 lancements), alors la médiane est au plus de 200 s, la CI de TEC-72 est verte sous Linux et Windows, et la mesure, ses conditions et l'écart avec l'AC-2 sont consignés au bilan.

## 6. Retour arrière
<!-- Comment annuler si ça casse en production. Optionnel pour une petite tâche. -->
Revert du commit de fusion : rien hors des tests et de `scripts/` n'est touché.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
