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

## 2026-12-09 : tranche 2, ref complète de la branche de référence rendue par `readWorkItemIndex`
- Contexte : `cat-file` doit lire les bilans dans une ref non ambiguë, et `referenceBranch` est un nom court (`origin/main`, `main`, `trunk`).
- Écarté : `git rev-parse` ou `git show-ref`, parce qu'ils ajoutent un appel à git (AC-10) ; reconstruire `refs/remotes/<nom>` ou `refs/heads/<nom>` sans le savoir, parce que la ref peut ne pas exister ou être ambiguë.
- Conséquence : `readWorkItemIndex` rend `fullRefs` (nom court → ref complète, branche locale d'abord, selon l'ordre de `for-each-ref`, celui de la projection) ; `HEAD` quand la référence est la branche courante (arbre commité, jamais le disque) ; aucune lecture sans bilan à lire.

## 2026-12-09 : OD3 (tranche 2) écarté, référence qui n'est qu'un tag
- Contexte : une branche de référence qui n'existe que comme tag est absente de `fullRefs` : la section des suites est vide sans être signalée « non disponible ».
- Écarté : une raison `unavailable` propre aux suites, parce que toute la projection (dont `awaitingDelivery`) est déjà fausse de la même façon avant FEAT-88 : ce serait un traitement à part pour une seule section, sur un cas quasi inexistant.
- Conséquence : limite connue, commune à la projection.

## 2026-12-09 : OD4 (tranche 2) reporté à l'étape des tests de la tranche 3
- Contexte : aucun test figé ne garde la ref complète (un retour au nom court lirait un tag homonyme) ni le cas `refs/heads/…`.
- Écarté : rouvrir les tests figés de la tranche 2, parce que le code est juste et que la tranche 3 n'a pas encore ses tests.
- Conséquence : la tranche 3 ajoute un test (tag `main` homonyme sur un autre commit, lancé depuis une autre branche, texte de la suite lu dans la branche).

## 2026-12-09 : OD5 (tranche 2) corrigé, commentaire de `fullRefs`
- Le commentaire de `readWorkItemIndex` dit que la branche locale passe d'abord par l'ordre de `for-each-ref`, celui de la projection.

## 2026-12-10 : tranche 3, citeurs d'une suite en sous-liste
- Contexte : une suite en cours nomme ses citeurs et leurs branches (ou « branche de référence »).
- Écarté : les citeurs à plat dans la ligne de la suite, parce que la ligne devient illisible avec plusieurs citeurs et branches.
- Conséquence : `<ul>` imbriquée, un `<li>` « citée par ID (branches) » par citeur ; une suite ouverte n'a pas de sous-liste.

## 2026-12-10 : tranche 3, `TEXTS.unavailableReasons` pour toutes les sections
- Contexte : la raison `no-reference-branch` de la section des suites s'affiche en toutes lettres.
- Écarté : une traduction réservée aux suites, parce que `unavailableSection` et `unknownUnavailable` sont communes à toutes les sections.
- Conséquence : toute raison connue de `TEXTS.unavailableReasons` est traduite ; un code inconnu reste affiché tel quel (comportement des autres sections inchangé).

## 2026-12-10 : OD6 (tranche 3) corrigé, ponctuation dans `TEXTS`
- La ligne d'une suite et le titre avec le nombre viennent de `TEXTS.followUpItem` et `TEXTS.followUpsTitle`, comme le promet l'en-tête du module.

## 2026-12-10 : tranche 4, version 0.28.0 malgré FEAT-77
- Contexte : main (0.27.0, FEAT-98) fusionné dans la branche (9153deb) ; FEAT-77, pas encore fusionné, a déjà pris 0.28.0 sur sa branche.
- Écarté : 0.29.0 d'emblée, parce que le second des deux chantiers à fusionner devra remonter quoi qu'il arrive.
- Conséquence : `npm run version:minor` donne 0.28.0 ; si FEAT-77 fusionne avant, FEAT-88 remonte en 0.29.0 avant sa propre fusion (choix Didier).

## 2026-12-10 : tranche 4, durée de `atelier overview --json` (AC-10, pour le bilan)
- Mesure sur ce dépôt, session cloud (clone superficiel, 4 cœurs, Node 22.23, git 2.43), médiane de 21 lancements : avant le chantier (main 8a037c5) 161 à 165 ms sur deux séries ; après (d49bca1) 218 à 221 ms ; après fusion de main (9153deb) 206 ms. Environ +40 à +55 ms pour 88 suites ouvertes lues dans les bilans. À titre d'information, sans seuil.
