---
id: TEC-106
type: TEC
title: Découper la CI Windows en quatre
status: done
branch: tec/TEC-106-ci-windows-en-trois
created_at: 2026-12-09
signed_by: Opack
signed_at: 2026-12-09
reviewed_commit: d22593c13b8a96704dfb7bf30780060607228790
slice: 1
done_at: 2026-12-09
---

# TEC-106 Découper la CI Windows en quatre

<!-- Chantier technique sans impact utilisateur direct : CI, outillage, dépendances, configuration, sécurité, infra, migration.
Petite tâche (règle ESLint, montée de version) : seules les sections 1, 2 et 5 sont obligatoires. -->

## 1. Quoi
<!-- Le changement technique, en une ou deux phrases. -->
Sous Windows, la CI répartit les fichiers de test en quatre jobs parallèles par Node (`--test-shard=<n>/4` passé à `npm test` par `NODE_OPTIONS`) ; Linux garde un job par Node. La suite reste lancée entière sur chacune des quatre combinaisons OS × Node.

## 2. Pourquoi
<!-- Le déclencheur : risque, dépréciation, échéance, douleur récurrente, faille. Ce qui arrive si on ne fait rien. -->
Les quatre jobs tournent déjà en parallèle, donc la durée des contrôles d'une PR est celle du job Windows : 619 s contre 92 s sous Linux sur la PR #76 (run 48362892358), pour 1 336 tests. La suite lance environ 22 000 `git` et 1 480 `node`, et un processus coûte bien plus cher sur un runner Windows à 4 vCPU (trois fichiers de test à la fois). Chaque PR attend donc plus de 10 min, et la durée croît avec la suite (6 à 9 min au bilan de TEC-75, le 2026-12-07). Les chantiers qui réduisent les processus (TEC-83, lot 7 d'EPIC-55 ; un REF « moins de `git` par commande de la CLI » à cadrer) prendront des jours ; celui-ci se livre tout de suite et profite à toutes les PR suivantes.

## 3. Périmètre
<!-- Fichiers, services, environnements concernés. Hors périmètre. Optionnel pour une petite tâche. -->
- `.github/workflows/tests.yml` : matrice du job `suite` (morceau 1 à 4 sous Windows, morceau unique sous Linux), `NODE_OPTIONS` du pas `npm test`. Le job `tests`, seul contrôle obligatoire sur `main`, reste inchangé : il attend toujours tous les jobs `suite`.
- `CLAUDE.md` (section Commandes, ligne CI). Le site ne décrit pas la CI de ce dépôt : rien à y changer.
- Hors périmètre : réduire le nombre de processus lancés par la suite (TEC-83, REF à cadrer) ; dossier temporaire sur `D:` et concurrence de `node --test` sous Windows (essais à mesurer à part) ; la matrice Node 22 et 24 (AC-8 d'EPIC-55, inchangé).

## 4. Impacts indirects
<!-- Comportement visible malgré tout ? Données, déploiement, coûts, autres développeurs. Optionnel pour une petite tâche.
Question si manquant : qu'est-ce qui pourrait changer pour l'utilisateur malgré tout ? -->
- Aucun effet sur le plugin. Dix jobs `suite` au lieu de quatre (le plafond de 20 jobs simultanés du compte laisse passer deux PR de front) dans l'onglet des contrôles ; minutes de runner à peu près inchangées (dépôt public, gratuites).
- `NODE_OPTIONS` est hérité par les `node` que lancent les tests (CLI) : `--test-shard` y est sans effet hors `--test`, et aucun test ne lance `node --test` (vérifié : les trois morceaux du premier essai passent en local, 435 + 420 + 481 = 1 336 tests).

## 5. Vérification
<!-- Comment prouve-t-on que ça marche : CI verte, test de règles, déploiement sur un environnement, mesure avant / après.
Format : - AC-1 : Étant donné …, quand …, alors … -->
Vérifiés hors test, par la CI de la PR du chantier (relevé consigné dans le bilan) :
- AC-1 : Étant donné la PR du chantier, quand la CI s'exécute, alors il y a quatre jobs `suite` par version de Node sous Windows et un par version sous Linux, et, pour chaque version de Node, la somme des tests des morceaux Windows est égale au nombre de tests de la suite Windows entière de cette version (1 332 sur la PR #76, contre 1 336 sous Linux : deux `describe` de `list-open*.test.mjs` ne tournent que sous Linux).
- AC-2 : Étant donné la PR du chantier, quand la CI s'exécute, alors le plus long des jobs `suite` dure au plus 5 min (référence : 10 min 41 s pour le job Windows le plus lent de la PR #76).
- AC-3 : Étant donné un morceau Windows en échec, quand la CI se termine, alors le job `tests` échoue (vérifié en lisant la condition du job `tests`, qui porte sur le résultat de toute la matrice `suite`).

## 6. Retour arrière
<!-- Comment annuler si ça casse en production. Optionnel pour une petite tâche. -->
Revenir le commit du workflow : la CI repart à quatre jobs.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
- 2026-12-09 : quatre morceaux Windows au lieu de trois (titre, Quoi, Périmètre, Impacts, AC-1) et AC-1 comparé à la suite Windows entière au lieu de la suite Linux, parce que la CI de la PR #77 à trois morceaux a donné 5 min 35 pour le job le plus lent (AC-2 manqué, morceaux de 2 min 30 à 5 min 15) et que la suite Windows compte toujours 4 tests de moins que la suite Linux, sans lien avec le découpage.
- 2027-01-01 : `tdd: no` et `supervision: full` retirés de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
