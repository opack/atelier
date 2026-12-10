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
- Portée : projet, ADR 0046

## 2026-12-10 : une commande d'étape n'enchaîne jamais la suivante
- Contexte : avec l'autopilot, chaque skill d'étape pourrait lancer la suivante elle-même.
- Écarté : l'enchaînement par chaque skill, parce que l'utilisateur ne pourrait plus mener une étape seule et que la règle d'arrêt se disperserait.
- Conséquence : contrat de fin d'étape commun ; relecture de la spec : l'ADR d'origine mêlait deux décisions, scindé en 0043 et 0046.
- Portée : projet, ADR 0043

## 2026-12-10 : l'autopilot garde un peu d'état en mémoire, contrairement au cadre d'EPIC-68
- Contexte : EPIC-68 (§4) dit que l'autopilot « ne garde aucun état en mémoire » ; repérer une étape sans effet exige l'état d'avant, et reprendre un sous-agent exige son identifiant.
- Écarté : aucun état, parce qu'une étape sans effet relancerait la même étape sans fin.
- Conséquence : l'autopilot garde l'empreinte, l'identifiant du sous-agent en attente et les comptes rendus, jamais sur le disque ; une compaction qui les perd coûte au pire une étape relancée.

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

## 2026-12-10 : ADR 0043 précisé à la relecture
- Contexte : relecture de l'ADR avant son acceptation : AD1 (règle limitée à la commande lancée à la main), AD2 (« continue » de l'utilisateur), AD3 (enchaîneur lancé par un agent), AD4 (commande nommée au lieu de la propriété), AD5 (commande d'étape non définie).
- Écarté : garder la règle limitée à `/atelier:autopilot` lancé à la main, parce qu'un sous-agent d'étape ou un « continue » la contournerait en sautant les arrêts de la CLI.
- Conséquence : la skill `autopilot` porte `disable-model-invocation: true` ; les skills d'étape traitent un « continue » en proposant l'autopilot quand il vise plusieurs étapes.

## 2026-12-10 : ADR 0043 acceptée par Claude
