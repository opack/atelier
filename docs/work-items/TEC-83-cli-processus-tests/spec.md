---
id: TEC-83
type: TEC
title: CLI dans le processus des tests
status: done
branch: tec/TEC-83-cli-processus-tests
created_at: 2026-12-06
signed_by: Opack
signed_at: 2026-12-09
rel_parent: EPIC-55
rel_depends_on: TEC-75, TEC-76, TEC-80
slice_tdd: 
tests_commit: 56f346a
slice: work-item
slice_base: 0d5f0df290162817e06e59aa77b6249841326f80
last_slice: 3
reviewed_commit: d87d106615afcb9f2c75a8c12803f59073c996a2
done_at: 2026-12-10
---

# TEC-83 CLI dans le processus des tests

<!-- Chantier technique sans impact utilisateur direct : CI, outillage, dépendances, configuration, sécurité, infra, migration.
Petite tâche (règle ESLint, montée de version) : seules les sections 1, 2 et 5 sont obligatoires. -->

## 1. Quoi
<!-- Le changement technique, en une ou deux phrases. -->
Les utilitaires de test appellent la CLI dans le processus du test (`main` de `lib/cli.mjs`, sortie et code de sortie capturés) au lieu de lancer un `node bin/atelier` à chaque appel. Quelques tests de bout en bout gardent le binaire réel. Aucun changement dans `lib/`. Lot 7 d'EPIC-55, AC visé : AC-9 (le compte de `node`).

## 2. Pourquoi
<!-- Le déclencheur : risque, dépréciation, échéance, douleur récurrente, faille. Ce qui arrive si on ne fait rien. -->
- Référence d'EPIC-55 (§2, `802bfb0`) : la suite lance 1 521 processus `node`, dont 1 385 `bin/atelier` ; un lancement coûte de 55 à 70 ms de plus qu'un appel de `main` dans le processus sous Linux (journal d'EPIC-55, 2026-12-08), davantage sous Windows. Médiane de `npm test` : 236 s sur le poste de référence, 3 min 27 pour les contrôles d'une PR malgré quatre jobs Windows.
- Chaque test ajouté qui appelle la CLI alourdit la suite : sans rien faire, la durée continue de croître avec elle.

## 3. Périmètre
<!-- Fichiers, services, environnements concernés. Hors périmètre. Optionnel pour une petite tâche. -->
- Dans le périmètre : `plugins/atelier/test/helpers*.mjs` (le harnais : `atelierRun` et les appels directs du binaire), les fichiers de test qui lancent `bin/atelier` eux-mêmes, et les tests de bout en bout gardés sur le binaire.
- Le harnais rend le même `{ status, output }` en processus que par le binaire, et aussi `stdout` et `stderr` séparés (`output` vaut `stdout` puis `stderr`, comme par le binaire) : il intercepte `process.exit` (44 appels dans `lib/`) en retenant le premier code de sortie, rend une exception comme `bin/atelier` (son message, code 1), remet `process.exitCode` à zéro après chaque appel, et pose le temps de l'appel le dossier courant, `CLAUDE_PROJECT_DIR` et les variables d'environnement données (ajoutées ou retirées), toutes restaurées ensuite ; les aides qui lèvent une erreur sur un code non nul (`atelier()` d'`identifiers.test.mjs`) gardent ce comportement.
- `CLAUDE.md` : la règle « les tests appellent la CLI dans le processus, le binaire est réservé au bout en bout » y est citée avec l'ADR qui la porte.
- Le harnais refuse par une erreur explicite, sans rien lancer : une commande qui lit l'entrée standard (`hook-guard`, `hook-gate`, `close-follow-up`), parce que dans le processus elle lirait l'entrée du test ; une commande dont `main` rend une promesse (`open`, `overview`), parce que sa sortie arriverait après la capture. Ces commandes restent sur le binaire.
- Hors périmètre : tout changement de `lib/` (si une commande ne peut pas tourner dans le processus sans y toucher, elle reste sur le binaire et le bilan le dit) ; le cache des `git` par commande (lot 8 d'EPIC-55) ; `scripts/measure-tests.mjs` : la colonne des `git` de la CLI tombera vers 0, ses `git` comptant désormais avec ceux des tests (journal d'EPIC-55, 2026-12-08) ; le total reste comparable et la répartition revient au lot 8, qui mesure son levier sur le total.

## 4. Impacts indirects
<!-- Comportement visible malgré tout ? Données, déploiement, coûts, autres développeurs. Optionnel pour une petite tâche.
Question si manquant : qu'est-ce qui pourrait changer pour l'utilisateur malgré tout ? -->
- Aucun pour l'utilisateur du plugin : seul le code de test change.
- Pour les chantiers en cours qui touchent `test/helpers*.mjs` (FEAT-100, FEAT-77, TEC-96…) : conflits possibles ; les signatures exportées restent les mêmes.
- Un défaut du harnais (sortie avalée par un `catch` de `lib/cli`, `exitCode` qui fuit d'un test à l'autre) ferait passer un test qui échouerait par le binaire : d'où l'AC-1 et l'AC-2.

## 5. Vérification
<!-- Comment prouve-t-on que ça marche : CI verte, test de règles, déploiement sur un environnement, mesure avant / après.
Format : - AC-1 : Étant donné …, quand …, alors … -->
- AC-1 : Étant donné une commande de la CLI qui réussit, une qui échoue par `process.exit`, une qui échoue par `process.exitCode`, une qui lève une exception et une qui écrit sur la sortie d'erreur avant la sortie standard, quand le harnais l'appelle dans le processus puis par le binaire, alors il rend le même `{ status, output, stdout, stderr }` dans les deux cas.
- AC-2 : Étant donné un appel dans le processus qui fixe `process.exitCode`, qui sort par `process.exit` depuis un `catch`, ou qui rend la main après une sortie simulée, quand l'appel suivant a lieu, alors aucun état ne fuit (code de sortie, dossier courant, `CLAUDE_PROJECT_DIR`, variables d'environnement ajoutées ou retirées), et le harnais échoue si `main` rend la main après une sortie simulée ; étant donné une commande qui lit l'entrée standard ou dont `main` rend une promesse, quand on l'appelle dans le processus, alors le harnais la refuse par une erreur qui la nomme.
- AC-3 : Étant donné la suite après la bascule, quand on lance `npm run measure:tests`, alors les fichiers de test présents au commit de base du chantier comptent au plus 400 processus `node` (1 521 à la référence), ceux ajoutés depuis étant comptés à part au bilan, et la suite compte au moins autant de tests réussis qu'au commit de base du chantier, aucun test retiré ; la médiane de 3 `npm test` sur le poste de référence est consignée au bilan avec ses conditions.
- AC-4 : Étant donné les commandes qui lisent l'entrée standard et le lanceur `bin/atelier`, quand la suite tourne, alors des tests de bout en bout les lancent par le binaire réel (entrée, sortie et code de sortie) ; vérifié en revue.
- AC-5 : Étant donné la CI, quand la PR est ouverte, alors `npm test` est vert sous Node 22 et 24, Linux et Windows.

## 6. Retour arrière
<!-- Comment annuler si ça casse en production. Optionnel pour une petite tâche. -->
- Revenir au lancement par le binaire dans le harnais : la suite redevient lente mais juste ; d'autant plus simple que les aides locales des fichiers de test passent toutes par lui.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
- 2026-12-09 : `CLAUDE.md` entre dans le périmètre (§3), pour citer l'ADR qui porte la règle des appels de la CLI dans les tests. Pourquoi : manque relevé par le planner, les prochains tests doivent connaître la règle ; accord de l'utilisateur à la validation du plan.
- 2026-12-10 : tests rouverts (gel quitté : eab5e84) : le harnais test/helpers-cli.mjs tombe sous testPaths (plugins/atelier/test/**) : il rejoint les tests figés (choix de Didier) ; OD1, OD2 corrigés et tests ajoutés pour OD4
- 2026-12-10 : tests regelés : caedd04
- 2026-12-10 : tests rouverts (gel quitté : caedd04) : revue 1 de la tranche 1 : RD2 (exception après une sortie simulée), RD3 (message de refus), RD4 (message d’une valeur non Error), RD6 (scission et import)
- 2026-12-10 : tests regelés : 4a906f1
- 2026-12-10 : tests rouverts (gel quitté : 4a906f1) : revue 2 de la tranche 1 : RD7 (le refus de close-follow-up renvoie vers hookIn, qui ne peut pas la lancer)
- 2026-12-10 : tests regelés : 919971e
- 2026-12-10 : AC-3 : le plafond de 400 `node` vaut pour les fichiers de test présents au commit de base (`fa25470`), les fichiers ajoutés depuis sont comptés à part au bilan. Pourquoi : à la tranche 3, la suite compte 421 `node`, dont 328 pour les fichiers de la base ; les 80 de plus viennent de tests fusionnés dans `main` après la référence (67 pour les sondes de bout en bout de `checks-reduced`, FEAT-98), les 12 autres des tests du harnais ; choix de Didier.
- 2026-12-10 : tests rouverts (gel quitté : 0d5f0df290162817e06e59aa77b6249841326f80) : revue 1 du chantier : RB1 (commit racine de la branche orpheline de new-tests-command identique à celui du dépôt modèle, CI instable) et RD16 (en-tête de checks-reduced.test.mjs), accord Didier
- 2026-12-10 : tests regelés : 56f346a
- 2027-01-01 : `tdd: yes` et `supervision: full` retirés de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
