# Décisions : FEAT-152 Choisir la branche de base d'un projet, d'un EPIC et d'un chantier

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

## 2026-12-28 : `branch_base` est livré sans attendre un projet réel (SD12)
- Contexte : aucun projet n'utilise encore `dev`, un hotfix ou des branches de version, et l'ADR 0037 écarte la compatibilité pour un usage sans cas réel.
- Écarté : reporter `branch_base` au premier cas réel, parce que l'utilisateur veut que le système soit présent ce jour-là ; c'est une fonctionnalité demandée, pas une compatibilité ajoutée au cas où.
- Écarté : sortir les EPIC dans un second chantier ; un seul chantier, découpé en tranches.
- Conséquence : la preuve vient des dépôts construits par les tests. L'essai sur un projet réel reste à faire et devient une suite au bilan.

## 2026-12-28 : `integration_branch` devient `epic_delivery` (SD1)
- Contexte : à côté de `branch_base`, l'ancien nom se lit comme un nom de branche.
- Écarté : garder l'ancien nom, moins coûteux, parce qu'il est équivoque et qu'aucun EPIC n'a encore la valeur `yes` : la rupture ne coûtera jamais moins.
