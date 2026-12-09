# Décisions : {{ID}} {{TITLE}}

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par `atelier adr new <slug> '<titre>'` ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-09 : réponses au cadrage de la spec
- Contexte : trois questions ouvertes de la spec en brouillon, tranchées par Didier.
- `atelier list` sans option, quand des doublons existent : une ligne sur la sortie d'erreur renvoie à `atelier list --problems`. Écarté : le silence complet, parce qu'une collision d'identifiants passerait inaperçue ; l'avertissement détaillé actuel, parce que `--problems` le remplace.
- Un enfant qui déclare l'EPIC pour parent sans figurer au plan est une incohérence, pas une simple mention : FEAT-108 doit inscrire tout enfant qui se rattache à un EPIC dans la colonne « Chantier », en face de son lot. Écarté : une simple mention, parce que la colonne doit rendre le plan exhaustif.
- Un débrayage dont la branche n'est plus celle extraite dans son worktree est signalé comme les autres, avec la branche extraite en plus. Écarté : l'ignorer, parce qu'il redevient actif dès qu'on revient sur sa branche.
