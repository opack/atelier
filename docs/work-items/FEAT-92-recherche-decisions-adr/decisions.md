# Décisions : FEAT-92 Onglet ADR dans la vue d'ensemble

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

## 2026-12-29 : la recherche dans les `decisions.md` sort de ce chantier
- Contexte : l'AC-11 d'EPIC-73 la prévoit avec celle des ADR.
- Écarté : l'onglet « ADR », parce que son index (environ 790 Ko pour 1 668 décisions) doublerait presque une page de 812 Ko, et qu'une décision n'a ni numéro ni état.
- Conséquence : un autre chantier la porte ; l'AC-11 d'EPIC-73 est à amender.

## 2026-12-29 : un ADR accepté sur une branche et pas fusionné a son propre état
- Contexte : dix ADR sont dans ce cas, ni proposés ni en vigueur.
- Écarté : le dire « en vigueur », parce qu'il ne s'impose pas encore aux autres branches ; le dire « proposé », parce qu'il n'attend plus de décision.
- Conséquence : « Accepté (en attente de livraison) », montré à l'ouverture, comme « Clos (en attente de livraison) » pour un chantier.

## 2026-12-29 : un numéro réservé sans ADR connu a sa ligne
- Contexte : le registre porte le titre et la date de numéros dont le fichier n'est poussé nulle part.
- Écarté : le taire, parce qu'il signale un travail resté sur un poste ou perdu.
- Conséquence : état « Réservé », hors du compte des proposés.

## 2026-12-29 : l'onglet « ADR » calque l'onglet « Chantiers » de FEAT-151
- Contexte : demande de l'utilisateur.
- Écarté : un nombre dans l'onglet et un numéro lié au fichier, parce qu'aucun autre onglet ne le fait.
- Conséquence : la spec ne décrit que ce qui est propre aux ADR ; elle se relit contre FEAT-151 livré avant la signature.

## 2026-12-31 : la recherche dans les `decisions.md` est abandonnée, le chantier se centre sur l'état des ADR
- Contexte : l'utilisateur n'en a pas l'usage ; son besoin est un onglet dans l'esprit de « Chantiers » : ADR en vigueur, remplacés, acceptés dans un chantier et actifs à sa livraison, proposés.
- Écarté : la confier à un autre chantier, comme le disait l'entrée du 2026-12-29, parce qu'aucun besoin ne la porte.
- Conséquence : EPIC-73 est amendé (AC-11, hors périmètre) ; la recherche dans le texte des ADR reste, comme dans les autres tableaux.
