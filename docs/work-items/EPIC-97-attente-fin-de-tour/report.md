# Bilan : EPIC-97 Réduire l'attente du contrôle de fin de tour

## 1. Résumé
La fin de tour ne lance plus que les tests des fichiers changés, et ne relance pas un contrôle que l'agent vient de voir passer. La suite complète reste exigée à la revue et à la clôture.
Dans ce dépôt, un tour qui touche un seul domaine rend la main en 2 à 13 s, au lieu de 90 s pour la suite complète.
Les deux lots prévus sont livrés : FEAT-98 (version 0.27.0) et FEAT-99 (version 0.41.0).

## 2. Livré vs spécifié
Prévu (`plan.md`) confronté au réalisé :

| Lot prévu | Réalisé | Statut |
|---|---|---|
| 1. Contrôles réduits en fin de tour (FEAT) | FEAT-98, PR 79 | done (2026-12-10) |
| 2. Réutiliser le passage vert d'un contrôle lancé par l'agent (FEAT) | FEAT-99, PR 106 | done (2026-12-23) |

| Critère | Statut | Vérification |
|---|---|---|
| AC-1 : tests du seul domaine, fin de tour en 15 s au plus | atteint | mesure ci-dessous : 13,4 s de médiane au pire domaine |
| AC-2 : contrôles déjà lancés par l'agent, aucun relancé | atteint | FEAT-99 AC-1 et AC-2 ; essai réel de FEAT-99 : `npm test` 71 s, puis fin de tour 1 s |
| AC-3 : un vert réduit ne vaut ni pour `checks`, ni pour la clôture | atteint | FEAT-98 AC-6 ; constaté à la clôture : après un vert réduit, `atelier checks` relance toute la suite (91 s) |
| AC-4 : sans contrôle réduit, comportement d'avant | atteint | FEAT-98 AC-2 |

Mesure de l'AC-1, le 2026-12-23, sur `main` (commit fb59c89) :
- Machine : cloud, Linux, 4 cœurs, Node 22.24.0, git 2.43.0. Ce n'est pas celle du §2 de la spec ; la suite complète y dure 90 s puis 91 s (deux `atelier checks`).
- Méthode : worktree temporaire, débrayage `mesure`, état vert complet remis avant chaque passage, une ligne de commentaire ajoutée au module et à un test de son domaine, puis durée de `hook-gate`.
- `pointer`, le pire domaine : 13,8 ; 13,4 ; 13,2 s, médiane 13,4 s.
- `review` : 9,5 ; 9,9 ; 9,8 s, médiane 9,8 s.
- Les 33 autres domaines, un seul passage chacun : de 1,6 à 12,5 s (`title`).

Écarts au plan :
- La liste des fichiers part du dernier vert de n'importe quel niveau, et non du dernier vert complet (amendement du 2026-12-09).
- La commande réduite de ce dépôt a été déclarée à la revue de FEAT-98, et non après sa fusion.
- FEAT-99 a été construit treize jours après FEAT-98, sur un `main` qui avait beaucoup changé ; aucun critère n'en a été modifié.

## 3. Choix techniques
- ADR 0027 : un vert réduit ne vaut que pour la fin de tour ; un vert complet ne vient que d'un passage complet, lancé par atelier ou par l'agent à l'identique.
- Atelier donne la liste des fichiers changés, le projet choisit ses tests : aucun lanceur n'est connu d'atelier.
- Dans le doute, le contrôle est relancé.

## 4. Éléments de code principaux
- `plugins/atelier/lib/checks.mjs` et `lib/stop-hook.mjs` : les niveaux de vert et la décision de fin de tour.
- `plugins/atelier/lib/cli/checks-hook.mjs` : la reconnaissance d'un contrôle lancé par l'agent.
- `scripts/affected-tests.mjs` : la commande réduite de ce dépôt.
- `site/guide/commande-reduite.md` : le guide de réglage.
- Le détail est dans les bilans de FEAT-98 et FEAT-99.

## 5. Pistes écartées
- Deux ADR, un par lot : c'est une seule règle sur ce que vaut un vert.
- Un chantier TEC à part pour le script et la mesure : le lot 1 en avait besoin pour son critère de durée.
- Partir du dernier vert complet : un fichier partagé touché aurait relancé toute la suite à chaque tour jusqu'à la revue.

## 6. Dette assumée
- Un fichier partagé (`common.mjs`, `vocabulary.mjs`, `cli.mjs`, utilitaires de test), un module sans test à son nom (`work-item-facts.mjs`) ou un fichier hors `lib/` et `test/` (skill, template) relance toute la suite. L'AC-1 ne porte que sur les modules de domaine.
- Les suites ouvertes des enfants restent dans leurs bilans : `FEAT-98/F1` à `FEAT-98/F3`, `FEAT-99/F1` et `FEAT-99/F2`.
- Le domaine `pointer` n'a que 1,6 s de marge sous les 15 s, sur la machine de mesure ; ses tests grossissent avec le reste.

## 7. Suites
Aucune.

## 8. Verdict de revue
EPIC sans branche d'intégration : pas de revue propre, chaque enfant a eu la sienne.

- Verdict : accepté
- Validé par : Opack
- Date : 2026-12-23
