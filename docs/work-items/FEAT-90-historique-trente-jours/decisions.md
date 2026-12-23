# Décisions : FEAT-90 Historique des chantiers sur 30 jours

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par la recette de `/atelier:plan` §5 étape 4 (récupération du remote, `atelier adr new <slug> '<titre>'`, commit et push du seul ADR) ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.
Une entrée écrite par l'IA sans accord de l'utilisateur, à tout niveau de supervision, porte `(Claude)` après la date : `## AAAA-MM-JJ (Claude) : …` ; une entrée sans ce marqueur porte un accord humain.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-23 : chantier mené en TDD
- Contexte : décision obligatoire avant signature ; le plan de l'EPIC-73 l'envisageait.
- Écarté : sans TDD, parce que les règles (rebase, squash, clone superficiel) se cassent en silence.
- Conséquence : `tdd: yes`, valeur par défaut des tranches.

## 2026-12-23 : dans la page, décisions et débrayages visibles, autres commits repliés
- Contexte : environ 250 commits sur 30 jours sur ce dépôt, jusqu'à 94 pour un chantier.
- Écarté : tout déplié, parce que trop long ; un fil chronologique unique, parce qu'il s'écarte du « par chantier » de l'AC-3 de l'EPIC.
- Conséquence : un bloc par chantier, le plus récemment actif d'abord, avec un repli natif.

## 2026-12-23 : les commits non rattachés sont comptés, pas devinés
- Contexte : les titres de PR squashées (`[<ID>] Titre (#n)`) et les fusions de `main` ne suivent pas `commitFormat`.
- Écarté : les ignorer en silence, parce que le lecteur croirait l'historique complet ; lire aussi `[<ID>] Titre`, parce que c'est une règle de plus que l'AC-3 de l'EPIC.
- Conséquence : une ligne « N commits non rattachés » ; un squash qui livre un chantier reste montré par ses décisions.

## 2026-12-23 (Claude) : une spec directement `done` et signée compte comme une signature
- Contexte : après un squash et la suppression de la branche, aucun commit ne fait passer la spec à `signed` (vérifié sur `26da716`).
- Écarté : la lettre de l'AC-3 de l'EPIC, parce que presque aucune signature d'un chantier livré ne serait montrée.
- Conséquence : à confirmer par l'utilisateur à la signature ; amendement de l'AC-3 de l'EPIC à prévoir.
