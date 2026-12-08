# Décisions : EPIC-61 Conformité aux ADR

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par `atelier adr new <slug> '<titre>'` ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-08 : TEC-95 et TEC-96 ouverts avant la signature de l'EPIC, gardés tels quels
- Contexte : TEC-95 (né des RD18 et RD25 de FEAT-74) a été signé et engagé le 2026-12-07 sous `rel_parent: EPIC-61` alors que l'EPIC n'avait qu'un brouillon de spec ; `check-spec` ne vérifie que l'existence du parent, son type et qu'il n'est pas clos.
- Écarté : suspendre TEC-95 jusqu'à la signature de l'EPIC, parce qu'il est en tranche 2 et que la spec de l'EPIC reprend ses choix (pas de branche d'intégration, définition de « déduire une valeur de git », ADR de référence).
- Conséquence : la spec de l'EPIC s'aligne sur TEC-95 ; le contrôle d'un parent non signé est hors périmètre (chantier à part).

## 2026-12-08 : TEC-51/F8 retirée des origines
- Contexte : suite TEC-78/F2 ; TEC-78 (EPIC-55) a soldé TEC-51/F8.
- Conséquence : `rel_origin` de l'EPIC limité à TEC-51/F2 à F7 ; TEC-78/F2 fermée comme faite.

## 2026-12-08 : enfants réservés en brouillon
- Contexte : demande de l'utilisateur, pour lancer les chantiers facilement.
- Conséquence : TEC-101 (F4), TEC-102 (F3 et refus d'une branche d'intégration divergée), FEAT-103 (F5), FIX-104 (F6), TEC-105 (F7), en plus de TEC-95 et TEC-96 ; TEC-96 devra retirer TEC-51/F2 et F4 de son `rel_origin` (§4 de la spec).
