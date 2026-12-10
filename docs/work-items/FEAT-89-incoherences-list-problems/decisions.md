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

## 2026-12-09 : plan en 8 tranches, la famille du plan d'EPIC en dernier, sans scinder le chantier
- Contexte : proposition du planner, validée par Didier ; 8 tranches et 23 AC, les tranches 6 et 7 attendent la fusion de FEAT-108.
- Écarté : sortir la famille du plan d'EPIC dans un chantier à part, parce que FEAT-108 avance en parallèle et que les tranches 1 à 5 ne l'attendent pas ; une CLI qui lit le fichier du script pour la page, parce que la page cesserait d'être une fonction pure du modèle.
- Conséquence : amendement de la spec (problèmes du plan en codes, AC-22 hors des appels admis par l'ADR 0025, chemin d'un worktree en compagnon, enfants par `parentsOf`).

## 2026-12-09 : le JavaScript de la page est un module de lib/ sans import, partagé avec la CLI
- Contexte : premier JavaScript de la page (âge et arrêt jugés à l'affichage) ; le lot 7 (recherche) en ajoutera.
- Écarté : un script de page écrit à part, parce que la règle d'âge existerait en deux copies.
- Portée : projet, ADR 0034

## 2026-12-10 : l'ADR proposé passe de 0032 à 0034
- Contexte : 0032 est pris par FEAT-107, 0033 par TEC-83 (ADR 0023 : plus grand numéro vu, plus un).
