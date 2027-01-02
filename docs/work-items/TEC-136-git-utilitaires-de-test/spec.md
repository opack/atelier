---
id: TEC-136
type: TEC
title: Moins de git dans les utilitaires de test
status: done
branch: tec/TEC-136-git-utilitaires-de-test
created_at: 2026-12-23
rel_parent: EPIC-55
rel_origin: TEC-75/F1
rel_replaces: REF-120
signed_by: Opack
signed_at: 2026-12-23
spec_reviewed_at: 2026-12-23
reviewed_commit: a4c34368f48f3bf522752801448b23aa6a97f87c
slice: 1
done_at: 2026-12-23
---

# TEC-136 Moins de git dans les utilitaires de test

<!-- Chantier technique sans impact utilisateur direct : CI, outillage, dépendances, configuration, sécurité, infra, migration.
Petite tâche (règle ESLint, montée de version) : seules les sections 1, 2 et 5 sont obligatoires. -->

## 1. Quoi
<!-- Le changement technique, en une ou deux phrases. -->
`writeWorkItem` et `pointTo` (`plugins/atelier/test/helpers.mjs`) lisent la branche courante et le dossier git dans les fichiers de `.git`, au lieu de lancer `git rev-parse`.

## 2. Pourquoi
<!-- Le déclencheur : risque, dépréciation, échéance, douleur récurrente, faille. Ce qui arrive si on ne fait rien. -->
Ces deux fonctions lancent 5 006 `git` (3 146 pour `writeWorkItem`, 1 860 pour `pointTo`) sur les 52 879 que compte `npm run measure:tests`, soit 9 % (mesure du 2026-12-23 sur `c8c47bc`, Linux, 2 841 tests). 4 744 relèvent du cas courant du §3 et disparaissent ; les 262 autres restent. Chaque lancement prend environ 5 ms sous Linux, et des dizaines de millisecondes sous Windows. C'est la suite `TEC-75/F1`, la seule partie de REF-120, abandonné, qui rapporte plus qu'elle ne coûte, et le lot 8 d'EPIC-55. Gain de durée attendu sous Linux : quelques secondes au plus.

## 3. Périmètre
<!-- Fichiers, services, environnements concernés. Hors périmètre. Optionnel pour une petite tâche. -->
- `plugins/atelier/test/helpers.mjs` seulement ; signatures exportées inchangées.
- Lecture directe dans le seul cas courant : `.git` est un dossier, `HEAD` désigne une branche, et cette branche existe en fichier sous `.git/refs/heads/`. Dans tous les autres cas (worktree, HEAD détachée, branche sans commit, référence compactée, hors dépôt), l'appel à `git` d'aujourd'hui reste, avec le même résultat ou la même erreur.
- Hors périmètre : la CLI (`lib/`), les autres `git` des tests (`add`, `commit`, `switch`), la répartition de `npm run measure:tests` entre CLI et tests, et la médiane de `npm test` : elle se mesure à la clôture d'EPIC-55, sur la machine de référence (AC-9 de l'EPIC ; SD1).

## 4. Impacts indirects
<!-- Comportement visible malgré tout ? Données, déploiement, coûts, autres développeurs. Optionnel pour une petite tâche.
Question si manquant : qu'est-ce qui pourrait changer pour l'utilisateur malgré tout ? -->
Aucun pour l'utilisateur du plugin : rien ne change hors des tests. Plusieurs branches ouvertes touchent `test/helpers.mjs` : garder un diff court.

## 5. Vérification
<!-- Comment prouve-t-on que ça marche : CI verte, test de règles, déploiement sur un environnement, mesure avant / après.
Format : - AC-1 : Étant donné …, quand …, alors … -->
- AC-1 : Étant donné la suite, quand le chantier est livré, alors `npm test` passe sans qu'aucun fichier `*.test.mjs` existant ait été modifié ; vérifié en CI (Linux et Windows).
- AC-2 : Étant donné un worktree, une HEAD détachée, une branche sans commit, une référence compactée ou un dossier hors dépôt, quand `writeWorkItem` ou `pointTo` cherche la branche ou le dossier git, alors `git` est appelé comme aujourd'hui ; vérifié en revue.
- AC-3 : Étant donné les mêmes tests, mesurés par `npm run measure:tests` avant et après, quand le chantier est livré, alors le total des `git` (tests et CLI ; 52 879 sur `c8c47bc`) baisse d'au moins 4 000, et les chiffres sont consignés au bilan ; vérifié par la mesure.

## 6. Retour arrière
<!-- Comment annuler si ça casse en production. Optionnel pour une petite tâche. -->
Annuler le commit : aucun format ni aucune donnée ne change.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
- 2027-01-01 : `tdd: no` et `supervision: light` retirés de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
