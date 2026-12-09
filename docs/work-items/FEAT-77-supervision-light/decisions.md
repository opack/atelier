# Décisions : FEAT-77 Supervision light

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par `atelier adr new <slug> '<titre>'` ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-09 : la validation par l'IA est calculée par `atelier review-ids --json`
- Contexte : l'ADR 0026 interdit à une skill de déduire elle-même de `review.md` qu'aucun point n'attend l'utilisateur.
- Écarté : une nouvelle commande, parce qu'elle ferait une commande de plus pour la même lecture de `review.md`.
- Conséquence : `review-ids --json` gagne `scope`, `reviewCount`, `waiting`, `validation` et `validationReason` ; tranche 1 en TDD, les autres sans TDD (texte de skills, d'agents et site).

## 2026-12-09 : les informations des relecteurs s'écrivent en texte libre sous la section de la revue
- Contexte : un point « information » n'a pas de traitement ; dans un tableau, `set-reviewed` le refuserait.
- Écarté : une ligne dans les tableaux, parce qu'elle exigerait un traitement et changerait la forme de `review.md`.
- Conséquence : comme les idées de relance, sans identifiant.

## 2026-12-09 : `minimal` se comporte comme `light` jusqu'au lot 4
- Contexte : ce lot applique la table pour `full` et `light` ; la délégation de `minimal` vient au lot 4.
- Écarté : `minimal` traité comme `full`, parce qu'il retirerait l'allègement déjà choisi ; `minimal` complet, hors du lot.
- Conséquence : jamais moins d'humain que prévu par la table.

## 2026-12-09 : chantier mené en `light`, `rel_origin: FEAT-74/F3`
- Contexte : le plugin actif est celui de main (ADR 0008), qui contient déjà le relecteur de tests de FEAT-74.
- Écarté : `full`, parce que la suite FEAT-74/F3 (éprouver le relecteur sur un chantier réel) resterait ouverte.
- Conséquence : la tranche 1 (TDD) éprouve le relecteur ; le reste du chantier suit le comportement de main.

## 2026-12-09 : le test TEC-15 AC-10 est reformulé, `next` et `open` comparés un à un
- Contexte : il compare tout le JSON de `review-ids` d'un bloc et casse dès qu'un champ s'ajoute.
- Écarté : mettre la validation derrière une option à part (`--validation`), parce qu'elle ajoute une forme à documenter pour protéger un test trop strict.
- Conséquence : réouverture des tests à l'écriture des tests de la tranche 1, sans assertion perdue.

## 2026-12-09 : « revue enregistrée » = `reviewed_commit` présent, à jour ou obsolète
- Contexte : la spec dit « hors d'une revue, validation vide » sans dire si une revue obsolète en est une.
- Écarté : vérifier par git que `reviewed_commit` est à jour, parce que la règle resterait pure sans git et qu'une revue obsolète se refait en portée chantier ou tranche unique, que l'utilisateur valide de toute façon.
- Conséquence : `reviewed_commit` présent → validation vide.
