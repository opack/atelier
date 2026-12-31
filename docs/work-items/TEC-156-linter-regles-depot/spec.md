---
id: TEC-156
type: TEC
title: Linter du dépôt et règles de contribution écrites
status: draft
tdd:                 # yes | no : décision humaine, obligatoire avant signature
supervision: full    # full | light | minimal : vide = défaut du projet (full), fixé à la signature
branch: tec/TEC-156-linter-regles-depot
created_at: 2026-12-30
signed_by:
signed_at:
rel_origin: FEAT-140/F1
---

# TEC-156 Linter du dépôt et règles de contribution écrites

<!-- Chantier technique sans impact utilisateur direct : CI, outillage, dépendances, configuration, sécurité, infra, migration.
Petite tâche (règle ESLint, montée de version) : seules les sections 1, 2 et 5 sont obligatoires. -->

## 1. Quoi
<!-- Le changement technique, en une ou deux phrases. -->
Le dépôt se dote d'un linter, ESLint, en dépendance de développement seulement. Il applique les règles recommandées pour JavaScript (`recommended`) et celles du dépôt : des accolades à tout bloc, et aucun échappement de regex perdu dans une chaîne ou un gabarit. Deux autres règles, qu'un linter ne sait pas vérifier, s'écrivent là où un contributeur les lit : le contenu du site dans `CLAUDE.md`, les conditions de mesure de la suite dans `scripts/measure-tests.mjs`.

## 2. Pourquoi
<!-- Le déclencheur : risque, dépréciation, échéance, douleur récurrente, faille. Ce qui arrive si on ne fait rien. -->
Le dépôt n'a aucun linter : les défauts mécaniques passent, et ses propres règles se rappellent à la main, sans qu'un autre contributeur puisse les connaître.

- **Règles recommandées** : un essai d'ESLint 10.17 sur le code du 2026-12-30 relève 56 signalements, dont 46 variables ou imports inutilisés, que ni les tests ni les revues n'avaient retirés.
- **Accolades** : FEAT-140 les a laissées au linter du projet, qui n'en a pas (suite FEAT-140/F1).
- **Échappements** : `'\d'` dans une chaîne vaut `d`, et `'\b'` un retour arrière. La regex construite est fausse sans erreur. Le défaut a rouvert deux fois des tests figés sur TEC-15, puis a atteint du code de production sur TEC-72, où seul `overfit-checker` l'a vu.
- **Site** : il présente la méthode, pas un état des lieux de ce qui a été essayé. L'ADR 0049 fixe le style, pas ce point.
- **Mesure** : une médiane prise pendant que d'autres sessions travaillent n'est pas comparable à la référence.

## 3. Périmètre
<!-- Services, environnements concernés ; fichiers seulement s'ils bornent le périmètre, leur liste va dans plan.md. Hors périmètre. Optionnel pour une petite tâche. -->
- Code contrôlé : `plugins/atelier/` et `scripts/`.
- Règles : la configuration `recommended` d'ESLint en entier, `no-useless-escape` comprise, plus les accolades (`curly` et `brace-style`) et le `\b` à un seul antislash, que `recommended` ne voit pas.
- Forme des blocs : le corps s'écrit sur ses propres lignes, jamais `if (x) {return y}`. `curly` seule accepte cette forme, `brace-style` la refuse. La règle vaut pour tout bloc non vide, corps de fonction, `try` et `catch` compris ; une fonction fléchée sans accolades (`(x) => x + 1`) reste permise.
- Aucun plugin ESLint : `curly` et `brace-style` sont intégrées. `brace-style` est dépréciée et garantie jusqu'à ESLint 11 ; son remplaçant, `@stylistic/eslint-plugin`, n'arrive qu'avec cette montée de version.
- Le code existant est mis en conformité dans ce chantier : 913 blocs sans accolades, 60 lignes portant un bloc sur une seule ligne et 56 signalements de `recommended` au 2026-12-30.
- Une règle recommandée ne se désactive que là où le code a raison contre elle, sur la ligne ou le fichier concerné, avec la raison en commentaire.
- Le linter tourne en CI et par une commande npm à la racine.

**Hors périmètre** :
- toute règle au-delà de `recommended` et de celles du dépôt ci-dessus, et tout formateur ;
- `docs/code-references/` (copies figées, ADR 0069) et les scripts des dossiers de chantier ;
- retirer du site les constats d'essai existants (suite FEAT-82/F2) ;
- proposer un linter aux projets qui utilisent atelier.

## 4. Impacts indirects
<!-- Comportement visible malgré tout ? Données, déploiement, coûts, autres développeurs. Optionnel pour une petite tâche.
Question si manquant : qu'est-ce qui pourrait changer pour l'utilisateur malgré tout ? -->
- Le plugin livré reste sans dépendance (ADR 0026) : ESLint ne sert qu'à qui modifie atelier. `npm test` continue de marcher sans `npm install`.
- Lancer le linter demande un `npm install` à la racine, y compris dans un nouveau worktree ou une session cloud.
- La mise en conformité touche beaucoup de fichiers : les branches ouvertes auront des conflits. La fusionner à un moment où peu de chantiers sont en cours.
- Quatre fichiers passent le seuil de 400 lignes avec les accolades et sont à scinder : `lib/pointer.mjs`, `lib/cli/next-step.mjs`, `test/commit-docs.test.mjs` et `test/helpers-overview-dom.mjs` (estimation du 2026-12-31).
- Une version majeure d'ESLint peut changer `recommended` ou retirer `brace-style` : la version est figée par le fichier de verrouillage, une montée est un choix.

## 5. Vérification
<!-- Comment prouve-t-on que ça marche : CI verte, test de règles, déploiement sur un environnement, mesure avant / après.
Un test d'un comportement gardé est durable et reste ; un test qui ne prouve que ce chantier (migration, forme retirée) et ne se réécrit pas en invariant est une preuve ponctuelle, retirée avant la revue de la dernière tranche qui livre du code : la nommer au plan, ou sans plan dans « Preuves ponctuelles ».
Format : - AC-1 : Étant donné …, quand …, alors … -->
- AC-1 : Étant donné un `if`, `else`, `for` ou `while` sans accolades, ou un bloc non vide (corps de fonction compris) qui tient sur une seule ligne, dans le code contrôlé, quand le linter est lancé, alors il échoue en nommant le fichier et la ligne (vérifié en revue, sur un exemple temporaire).
- AC-2 : Étant donné une chaîne ou un gabarit non étiqueté qui contient `\d`, `\s`, `\w`, `\|` ou `\b` avec un seul antislash, quand le linter est lancé, alors il échoue ; avec l'antislash doublé, dans un littéral `/…/` ou sous `String.raw`, il passe (vérifié en revue, sur des exemples temporaires).
- AC-3 : Étant donné le code du dépôt à la fin du chantier, quand le linter et `npm test` sont lancés, alors les deux passent ; aucune règle de `recommended` n'est désactivée pour tout le dépôt, chaque exception locale porte sa raison, et aucune ne vise les accolades (exceptions vérifiées en revue).
- AC-4 : Étant donné une PR qui enfreint une règle du linter, recommandée ou propre au dépôt, quand la CI tourne, alors le job `tests`, obligatoire pour fusionner, échoue (vérifié en revue, à la lecture du workflow).
- AC-5 : Étant donné un clone neuf sans `npm install`, quand `npm test` ou `bin/atelier` est lancé, alors il fonctionne ; aucun fichier de `plugins/atelier/` n'importe de paquet npm (vérifié en CI et en revue).
- AC-6 : Étant donné `CLAUDE.md`, quand on lit ses conventions, alors elles disent que le site ne raconte pas ce qui a été essayé, ni quand, ni comment, que ce constat va dans le bilan, et que « aucune dépendance » vaut pour le plugin livré, ESLint étant réservé au développement (vérifié en revue).
- AC-7 : Étant donné l'en-tête de `scripts/measure-tests.mjs`, quand on le lit, alors il dit de mesurer machine au repos, sans autre session ni commande en parallèle (vérifié en revue).

## 6. Retour arrière
<!-- Comment annuler si ça casse en production. Optionnel pour une petite tâche. -->
Retirer l'étape de la CI suffit à débloquer les fusions ; le code mis en conformité peut rester.

## Preuves ponctuelles
<!-- Lue seulement sans plan (un plan à section « Tranches » la remplace). Même format qu'au plan, sans les tranches ; « Aucune. » s'il n'y en a pas. Une preuve nomme un test, jamais un groupe (describe).
- <ce qu'elle prouve> : `fichier › nom` -->
Aucune.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. Un point de relecture s'y cite en une ligne qui se comprend seule : « SDn accepté : le seuil avertit sans bloquer ». -->
