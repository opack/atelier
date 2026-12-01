# Modes, modèles et effort

Tous les moments d’un chantier ne demandent pas le même agent.

## Le tableau de choix

| Situation | Mode | Modèle | Effort |
|---|---|---|---|
| Conception, architecture, bug obscur | Plan (lecture seule) | Opus | Élevé |
| Implémentation d’une tranche conçue | Édition avec validation | Sonnet | Moyen |
| Tâche mécanique (renommage, traductions, formatage) | Auto-accept des éditions | Haiku ou Sonnet | Bas |
| Relecture critique, revue, audit de sécurité | Lecture seule (sous-agent) | Opus | Élevé |
| Zone critique (paiement, règles de sécurité) | Plan, puis édition pas à pas, jamais en auto | Opus | Élevé |

## La règle

**Plus une erreur coûte cher, plus on monte en modèle et en effort, et plus on valide à la main.**

## Les sous-agents d’atelier

Les étapes coûteuses et sans dialogue sont confiées à des sous-agents dont atelier règle le modèle et l’effort. `/atelier:plan` confie la conception au sous-agent `planner`, puis dialogue avec vous sur sa proposition. Les autres étapes où vous dialoguez avec l’agent (`new`, `amend`, `write-tests`…) gardent le modèle de votre session.

Valeurs recommandées de la version installée :

| Sous-agent | Lancé par | Modèle recommandé | Effort recommandé |
|---|---|---|---|
| `implementer` | `/atelier:build` | `sonnet` | `medium` |
| `overfit-checker` | `/atelier:build` | `opus` | `medium` |
| `reviewer` | `/atelier:review` | `opus` | `high` |
| `spec-critic` | `/atelier:sign` | `opus` | `high` |
| `planner` | `/atelier:plan` | `opus` | `high` |

Pour chaque sous-agent, le modèle et l’effort se résolvent séparément, du plus fort au plus faible :

1. **l’argument de la commande**, pour cet appel : `/atelier:build opus`, `/atelier:review medium`, `/atelier:plan opus`, `/atelier:build opus high` ;
2. **votre option**, réglée une fois pour tous vos projets avec `/plugin configure atelier` (`implementer_model`, `reviewer_effort`…). Une option laissée sur `recommandé (…)` (ou vide) suit la valeur recommandée de la version installée.
3. **la valeur recommandée** du tableau.

Dans `/atelier:build`, l’argument ne règle qu’`implementer` : `overfit-checker` suit votre option ou la valeur recommandée.

Avant de lancer un sous-agent, la commande annonce ce qu’elle utilise et d’où vient chaque valeur, par exemple « implementer : sonnet / medium (recommandé) ».

## Le mode « tout automatique »

Réservé à un environnement **jetable** : conteneur ou branche isolée, sans secret de production, sans accès qui permettrait de casser quelque chose d’important. Jamais sur votre machine avec des accès à la production.

Même en mode automatique, les hooks d’atelier continuent de s’appliquer : pas de code sans spec signée, tests figés en TDD, contrôles avant de terminer. Ce sont des garde-fous, pas une barrière : en mode automatique, l’agent peut aussi agir par le shell, ce qui n’est détecté qu’en fin de tour ([Garanties et limites](../reference/limites)).
