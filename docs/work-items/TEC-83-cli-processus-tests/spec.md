---
id: TEC-83
type: TEC
title: CLI dans le processus des tests
status: draft
tdd: yes                # yes | no : décision humaine, obligatoire avant signature
branch: tec/TEC-83-cli-processus-tests
created_at: 2026-12-06
signed_by:
signed_at:
rel_parent: EPIC-55
rel_depends_on: TEC-75, TEC-76, TEC-80
---

# TEC-83 CLI dans le processus des tests

<!-- Chantier technique sans impact utilisateur direct : CI, outillage, dépendances, configuration, sécurité, infra, migration.
Petite tâche (règle ESLint, montée de version) : seules les sections 1, 2 et 5 sont obligatoires. -->

## 1. Quoi
<!-- Le changement technique, en une ou deux phrases. -->
Les utilitaires de test appellent la CLI dans le processus du test (`main` de `lib/cli.mjs`, sortie et code de sortie capturés) au lieu de lancer un `node bin/atelier` à chaque appel. Quelques tests de bout en bout gardent le binaire réel. Aucun changement dans `lib/`. Lot 7 d'EPIC-55, AC visé : AC-9 (le compte de `node`).

## 2. Pourquoi
<!-- Le déclencheur : risque, dépréciation, échéance, douleur récurrente, faille. Ce qui arrive si on ne fait rien. -->
- Référence d'EPIC-55 (§2, `802bfb0`) : la suite lance 1 521 processus `node`, dont environ 1 200 `bin/atelier` ; un lancement coûte de 55 à 70 ms de plus qu'un appel de `main` dans le processus sous Linux (journal d'EPIC-55, 2026-12-08), davantage sous Windows. Médiane de `npm test` : 236 s sur le poste de référence, 3 min 27 pour les contrôles d'une PR malgré quatre jobs Windows.
- Chaque test ajouté qui appelle la CLI alourdit la suite : sans rien faire, la durée continue de croître avec elle.

## 3. Périmètre
<!-- Fichiers, services, environnements concernés. Hors périmètre. Optionnel pour une petite tâche. -->
- Dans le périmètre : `plugins/atelier/test/helpers*.mjs` (le harnais : `atelierRun` et les appels directs du binaire), les fichiers de test qui lancent `bin/atelier` eux-mêmes, et les tests de bout en bout gardés sur le binaire.
- Le harnais rend le même `{ status, output }` en processus que par le binaire : il intercepte `process.exit` (44 appels dans `lib/`), remet `process.exitCode` à zéro après chaque appel, capture la sortie standard et d'erreur, fixe le dossier courant et `CLAUDE_PROJECT_DIR` le temps de l'appel ; une commande qui lit l'entrée standard (`hook-guard`, `hook-gate`, `close-follow-up` avec texte) reste sur le binaire.
- Hors périmètre : tout changement de `lib/` (si une commande ne peut pas tourner dans le processus sans y toucher, elle reste sur le binaire et le bilan le dit) ; le cache des `git` par commande (lot 8 d'EPIC-55) ; `scripts/measure-tests.mjs`, sauf la répartition de ses colonnes si le compte des `git` de la CLI devient trompeur (journal d'EPIC-55, 2026-12-08).

## 4. Impacts indirects
<!-- Comportement visible malgré tout ? Données, déploiement, coûts, autres développeurs. Optionnel pour une petite tâche.
Question si manquant : qu'est-ce qui pourrait changer pour l'utilisateur malgré tout ? -->
- Aucun pour l'utilisateur du plugin : seul le code de test change.
- Pour les chantiers en cours qui touchent `test/helpers*.mjs` (FEAT-100, FEAT-77, TEC-96…) : conflits possibles ; les signatures exportées restent les mêmes.
- Un défaut du harnais (sortie avalée par un `catch` de `lib/cli`, `exitCode` qui fuit d'un test à l'autre) ferait passer un test qui échouerait par le binaire : d'où l'AC-1 et l'AC-2.

## 5. Vérification
<!-- Comment prouve-t-on que ça marche : CI verte, test de règles, déploiement sur un environnement, mesure avant / après.
Format : - AC-1 : Étant donné …, quand …, alors … -->
- AC-1 : Étant donné une commande de la CLI qui réussit, une qui échoue par `process.exit` et une qui échoue par `process.exitCode`, quand le harnais l'appelle dans le processus puis par le binaire, alors il rend le même `{ status, output }` dans les deux cas.
- AC-2 : Étant donné un appel dans le processus qui fixe `process.exitCode`, qui sort par `process.exit` depuis un `catch`, ou qui rend la main après une sortie simulée, quand l'appel suivant a lieu, alors aucun état ne fuit (code de sortie, dossier courant, `CLAUDE_PROJECT_DIR`), et le harnais échoue si `main` rend la main après une sortie simulée.
- AC-3 : Étant donné la suite après la bascule, quand on lance `npm run measure:tests`, alors elle compte au plus 400 processus `node` (1 521 à la référence) et autant de tests réussis qu'avant la bascule ; la médiane de 3 `npm test` sur le poste de référence est consignée au bilan avec ses conditions.
- AC-4 : Étant donné les commandes qui lisent l'entrée standard et le lanceur `bin/atelier`, quand la suite tourne, alors des tests de bout en bout les lancent par le binaire réel (entrée, sortie et code de sortie) ; vérifié en revue.
- AC-5 : Étant donné la CI, quand la PR est ouverte, alors `npm test` est vert sous Node 22 et 24, Linux et Windows.

## 6. Retour arrière
<!-- Comment annuler si ça casse en production. Optionnel pour une petite tâche. -->
- Revenir au lancement par le binaire dans `atelierRun` (une ligne) : la suite redevient lente mais juste.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
