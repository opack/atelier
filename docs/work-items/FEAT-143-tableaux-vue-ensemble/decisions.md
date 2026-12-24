# Décisions : FEAT-143 Tableaux exploitables dans la vue d'ensemble

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par la recette de `/atelier:plan` §5 étape 4 (`atelier adr new <slug> '<titre>'`, qui réserve le numéro) ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.
Une entrée écrite par l'IA sans accord de l'utilisateur, à tout niveau de supervision, porte `(Claude)` après la date : `## AAAA-MM-JJ (Claude) : …` ; une entrée sans ce marqueur porte un accord humain.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-24 : branche officielle de FEAT-143 : claude/brave-cerf-jmgboo → feat/FEAT-143-tableaux-vue-ensemble
- Raison : La branche imposée par la session cloud ne suit pas la convention de nommage du projet ; bascule demandée par l'utilisateur
- Conséquence : claude/brave-cerf-jmgboo existe encore avec son en-tête périmé ; feat/FEAT-143-tableaux-vue-ensemble fait foi.
