# Décisions : FEAT-145 Documents de chantier courts

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par la recette de `/atelier:plan` §5 étape 4 (`atelier adr new <slug> '<titre>'`, qui réserve le numéro) ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.
Une entrée écrite par l'IA sans accord de l'utilisateur, à tout niveau de supervision, porte `(Claude)` après la date : `## AAAA-MM-JJ (Claude) : …` ; une entrée sans ce marqueur porte un accord humain.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-27 : quatre tranches, le bilan et la clôture à part
- Contexte : le planner proposait trois tranches, dont une de plus de 25 fichiers.
- Écarté : trois tranches, parce que `close` touche au verdict de l'utilisateur et mérite sa propre revue, surtout en `light`.
- Conséquence : seule la tranche 1 est en TDD ; les trois autres sont du texte, vérifié par revue.

## 2026-12-27 : à la relance d'une clôture, « Rien à commiter » n'arrête pas la skill
- Contexte : `commit-docs` sort en erreur sans rien mesurer quand aucun document nommé n'a changé.
- Écarté : faire mesurer la CLI aussi dans ce cas, parce que ce serait du code pour un cas rare (session coupée entre le commit et la lecture des avertissements).
- Conséquence : `close` poursuit ; les dépassements ont été traités au passage précédent.

## 2026-12-27 : une information n'est écrite qu'à un endroit, un renvoi se comprend seul
- Contexte : question ouverte de la spec (§4), posée par le cadre d'EPIC-131.
- Écarté : laisser la règle dans les seuls templates, parce qu'un chantier suivant pourrait la défaire sans en connaître la raison.
- Conséquence : les seuils restent hors de l'ADR, ce sont des choix d'implémentation. La relecture a précisé les formats imposés (AD1), l'endroit des écarts au plan, des amendements et des autres relectures (AD2), et la portée entre EPIC et enfants (AD3).
- Portée : projet, ADR 0070

## 2026-12-27 : la médiane d'un nombre pair de documents est la moyenne des deux valeurs centrales
- Contexte : la spec (§2) ne le précise pas, et l'arrondi à la cinquantaine peut en dépendre.
- Écarté : prendre l'une des deux valeurs, parce que le choix serait arbitraire.
- Conséquence : la commande de mesure, consignée en tranche 1, suit cette règle.

## 2026-12-27 : ADR 0070 acceptée par Opack
