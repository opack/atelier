# Décisions : FEAT-52 Dépôt compagnon

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui dépasse le chantier (choix de lib, convention, architecture) remonte en ADR.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
-->

## 2026-12-02 : un seul FEAT de 11 tranches
- Contexte : le planner signale une taille d'EPIC et propose aussi deux FEAT (cœur de la CLI, puis skills, init et site).
- Écarté : deux FEAT, parce que la spec est signée et que les tranches 2 à 8 dépendent toutes de la résolution des racines.
- Conséquence : un fil de pilotage et un fil par tranche, séquentiels.

## 2026-12-02 : la configuration résolue porte `atelierRoot`
- Contexte : faire passer la racine d'atelier dans tout le code.
- Écarté : un objet `roots` à la place de `projectRoot`, parce que le diff serait énorme et que des tests figés (`readWorkItem`) casseraient.
- Conséquence : `projectRoot` désigne la racine du code ; les lectures de documents passent par `atelierRootOf`.

## 2026-12-02 : commandes `atelier companion register|setup` et `atelier commit-docs`, champ `reviewed_companion_commit`
- Contexte : choix laissés au plan par la spec (§4).
- Écarté : une commande unique d'installation, parce que la copie neuve n'a besoin que de `setup`.
- Conséquence : `register` inscrit la clé de chaque remote du dépôt (alias) ; `commit-docs` ne prend que des chemins du dossier du chantier (modèle d'ADR de FEAT-53).
