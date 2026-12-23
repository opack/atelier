# Décisions : FEAT-132 Supervision par tranche

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par la recette de `/atelier:plan` §5 étape 4 (récupération du remote, `atelier adr new <slug> '<titre>'`, commit et push du seul ADR) ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.
Une entrée écrite par l'IA sans accord de l'utilisateur, à tout niveau de supervision, porte `(Claude)` après la date : `## AAAA-MM-JJ (Claude) : …` ; une entrée sans ce marqueur porte un accord humain.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-23 : une tranche `minimal` est permise dans un chantier `full` ou `light`
- Contexte : question ouverte au cadrage.
- Écarté : la réserver aux chantiers `minimal`, parce qu'une tranche sans risque d'un chantier `full` ne pourrait pas être déléguée.
- Conséquence : le dossier de décisions est présenté à la revue du chantier dès qu'une tranche a été menée en `minimal`.

## 2026-12-23 : relecture de la spec, SB1 et SD10 à SD21 retenus
- Contexte : premier passage de `spec-critic` ; l'utilisateur a retenu les 13 points.
- Écarté : pour SD11, étiqueter chaque entrée du dossier avec le niveau de sa tranche, parce que la commande de FEAT-82 devrait changer ; la skill cite les tranches `minimal` à la place.
- Conséquence : chaque point est cité dans la spec là où il change quelque chose. SD18 laisse deux actions hors de ce dossier : la formulation de l'ADR de FEAT-82 et un amendement d'EPIC-68.
