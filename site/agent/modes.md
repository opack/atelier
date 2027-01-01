# Les sous-agents

Les étapes coûteuses et sans dialogue sont confiées à des sous-agents dont atelier règle le modèle et l’effort. `/atelier:plan` confie la conception au sous-agent `planner`, puis dialogue avec l’utilisateur sur la proposition du `planner` (en supervision `minimal`, l’IA la valide elle-même). Les autres étapes où l’utilisateur dialogue avec l’agent (`new`, `amend`, `write-tests`…) gardent le modèle de sa session.

Valeurs recommandées de la version installée :

| Sous-agent | Rôle | Lancé par | Modèle recommandé | Effort recommandé |
|---|---|---|---|---|
| `implementer` | écrit le code de la tranche | `/atelier:build` | `sonnet` | `medium` |
| `overfit-checker` | vérifie que le code ne surapprend pas les tests | `/atelier:build` | `opus` | `medium` |
| `planner` | conçoit l’approche et le découpage en tranches | `/atelier:plan` | `opus` | `high` |
| `reviewer` | relit le code | `/atelier:review` | `opus` | `high` |
| `spec-critic` | relit la spec avant signature, ou un ADR proposé avant son acceptation | `/atelier:sign`, `/atelier:adr` | `opus` | `high` |
| `step-runner` | mène une étape (`plan`, `write-tests`, `build` ou `review`) pour l’autopilot, et rend sa sollicitation ou son compte rendu | `/atelier:autopilot` | `opus` | `high` |
| `test-reviewer` | relit les tests avant leur gel, à tous les niveaux de supervision : à la place de l’utilisateur en `light` et `minimal`, avant lui en `full` ([La supervision](../fondations/supervision)) | `/atelier:write-tests` | `opus` | `high` |
| `test-writer` | écrit les tests d’une tranche, vérifie qu’ils échouent et applique les corrections après relecture | `/atelier:write-tests` | `opus` | `high` |

Pour chaque sous-agent, le modèle et l’effort se résolvent séparément, du plus fort au plus faible :

1. **l’argument de la commande**, pour cet appel : `/atelier:build opus`, `/atelier:review medium`, `/atelier:plan opus`, `/atelier:build opus high` ;
2. **le [plan](../cycle/conception#modele-et-effort-dans-le-plan)** du chantier actif : la ligne « Agent `<nom>` » de la tranche en cours, ou de « Revue du chantier » pendant cette revue ;
3. **l’option de l’utilisateur**, réglée une fois pour tous ses projets avec `/plugin configure atelier` (`implementer_model`, `reviewer_effort`…). Une option laissée sur `recommandé (…)` (ou vide) suit la valeur recommandée de la version installée ;
4. **la valeur recommandée** du tableau.

Quand le plan écarte une option réglée à une autre valeur, un avertissement nomme l’option et les deux valeurs.

Le plan ne règle rien pour `planner`, `spec-critic` et `step-runner`. Il n’intervient pas non plus sans chantier actif, sans plan, pour un EPIC ni pour une tranche absente du plan. Dans un chantier à tranche unique, les choix de la tranche 1 s’appliquent. L’autopilot en profite sans réglage : ses étapes lancent les mêmes commandes.

Pour un changement microscopique, `/atelier:plan` recommande au `planner` un effort faible, qui tient lieu de valeur recommandée : l’argument et l’option restent prioritaires ([Conception](../cycle/conception#niveau-souhaite)).

Dans `/atelier:build`, l’argument ne règle qu’`implementer` : `overfit-checker` suit le plan, l’option ou la valeur recommandée. De même `test-reviewer` et `test-writer` n’ont pas d’argument : celui de `/atelier:write-tests` est la raison d’une réouverture, pas un réglage. `step-runner` ne se règle que par ses options (`step_runner_model`, `step_runner_effort`) : `/atelier:autopilot` n’accepte que `stop`. Quand l’imbrication des sous-agents est coupée, l’autopilot n’utilise pas `step-runner` : voir [le mode direct](./autopilot#le-mode-direct).

Avant de lancer un sous-agent, la commande annonce ce qu’elle utilise et d’où vient chaque valeur, par exemple « implementer : sonnet / medium (recommandé) ».
