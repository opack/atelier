# Décisions : FEAT-87 Vue d'ensemble locale et son contrat JSON

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par `atelier adr new <slug> '<titre>'` ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-08 : le modèle de la vue d'ensemble est un contrat de données en codes, versionné par `schemaVersion`
- Contexte : relecture de la spec (SD1, SD2) ; les lots suivants de l'EPIC-73 et FEAT-62 (renommage de `chantier-review`) toucheront au modèle.
- Écarté : laisser la règle au seul cadre de l'EPIC, parce qu'une règle qui s'impose aux autres chantiers vit dans un ADR (ADR 0014).
- Écarté : suspendre l'incrément de `schemaVersion` tant qu'aucun lecteur extérieur n'existe (ADR 0011), parce qu'il aurait fallu amender la spec signée de l'EPIC-73 pour épargner un entier (SD12, choix de Didier).
- Conséquence : le renommage d'un code par FEAT-62 (`chantier-review`) incrémente `schemaVersion`.
- Portée : projet, ADR 0024

## 2026-12-08 : sans branche de référence, la section `ready` reste affichée en partiel, `unavailable` reste vide
- Contexte : la spec de FEAT-86 annonçait que le lot 2 reporterait l'avertissement `no-reference-branch` dans `unavailable` (SD3).
- Écarté : déclarer `ready` « non disponible », parce que FEAT-86 juge quand même les chantiers dont la base est une branche d'intégration : la section n'est pas vide, elle est partielle ; la masquer cacherait ces chantiers.
- Conséquence : la page affiche l'avertissement en tête de la section ; `unavailable` attend les lots suivants (refs supprimables dans un compagnon). Le plan de l'EPIC-73, qui cite `no-reference-branch` parmi les raisons d'indisponibilité, reste tel quel (un plan d'EPIC ne se réécrit pas) : cette entrée en tient lieu.

## 2026-12-08 : la page voit tous les chantiers, clos repliés, sans filtre dans ce lot
- Contexte : Didier craint qu'afficher tous les chantiers, clos compris, devienne vite ingérable et lent.
- Écarté : un filtre dans la page, parce qu'il demande du JavaScript, prévu à partir du lot 4 ; exclure les clos, parce que la vision de l'EPIC montre aussi les chantiers terminés.
- Conséquence : clos (selon l'arbre courant, ADR 0001, SB1) dans un bloc replié, relations entre deux clos retirées du graphe et de la liste de la page ; le filtre est à reprendre au lot 4 ou au lot 7. Le coût ne change pas : l'index lit déjà tous les chantiers.
