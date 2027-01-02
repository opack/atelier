# Décisions : FEAT-167 Vues enregistrées dans la vue d'ensemble

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Un point de relecture s'y cite en une ligne qui se comprend seule : « SDn accepté : le seuil avertit sans bloquer ».
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par la recette de `/atelier:plan` §5 étape 4 (`atelier adr new <slug> '<titre>'`, qui réserve le numéro) ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture. L'ADR porte le détail : l'entrée y renvoie en une ligne, sans recopier options ni conséquences.
Une entrée écrite par l'IA sans accord de l'utilisateur, à tout niveau de supervision, porte `(Claude)` après la date : `## AAAA-MM-JJ (Claude) : …` ; une entrée sans ce marqueur porte un accord humain.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants ; sans « Écarté » ni « Conséquence », que porte l'ADR)
-->

## 2027-01-02 : la page rouvre sur la vue en cours la fois précédente
- Contexte : choisir une vue à l'ouverture, à la place de « Ouverts » ; proposé par l'utilisateur
- Écarté : aucune vue à l'ouverture, parce que le même clic serait à refaire chaque fois ; une vue par défaut à désigner, parce qu'elle demande une commande de plus
- Conséquence : la vue en cours est marquée et peut être quittée, sinon un tableau filtré à l'ouverture ne s'expliquerait pas

## 2027-01-02 : une vue retient aussi le tri
- Contexte : contenu d'une vue, en plus des pastilles, des recherches et des champs des en-têtes
- Écarté : les seuls filtres, parce que la même vue sortirait dans un ordre différent selon le tri en cours
- Conséquence : rappeler une vue remplace tous les réglages du tableau

## 2027-01-02 : enregistrer sous un nom déjà pris remplace la vue
- Contexte : mettre à jour ou renommer une vue
- Écarté : des commandes « Mettre à jour » et « Renommer », parce qu'un nom déjà pris demande de toute façon une règle, qui suffit
- Conséquence : renommer, c'est enregistrer sous le nouveau nom et supprimer l'ancienne vue

## 2027-01-02 : un critère absent de la page est ignoré et signalé
- Contexte : vue dont une pastille, un champ ou un tri n'existe plus
- Écarté : refuser la vue, parce que ses autres critères restent utiles ; l'ignorer en silence, parce que trop de lignes seraient montrées sans explication
- Conséquence : la vue enregistrée n'est pas modifiée
