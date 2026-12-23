# Décisions : FEAT-126 L'autopilot ne réclame un ADR proposé qu'avant la clôture

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par la recette de `/atelier:plan` §5 étape 4 (récupération du remote, `atelier adr new <slug> '<titre>'`, commit et push du seul ADR) ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.
Une entrée écrite par l'IA sans accord de l'utilisateur, à tout niveau de supervision, porte `(Claude)` après la date : `## AAAA-MM-JJ (Claude) : …` ; une entrée sans ce marqueur porte un accord humain.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-22 : l'autopilot demande quoi faire d'un ADR proposé, une fois par lancement, sans enregistrer la réponse
- Contexte : un ADR se tranche de préférence avant le code qui s'appuie dessus, mais un chantier peut vouloir le garder ajustable jusqu'à la fin (TEC-71).
- Écarté : enregistrer le report (commande et champ d'en-tête) et étendre la question aux commandes d'étape et à `atelier status`, parce que c'est trop gros pour le problème de départ.
- Écarté : une simple ligne d'information pendant l'enchaînement, parce que l'utilisateur ne la verrait pas à temps.
- Écarté : retirer tout contrôle de l'autopilot, parce que l'ADR ne serait découvert qu'au cours de `/atelier:close`, une fois le bilan rédigé.
- Conséquence : la question revient à chaque lancement de `/atelier:autopilot` tant que l'ADR reste proposé ; à réexaminer si cela gêne à l'usage.

## 2026-12-22 : points SD1 à SD7 de la relecture de la spec, tous retenus
- Contexte : relecture par `spec-critic` avant la signature, aucun point bloquant.
- Écarté (SD1) : exiger l'ADR avant la revue du chantier, parce que cela ajoute une distinction à maintenir pour un cas rare ; l'utilisateur est averti du risque au moment de choisir.
- Conséquence : arrêt `no-progress` qui cite l'ADR (SD2), une réponse pour tous les ADR cités (SD3), arrêt sur toute réponse qui n'est pas un choix clair de continuer (SD4), question à tous les niveaux de supervision (SD5), listes de tests et de textes complétées (SD6, SD7).

## 2026-12-22 : deux tranches, la seconde sans TDD
- Contexte : conception ; la CLI se teste, la skill, le site et la version se vérifient par revue.
- Écarté : une seule tranche, parce que le code testé et la prose ne se relisent pas de la même façon.
- Écarté : convertir les noms de fichiers en numéros dans `lib/cli/autopilot.mjs`, parce que le tri et le dédoublonnage sortiraient de la fonction pure.
- Conséquence : `site/fondations/supervision.md` est retouchée en tranche 2 bien qu'absente de la spec, sans amendement ; version mineure ; aucun ADR, la règle étant propre à l'autopilot.
