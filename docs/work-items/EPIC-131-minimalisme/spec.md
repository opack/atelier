---
id: EPIC-131
type: EPIC
title: Minimalisme du code, des documents et des skills
status: draft
tdd: no              # un EPIC n'implémente rien : toujours no
branch: claude/gallant-archimedes-36lk47
integration_branch: no # yes | no (vide : no) : branche d'intégration ; les enfants partent de la branche de l'EPIC et y sont fusionnés par commit de fusion, revue d'ensemble avant une seule fusion dans la branche par défaut ; figée à la signature
created_at: 2026-12-23
signed_by:
signed_at:
spec_reviewed_at: 2026-12-23
---

# EPIC-131 Minimalisme du code, des documents et des skills

<!-- Chantier d'organisation : il n'implémente rien, il définit un chantier plus large que d'autres chantiers concrétisent
(rattachés par `rel_parent: EPIC-131` dans leur en-tête). Étapes : spec → signature → plan (découpage) → chantiers enfants → clôture.
Clôture possible quand tous les enfants sont clos et qu'au moins l'un d'eux est done ; sinon l'EPIC est abandonné. -->

## 1. Vision
<!-- Ce qui existera quand l'EPIC sera réalisé, du point de vue de l'utilisateur.
Questions si manquant : qui l'utilise, pour faire quoi ? À quoi reconnaît-on que c'est fini ? -->

« Le bon code est celui qu'on n'écrit pas » guide tout ce qu'atelier produit :

- **le code** : chaque sous-agent vise le moins de code possible pour son objectif, dans ce qu'il écrit comme dans ce qu'il recommande, et chaque tranche passe par une refactorisation qui réduit le code produit ;
- **les documents de chantier** : ils se lisent vite, sans perdre ce qui engage ;
- **les skills et les agents** : ils disent la même chose en moins de mots.

## 2. Pourquoi
<!-- Le problème, le besoin, l'enjeu. Ce qui arrive si on ne fait rien. Pourquoi un ensemble de chantiers plutôt qu'un seul. -->

- `/atelier:build` passe du vert au contrôle de surapprentissage : l'étape de refactorisation, essentielle au cycle TDD, n'existe pas. `implementer` a pour seule consigne d'écrire « le code le plus simple ».
- Les documents sont trop longs pour être vraiment relus. Mots par document, sur ce dépôt au 2026-12-23 :

| Document | Médiane | Maximum |
|---|---|---|
| `spec.md` | 2 121 | 6 531 |
| `review.md` | 1 327 | 6 005 |
| `decisions.md` | 1 315 | 8 479 |
| `report.md` | 1 081 | 4 264 |
| `plan.md` | 710 | 1 795 |

- Les skills (35 810 mots) et les agents (9 425) sont chargés à chaque étape. Des paragraphes entiers y sont recopiés, jusqu'à dix fois.

Trois livrables indépendants, donc trois chantiers.

## 3. Critères d'acceptation globaux
<!-- Ce que l'ensemble doit permettre, vérifiable une fois les chantiers enfants livrés.
Format : - AC-1 : Étant donné …, quand …, alors … -->

- AC-1 : Étant donné les huit sous-agents d'atelier, quand on lit leurs instructions, alors chacun porte la consigne de minimalisme, adaptée à son rôle (écrire, concevoir, relire, mener une étape) (vérifié par revue).
- AC-2 : Étant donné une tranche en TDD dont les tests passent, quand `/atelier:build` se poursuit, alors `implementer` refactorise le code de la tranche pour le réduire, les tests restent verts, son compte rendu donne les lignes de code avant et après, et `overfit-checker` signale ensuite le code encore supprimable (vérifié par revue, et par un essai consigné au bilan du chantier enfant).
- AC-3 : Étant donné une tranche sans TDD dont les contrôles passent, quand `/atelier:build` se poursuit, alors `implementer` fait la même passe, en laissant tel quel le code dont aucun test ni contrôle ne garantit le comportement et en le signalant (vérifié par revue).
- AC-4 : Étant donné un document de chantier (`spec.md`, `plan.md`, `decisions.md`, `review.md`, `report.md`) plus long que le seuil de mots de son type, quand la CLI le contrôle, alors elle avertit avec la longueur et le seuil, sans rien bloquer ; sous le seuil, elle ne dit rien (vérifié par test).
- AC-5 : Étant donné les skills et les agents, quand l'EPIC se clôt, alors leur total est d'au plus 31 600 mots (45 235 au départ, soit 30 % de moins, ajouts de l'EPIC compris) (vérifié par `wc -w`), et aucune règle n'a disparu sans être citée dans `decisions.md` (vérifié par revue).

## 4. Cadre
<!-- Le cadre commun aux chantiers enfants : choix fonctionnels (vocabulaire, parcours, règles métier) et techniques
(architecture, conventions, contraintes) qu'ils partagent. Ce qui n'est pas cadré ici se décide dans chaque enfant. -->

- **Ordre de préférence** : ne pas écrire, supprimer, réutiliser l'existant du projet, utiliser le langage, la plateforme ou une dépendance déjà présente, et seulement ensuite écrire le minimum.
- **Limite** : moins de code ne veut pas dire code condensé. On ne sacrifie jamais la lisibilité, la spec, la sécurité, l'accessibilité, le traitement des erreurs ni un test figé.
- **Refactorisation** : menée par `implementer`, sur le code de la tranche seulement, sans nouvel agent. Une tranche déjà minimale est un résultat valable, à dire tel quel.
- **Documents** : une information n'est écrite qu'à un endroit, les autres documents y renvoient. Les commentaires des templates ne comptent pas dans la longueur.
- **Skills** : une règle qui peut passer dans la CLI y passe plutôt que d'être mieux écrite (ADR 0026).
- **Lots** : code minimal, puis documents, puis skills et agents, pour que chacun profite du précédent. Chaque lot met à jour les pages du site qu'il rend fausses.

## 5. Hors périmètre
<!-- Ce que l'EPIC ne couvre pas, même si on pourrait l'y attendre. -->

- Réécrire les documents des chantiers existants, ou réduire le code existant d'atelier.
- Bloquer une signature ou une clôture à cause de la longueur d'un document.
- Alléger le texte du site, hors pages touchées par un lot.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
