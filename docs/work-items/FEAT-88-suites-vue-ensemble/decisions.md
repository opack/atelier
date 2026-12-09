# Décisions : FEAT-88 Suites des bilans dans la vue d'ensemble

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par `atelier adr new <slug> '<titre>'` ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-09 : citeurs d'une suite en cours par les `branches` que calcule `follow-ups`
- Contexte : l'AC-10 d'EPIC-73 parle de « leur `branch:` ».
- Écarté : lire le champ `branch:` de la spec du citeur, parce que ce serait une règle de plus que `atelier follow-ups` n'a pas ; la page affiche « branche de référence » pour un citeur présent dans la référence.
- Conséquence : `by` est exactement celui de `atelier follow-ups --json`.

## 2026-12-09 : quatre tranches, câblage par `followUpReports` puis reprojection dans le modèle
- Contexte : la CLI doit savoir quels bilans lire avant d'appeler `overviewModel`, qui projette l'index.
- Écarté : la CLI qui projette et passe la projection au modèle, parce que la signature de `overviewModel` testée par FEAT-87 changerait ; un lecteur injecté dans le modèle, parce qu'il ferait entrer une lecture dans un module pur (ADR 0026).
- Conséquence : l'index est projeté deux fois (pur, coût négligeable).

## 2026-12-09 : tests de FEAT-87 à adapter listés dans le plan plutôt que par un amendement
- Contexte : le planner relève, au-delà de `overview-command.test.mjs` cité par la spec, `helpers-overview-page.mjs`, `overview-escape.test.mjs`, l'ordre des sections, `overview-contract.test.mjs` et `relations-projection.test.mjs`.
- Écarté : amender la spec, parce qu'elle dit déjà que ces tests s'adaptent sans changer ce qu'ils vérifient ; la liste n'engage rien de nouveau.
- Conséquence : chaque tranche adapte, à son étape des tests, les tests qu'elle touche.

## 2026-12-09 : `TEXTS.unavailableReasons` vaut pour toutes les sections ; ref complète pour `cat-file`
- Contexte : la table des raisons change aussi le « non disponible » des sections existantes ; `main:<chemin>` est ambigu avec un tag homonyme.
- Écarté : une phrase réservée à la seule section des suites, parce que les lots 6 et 8 en auront besoin ; le nom court de la branche, pour l'ambiguïté.
- Conséquence : un code de raison connu s'affiche en phrase partout, un code inconnu tel quel ; la CLI passe `refs/heads/…`, `refs/remotes/…` ou `HEAD`.

## 2026-12-09 : tranche 1, dossier projeté d'un chantier absent de la ref = dossier brut
- Contexte : `projectIndex` donne à l'entrée projetée le dossier de la version de la ref ; sans version dans la ref, il faut une valeur.
- Écarté : `null`, parce qu'il perdrait une information sans gain : `followUpReports` ne retient que les chantiers `done` dans la ref.
- Conséquence : le dossier projeté n'est fiable que pour un chantier présent dans la ref.

## 2026-12-09 : OD1 (tranche 1) écarté, citeur jugé dans la ref mais cité par l'union de ses versions
- Contexte : un chantier présent dans la ref qui ne cite une suite que sur une autre version met la suite « en cours » avec « branche de référence ».
- Écarté : ne retenir que les références de la version de la ref, parce que ce serait une règle propre à la vue d'ensemble, différente de `atelier follow-ups`, ce que la spec exclut.
- Conséquence : cas rare et sans perte (la suite reste visible) ; s'il se présente, une suite commune aux deux commandes.

## 2026-12-09 : OD2 (tranche 1) écarté, `reports` vide par défaut dans `overviewModel`
- Contexte : un appelant qui oublie `reports` obtient `followUps: []` sans signal.
- Écarté : `reports` obligatoire avec une branche de référence, parce que les appels de FEAT-87 qui ne le passent pas devraient changer.
- Conséquence : la revue de la tranche 2 vérifie que la CLI passe bien `reports` ; ses tests de bout en bout le détectent.
