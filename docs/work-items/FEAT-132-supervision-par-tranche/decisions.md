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

## 2026-12-24 (Claude) : reprise du chantier après la fusion de FEAT-82
- Contexte : la conception attend FEAT-82, dont la branche porte deux ADR acceptés depuis la signature de cette spec : 0063 (remplace 0006) et 0064 (remplace 0036).
- L'ADR 0063 parle du niveau `full`, `light` ou `minimal` sans dire « du chantier » : la première action de SD18 est réglée, sous réserve de sa version fusionnée.
- L'ADR à remplacer par ce chantier devient le 0064, plus le 0036 : spec à amender (§1, §2, §3, AC-16) avant `/atelier:plan`.
- Reste à faire : fusionner `main` dans la branche, confronter la spec à ce que FEAT-82 a livré (commande du dossier, skills, validation des revues), amender EPIC-68 §4 avant la clôture (SD18).

## 2026-12-27 : branche officielle de FEAT-132 : claude/stoic-wright-sk6pph → feat/FEAT-132-supervision-par-tranche
- Raison : branche nommée selon la convention d’atelier, à la demande de l’utilisateur
- Conséquence : claude/stoic-wright-sk6pph existe encore avec son en-tête périmé ; feat/FEAT-132-supervision-par-tranche fait foi.

## 2026-12-27 : chantier abandonné, remplacé par FEAT-147
- Contexte : ce chantier gardait un niveau de supervision du chantier dans la spec. FEAT-147 fait porter au plan toute la conduite : plan obligatoire, TDD et supervision déclarés par tranche.
- Écarté : amender cette spec, parce que le périmètre triple.
- Conséquence : aucun code n'est à reprendre ; FEAT-147 (`rel_replaces: FEAT-132`) reprend les décisions encore valables.
