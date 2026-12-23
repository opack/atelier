---
id: TEC-139
type: TEC
title: Retirer les tests de chantier ajoutés après TEC-80
status: draft
tdd: no
supervision: light    # full | light | minimal : vide = défaut du projet (full), fixé à la signature
branch: claude/clever-hawking-ovs3cl
created_at: 2026-12-23
signed_by:
signed_at:
rel_parent: EPIC-55
spec_reviewed_at: 2026-12-23
---

# TEC-139 Retirer les tests de chantier ajoutés après TEC-80

<!-- Chantier technique sans impact utilisateur direct : CI, outillage, dépendances, configuration, sécurité, infra, migration.
Petite tâche (règle ESLint, montée de version) : seules les sections 1, 2 et 5 sont obligatoires. -->

## 1. Quoi
<!-- Le changement technique, en une ou deux phrases. -->
Retirer, réduire ou renommer les tests de `plugins/atelier/test/` ajoutés après le recensement de TEC-80 qui cherchent une formulation, vérifient l'absence d'une forme retirée ou portent un nom historique, en gardant ce qui protège un comportement ou un contrat avec le code.

## 2. Pourquoi
<!-- Le déclencheur : risque, dépréciation, échéance, douleur récurrente, faille. Ce qui arrive si on ne fait rien. -->
TEC-80 a soldé le nettoyage le 2026-12-09, mais la règle qui empêche de remettre des tests de chantier dans la suite (FEAT-81, ADR 0058) n'est arrivée que le 2026-12-23. Entre les deux, TEC-64, TEC-96, FEAT-89, FEAT-111, FIX-118 et FIX-123 en ont ajouté : les AC-1 et AC-3 d'EPIC-55 ne tiennent plus, et l'EPIC ne peut pas se clore. Sans ce chantier, ces tests casseront aussi à chaque reformulation des skills et des agents, qu'EPIC-131 prévoit.

## 3. Périmètre
<!-- Fichiers, services, environnements concernés. Hors périmètre. Optionnel pour une petite tâche. -->
Recensement sur `main` 8644590, à refaire au début du chantier. Catégories de la spec d'EPIC-55 : A (forme retirée), C (formulation).

| Fichier | Sort proposé |
|---|---|
| `docs-test-labels.test.mjs` (TEC-64) | supprimé, C : aucun de ses tests ne lit une valeur du code |
| `docs-slices-no-code.test.mjs` (TEC-64) | C, sauf l'exemple du template du plan : gardé comme contrat, la déclaration étant lue dans `VOCABULARY` (terme `noCode`) et l'entrée par le code qui lit les tranches |
| `docs-adr.test.mjs` (FIX-118) | test de la recette réduit à son contrat : l'étape 4 du §5 de `/atelier:plan`, que citent les messages de la CLI (`ADR_CREATION_RECIPE`), existe et appelle `atelier adr new` ; phrases (C) et formes retirées (A) enlevées ; import inutilisé `assertAdrRecipe` enlevé |
| `docs.test.mjs` (FEAT-111) | assertion sur `git init` enlevée (A) ; les deux tests « signale les contrôles qui parcourent tout le dossier… » retirés (C) ; les tests qui vérifient un appel d'`atelier companion …` restent |
| `companion-tree-places.test.mjs` (FEAT-111) | « … un message qui ne dit plus que… » : assertion `/arbre/` enlevée (A), test renommé par ce que dit le message |
| `problems-command.test.mjs`, `ready-git.test.mjs` (FEAT-89) | assertions sur l'ancien avertissement enlevées (A), tests renommés ; l'absence de la ligne de renvoi reste vérifiée |
| `integration-base-options.test.mjs` (TEC-96) | renommé, sans « la forme … n'existe plus » |
| `pointer-companion-fetch.test.mjs`, `pointer-move-fetch.test.mjs` (FIX-123) | trois tests renommés, sans « d'aujourd'hui » ni « comme aujourd'hui » |

- Un cas douteux reste dans la suite, avec sa raison au bilan (garde-fou d'EPIC-55) : par exemple, dans `docs.test.mjs`, le rappel du remote et l'indexation de chemins nommés.
- `docs.test.mjs` est aussi modifié par `feat/FEAT-62-langue-du-projet`, chantier ouvert, mais dans un autre bloc (`templates on the site`). Le garde-fou d'EPIC-55 demanderait d'attendre sa fusion : exception décidée par l'utilisateur le 2026-12-23, parce que les blocs modifiés sont distincts et que FEAT-62 ne touche aucun des tests visés.
- `CLAUDE.md` : la ligne « Mesure » perd la mention « utilisé par EPIC-55 : lots 2 et 7, clôture », qui sera périmée à la clôture de l'EPIC (dette notée au bilan de TEC-75).
- Hors périmètre : `lib/`, `bin/`, les skills, les agents et le site ; la mesure de la médiane (AC-9 d'EPIC-55), faite à la clôture de l'EPIC.

## 4. Impacts indirects
<!-- Comportement visible malgré tout ? Données, déploiement, coûts, autres développeurs. Optionnel pour une petite tâche.
Question si manquant : qu'est-ce qui pourrait changer pour l'utilisateur malgré tout ? -->
Aucun pour l'utilisateur du plugin : seuls des fichiers de test et une ligne de `CLAUDE.md` changent, donc pas de montée de version (même choix que TEC-80). Les consignes de TEC-64 et FEAT-111 dans les skills et les agents ne sont plus gardées par un test : la revue en répond, comme pour toute formulation (ADR 0058).

## 5. Vérification
<!-- Comment prouve-t-on que ça marche : CI verte, test de règles, déploiement sur un environnement, mesure avant / après.
Un test d'un comportement gardé est durable et reste ; un test qui ne prouve que ce chantier (migration, forme retirée) et ne se réécrit pas en invariant est une preuve ponctuelle, retirée avant la revue de la dernière tranche qui livre du code : la nommer au plan, ou ici sans plan.
Format : - AC-1 : Étant donné …, quand …, alors … -->
- AC-1 : Étant donné les fichiers du tableau du §3, quand on lit le diff, alors chaque test a le sort prévu et le bilan liste chaque test retiré, réduit ou renommé avec sa catégorie ; vérifié en revue.
- AC-2 : Étant donné un test réduit ou retiré, quand on le compare à la suite qui reste, alors aucun comportement du plugin ni contrat avec le code n'a perdu sa vérification, et le bilan cite le test qui garde chaque moitié positive ; vérifié en revue.
- AC-3 : Étant donné tous les tests ajoutés ou modifiés depuis le commit de TEC-80 sur `main` (9dbc62c), quand on refait le recensement, alors aucun ne relève encore des catégories A, C ou D ni ne porte un nom historique, hors cas douteux listés au bilan avec leur raison ; aucun test d'absence n'est ajouté pour le prouver ; vérifié en revue.
- AC-4 : Étant donné la branche, quand la CI lance `npm test` sous Linux et Windows, Node 22 et 24, alors elle est verte, et le diff ne touche ni `lib/`, ni `bin/`, ni `skills/`, ni `agents/`, ni `site/`.

## 6. Retour arrière
<!-- Comment annuler si ça casse en production. Optionnel pour une petite tâche. -->
`git revert` du commit de fusion.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
