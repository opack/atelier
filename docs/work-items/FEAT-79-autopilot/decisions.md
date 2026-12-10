# Décisions : FEAT-79 Autopilot

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par `atelier adr new <slug> '<titre>'` ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.
Une entrée écrite par l'IA sans accord de l'utilisateur, à tout niveau de supervision, porte `(Claude)` après la date : `## AAAA-MM-JJ (Claude) : …` ; une entrée sans ce marqueur porte un accord humain.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-10 : chaque étape dans un sous-agent neuf, et l'autopilot reprend seul après une réponse
- Contexte : l'agent ne peut pas lancer `/clear` ; l'utilisateur veut une sous-discussion par étape, qui garde l'historique au niveau principal. Un sous-agent ne peut pas interroger l'utilisateur.
- Écarté : skills d'étape exécutées dans la session principale avec `/clear` en parade, parce que seul l'utilisateur peut le lancer ; se débrayer à chaque question, parce que cela coûte une relance par décision sans rien protéger.
- Conséquence : sous-agent `step-runner` qui rend ses sollicitations ; EPIC-68 amendé le 2026-12-10 (b809085).

## 2026-12-10 : supervision et autopilot sont deux axes indépendants
- Contexte : la métaphore du product owner décrit `minimal`, pas l'autopilot.
- Écarté : réserver l'autopilot à un niveau de supervision.
- Conséquence : l'autopilot lance les commandes, jamais ne répond à la place de l'utilisateur ; il se cumule avec chaque niveau.
- Portée : projet, ADR 0043

## 2026-12-10 : « mettre en pause » l'autopilot, pas le « débrayer »
- Contexte : « débrayage » désigne déjà `/atelier:off` (contournement d'urgence de la garde) ; l'amendement d'EPIC-68 du 2026-12-10 emploie « débrayer » pour l'autopilot.
- Écarté : réamender l'EPIC pour un mot.
- Conséquence : la spec, la skill et le site disent « pause » (`/atelier:autopilot stop`) ; le « débraye » de l'EPIC se lit comme une pause.

## 2026-12-10 : rien pour une version de Claude Code trop ancienne
- Contexte : relecture de la spec, point sur un `step-runner` qui ne peut pas invoquer une skill ou un sous-agent.
- Écarté : une consigne d'arrêt pour ces versions, parce qu'atelier n'a pas d'autre utilisateur et que l'ADR 0011 exclut ce cas.
- Conséquence : seule la version minimale est documentée.

## 2026-12-10 : une commande `atelier autopilot` plutôt que la lecture directe de `nextCommand`
- Contexte : l'EPIC (§4) fait lire `nextCommand` par la skill ; les arrêts propres à l'autopilot (ADR proposé, revue du chantier, SPIKE sans TDD, étape sans effet) sont des règles.
- Écarté : les écrire dans la skill, contraire à l'ADR 0026.
- Conséquence : la CLI décide `run` ou `stop` et rend l'empreinte ; elle réutilise `nextAction`.
