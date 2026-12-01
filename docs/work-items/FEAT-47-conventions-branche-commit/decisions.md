# Décisions : FEAT-47 Conventions de branche et de commit déclarées

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui dépasse le chantier (choix de lib, convention, architecture) remonte en ADR.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
-->

## 2026-12-01 : les skills appellent `atelier conventions` au lieu de substituer les variables
- Contexte : conception ; la construction d'un nom ou d'un sujet doit être testée et réutilisable au lot 3.
- Écarté : substitution par l'agent à partir de `status --json`, parce qu'elle n'est pas testable et que les erreurs (variable oubliée, casse de `<type>`) ne se verraient qu'à `check-commits`, jamais pour la branche.
- Conséquence : un domaine `conventions` côté pur et côté CLI ; les skills (tranche 5) ne recopient aucun format.

## 2026-12-01 : une tranche par fil
- Contexte : choix de Didier de mener chaque tranche dans un fil dédié, ce fil pilotant le chantier.
- Écarté : tout mener dans un seul fil, parce que le contexte s'alourdit d'une tranche à l'autre.
- Conséquence : tranches strictement séquentielles sur la branche ; chaque fil pousse et prévient le fil de pilotage avant l'ouverture du suivant.
