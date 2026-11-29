# Décisions : {{ID}} {{TITLE}}

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui dépasse le chantier (choix de lib, convention, architecture) remonte en ADR.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
-->

## 2026-11-29 : pas de rappel périodique dans cette version
- Contexte : Didier veut pouvoir « périodiquement fouiller » les suites.
- Écarté : un rappel au démarrage de session ou dans `atelier status`, parce que la commande `atelier follow-ups` et la proposition dans `/atelier:new` couvrent le besoin sans bruit à chaque session.
- Conséquence : à reconsidérer si l'usage montre que les suites sont encore oubliées.

## 2026-11-29 : une suite citée par un chantier abandonné redevient ouverte
- Contexte : un chantier `abandoned` peut citer une suite dans `rel_origin`.
- Écarté : la considérer close, parce que le travail n'a pas été fait.
- Conséquence : AC-3.
