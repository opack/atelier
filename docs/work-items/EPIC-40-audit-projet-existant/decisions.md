# Décisions : EPIC-40 Auditer un projet existant

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui dépasse le chantier (choix de lib, convention, architecture) remonte en ADR. -->

## 2026-11-29 : le premier lot livre un audit minimal utilisable, sans branche d'intégration
- Contexte : un type `AUDIT` livré seul, sans grille ni revue adaptée, serait creux sur `main`.
- Écarté : branche d'intégration (`integration_branch: yes`), parce que des fusions groupées retardent l'usage alors qu'un audit réduit a déjà de la valeur.
- Conséquence : le lot 1 est gros (type, garde, revue, clôture, rapport, grille réduite) et se découpe finement en tranches.

## 2026-11-29 : la grille `general` complète a son propre lot
- Contexte : la qualité de la grille fait la valeur de l'EPIC.
- Écarté : la rédiger dans le lot 1, parce que sa revue de contenu serait noyée dans la revue du code.
- Conséquence : le lot 1 embarque une grille réduite (une dizaine de points), le lot 3 la grille entière.
