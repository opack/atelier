---
id: EPIC-131
type: EPIC
title: Minimalisme du code, des documents et des skills
status: signed
branch: claude/gallant-archimedes-36lk47
integration_branch: no # yes | no (vide : no) : branche d'intégration ; les enfants partent de la branche de l'EPIC et y sont fusionnés par commit de fusion, revue d'ensemble avant une seule fusion dans la branche par défaut ; figée à la signature
created_at: 2026-12-23
signed_by: Opack
signed_at: 2026-12-23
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
- Les documents sont trop longs pour être vraiment relus. Mots par document, hors en-tête et commentaires, sur ce dépôt au 2026-12-23 :

| Document | Médiane | Maximum |
|---|---|---|
| `spec.md` | 1 948 | 6 297 |
| `decisions.md` | 1 265 | 8 581 |
| `review.md` | 1 113 | 5 941 |
| `report.md` | 1 073 | 4 327 |
| `plan.md` | 704 | 1 729 |

- Chaque étape charge sa skill et ses agents. Les plus longues (`review`, `write-tests`, `new`, `close`, `build`) dépassent 3 400 mots chacune, et des paragraphes entiers sont recopiés d'une skill à l'autre, jusqu'à dix fois.

Trois lots livrables séparément, dans l'ordre du cadre, donc trois chantiers.

## 3. Critères d'acceptation globaux
<!-- Ce que l'ensemble doit permettre, vérifiable une fois les chantiers enfants livrés.
Format : - AC-1 : Étant donné …, quand …, alors … -->

- AC-1 : Étant donné les huit sous-agents d'atelier, quand on lit leurs instructions, alors chacun porte la consigne de minimalisme, adaptée à son rôle (écrire, concevoir, relire, mener une étape) (vérifié par revue).
- AC-2 : Étant donné une tranche en TDD dont les tests passent, quand `/atelier:build` se poursuit, alors `implementer` refactorise le code de la tranche pour le réduire, les tests restent verts, son compte rendu donne les lignes de code avant et après, et `overfit-checker` signale ensuite le code encore supprimable (vérifié par revue, et par un essai mené avec `claude --plugin-dir ./plugins/atelier`, consigné au bilan du chantier enfant).
- AC-3 : Étant donné une tranche sans TDD dont les contrôles passent, quand `/atelier:build` se poursuit, alors `implementer` fait la même passe, en ne supprimant, condensant ni fusionnant pas le code dont aucun test ni contrôle ne garantit le comportement et en le signalant ; clarifier le code de la tranche, sans changer son comportement, reste permis et se cite (vérifié par revue).
- AC-4 : Étant donné un document de chantier (`spec.md`, `plan.md`, `decisions.md`, `review.md`, `report.md`) plus long que le seuil de mots de ce document, quand `atelier commit-docs` le commite, alors la commande avertit avec la longueur et le seuil, sans rien bloquer ; jusqu'au seuil, elle ne dit rien (vérifié par test).
- AC-5 : Étant donné un chantier réel mené de bout en bout après la fusion du lot documents, quand il se clôt, alors chacun de ses documents est sous son seuil ou justifie son dépassement, et aucune information n'y est recopiée d'un document à l'autre (vérifié sur ce chantier, cité au bilan de l'EPIC).
- AC-6 : Étant donné les skills et les agents, quand l'EPIC se clôt, alors leur total baisse d'au moins 30 % par rapport à la mesure prise sur `main` à l'ouverture du lot 3 et consignée dans la spec de ce lot ; un écart se justifie au bilan (vérifié par `LC_ALL=C.UTF-8 wc -w plugins/atelier/skills/*/SKILL.md plugins/atelier/agents/*.md`, lancé de la même façon aux deux mesures, ajouts des chantiers hors EPIC fusionnés pendant le lot 3 décomptés à part, prose déplacée vers un autre fichier que les skills font lire comprise).
- AC-7 : Étant donné la réduction des skills et des agents, quand elle est revue, alors une comparaison règle par règle, fichier par fichier, montre que chaque règle est conservée ou que l'utilisateur a accepté son retrait, noté dans `decisions.md` ; et un chantier réel est mené de bout en bout avec les textes réduits avant la clôture de l'EPIC (vérifié par revue, et sur ce chantier, cité au bilan de l'EPIC).
- AC-8 : Étant donné le plafond de mots des skills et des agents fixé à la fin du lot 3, quand un changement le dépasse, alors la suite de tests échoue en donnant le total et le plafond (vérifié par test).

## 4. Cadre
<!-- Le cadre commun aux chantiers enfants : choix fonctionnels (vocabulaire, parcours, règles métier) et techniques
(architecture, conventions, contraintes) qu'ils partagent. Ce qui n'est pas cadré ici se décide dans chaque enfant. -->

- **Ordre de préférence** : ne pas écrire, supprimer, réutiliser l'existant du projet, utiliser le langage, la plateforme ou une dépendance déjà présente, et seulement ensuite écrire le minimum.
- **Limite** : moins de mots ou de code ne veut pas dire condensé ; le contenu prime sur le chiffre. On ne sacrifie jamais la lisibilité, la spec, la sécurité, l'accessibilité, le traitement des erreurs, un test figé, la couverture des critères et de leurs cas limites, ni les points signalés par un relecteur.
- **Refactorisation** : une passe par tranche, menée par `implementer` au premier vert, avant `overfit-checker`, sur le code de la tranche seulement. Elle a deux buts, réduire et clarifier ; en cas de conflit, la clarté l'emporte. Ni pour un SPIKE, ni après la correction d'un point. Si un contrôle échoue ensuite, `implementer` rétablit la version verte et le dit. Le nombre de lignes, hors tests, est indicatif. Une tranche déjà minimale et claire est un résultat valable, à dire tel quel.
- **Code supprimable** signalé par un relecteur : une suppression sans changement de comportement est une correction directe ; toute autre remarque de ce genre est une information.
- **Documents** : une information n'est écrite qu'à un endroit, les autres documents y renvoient. Un seuil par document, sans réglage, hors en-tête et commentaires, fixé au lot 2 avec l'accord de l'utilisateur. Les éléments lus par la CLI ne changent pas ; sinon, c'est une rupture (ADR 0037).
- **Skills** : une règle qui peut passer dans la CLI y passe plutôt que d'être mieux écrite (ADR 0026).
- **Règle durable** : le lot 1 propose un ADR sur le minimalisme (ordre de préférence et limite) ; le lot 2 juge si la règle des documents en mérite un.
- **Lots** : code minimal, puis documents, puis skills et agents, pour que chacun profite du précédent. Chaque lot met à jour les pages du site qu'il rend fausses.

## 5. Hors périmètre
<!-- Ce que l'EPIC ne couvre pas, même si on pourrait l'y attendre. -->

- Réécrire les documents des chantiers existants, ou réduire le code existant d'atelier.
- Bloquer une signature ou une clôture à cause de la longueur d'un document.
- Alléger le texte du site, hors pages touchées par un lot.
- Alléger les ADR, `CLAUDE.md` ou les messages de la CLI.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
- 2026-12-23 : la passe de refactorisation a deux buts, réduire et clarifier, et la clarté l'emporte sur le nombre de lignes ; sans TDD, clarifier le code de la tranche sans changer son comportement ne demande pas de test (AC-3, §4). Pourquoi : aligner l'EPIC sur l'amendement de FEAT-133 du même jour ; « laisser tel quel » le code non testé empêchait de clarifier presque tout code écrit sans TDD.
- 2026-12-25 : l'objectif de mots se compte par rapport à la mesure prise à l'ouverture du lot 3, et non plus au commit `a421f42` ; le ratio de 30 % ne change pas (AC-6). Pourquoi : les chantiers fusionnés depuis la signature ont périmé le chiffre de départ, et un nouveau chiffre fixe se périmerait aussi.
- 2026-12-31 : clé `tdd` retirée de l'en-tête, parce que la spec ne porte plus aucun réglage de conduite (FEAT-147, ADR 0071).
