# Décisions : FEAT-111 Compagnon à n'importe quel emplacement, y compris dans le projet

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui dépasse le chantier (choix de lib, convention, architecture) remonte en ADR.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
-->

## 2026-12-10 : le compagnon peut vivre dans le projet, `.atelier/companion/` par défaut
- Contexte : cadrage avec Didier ; le refus d'un compagnon dans l'arbre du projet (ADR 0016) n'avait aucune raison écrite.
- Écarté : `.atelier/` lui-même, parce que l'état local (pointeur, débrayage) devrait déménager, ce qui romprait les projets atelier ; supprimer le compagnon, parce que des documents ignorés sans git perdent l'historique.
- Conséquence : l'emplacement devient libre, sauf le projet et un dossier qui le contient.
- Portée : projet, ADR 0039

## 2026-12-10 : `/atelier:init` clone un compagnon existant, et pose l'exclusion ; `register` refuse seul un dossier non ignoré
- Contexte : cadrage avec Didier (Q2 et Q3 de la spec).
- Écarté : reporter le clonage, parce qu'une copie neuve sans compagnon perd la moitié du gain ; faire poser l'exclusion par `register`, parce qu'un enregistrement doit rester une écriture du registre seule.
- Conséquence : une commande de la CLI prépare le dossier (exclusion) avant la création ou le clonage.
