# Décisions : FEAT-160 Fichier d'état du chantier, séparé de la spec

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

## 2026-12-31 : l'état sort de la spec, dans un `state.md` écrit par la CLI seule
- Contexte : une spec signée ne devrait changer que par amendement, or la CLI y écrit l'état à chaque étape.
- Portée : projet, ADR 0087

## 2026-12-31 : reprise d'un coup par un script jetable, en dérogation à l'ADR 0037
- Contexte : sans conversion, les chantiers en cours et à venir seraient perdus.
- Écarté : un ADR plus permissif, parce qu'il ferait de l'exception une règle ; ne reprendre que les chantiers ouverts, parce que l'historique des clos serait perdu.
- Conséquence : la dérogation ne vaut que pour ce chantier, et couvre aussi les ADR 0076 et 0087 (SB4 : specs signées modifiées sans amendement, `state.md` créés par le script) ; ces ADR restent entiers.

## 2027-01-01 : signatures, verdicts et clôtures placés à la date de leur document
- Contexte : le premier commit qui les porte devient celui de la conversion.
- Portée : projet, ADR 0088

## 2027-01-01 : pas de commande pour recréer un état absent
- Contexte : SD1, un `state.md` absent ne doit pas redevenir un brouillon.
- Écarté : une commande qui le reconstruit par des questions, parce que git permet de le restaurer et que le cas n'est pas réel.
- Conséquence : l'état est signalé invalide.
