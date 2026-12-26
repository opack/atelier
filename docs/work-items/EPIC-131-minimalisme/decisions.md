# Décisions : EPIC-131 Minimalisme du code, des documents et des skills

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par la recette de `/atelier:plan` §5 étape 4 (récupération du remote, `atelier adr new <slug> '<titre>'`, commit et push du seul ADR) ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.
Une entrée écrite par l'IA sans accord de l'utilisateur, à tout niveau de supervision, porte `(Claude)` après la date : `## AAAA-MM-JJ (Claude) : …` ; une entrée sans ce marqueur porte un accord humain.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-23 : trois lots, le dernier en REF
- Contexte : découpage de l'EPIC.
- Écarté : couper d'emblée le lot 3 en deux, parce que l'AC-6 et l'AC-7 se jugent sur l'ensemble.
- Conséquence : le lot 3 exige une preuve de non-régression ; un lot s'ajoute si son plan dépasse 6 ou 7 tranches.

## 2026-12-23 : « code supprimable » s'entend hors tests
- Contexte : le cadre fait d'une suppression sans changement de comportement une correction directe ; l'ADR 0036 réserve la correction directe de `test-reviewer` à l'ajout ou au renforcement d'un test.
- Écarté : étendre la règle aux tests, parce qu'il faudrait remplacer l'ADR 0036.
- Conséquence : un test redondant reste une information ou une décision.

## 2026-12-23 : le lot 3 passe avant la traduction des skills en anglais (EPIC-14, lot 6)
- Contexte : les deux réécrivent les mêmes textes.
- Écarté : traduire d'abord, parce que la mesure de l'AC-6 serait faussée et qu'il y aurait plus de texte à traduire.
- Conséquence : le plafond de mots sera à refixer après la traduction.

## 2026-12-25 : l'objectif de mots se mesure à l'ouverture du lot 3
- Contexte : les chantiers fusionnés depuis la signature ont périmé le chiffre de départ de l'AC-6.
- Écarté : garder 32 400 mots, parce que l'objectif est périmé ; fixer un nouveau chiffre maintenant, parce qu'il se périmerait avant le lot 3.
- Conséquence : la spec du lot 3 consigne la mesure de `main` prise à son ouverture ; le ratio de 30 % ne change pas.
