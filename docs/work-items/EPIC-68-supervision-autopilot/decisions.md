# Décisions : EPIC-68 Supervision ajustable et autopilot

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui dépasse le chantier (choix de lib, convention, architecture) remonte en ADR.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
-->

## 2026-12-04 : quatre lots au lieu des trois de la spec
- Contexte : le découpage de la spec range la validation des revues de tranche par l'IA en `light` dans le lot autopilot et ne range nulle part la validation du commit de `build` par l'IA ; son lot 1 dépasse huit tranches.
- Écarté : les trois lots de la spec, parce que `light` n'y serait complet qu'après l'autopilot, AC-3 serait à cheval sur deux lots et le lot 1 donnerait une PR difficile à relire.
- Conséquence : lot 1 niveau et relecteur de tests, lot 2 `light` complet, lot 3 autopilot, lot 4 `minimal`, dans cet ordre.

## 2026-12-04 : prochaine étape structurée (`nextCommand`), au lot 1
- Contexte : `atelier status --json` ne donne la prochaine étape qu'en libellé français ; l'autopilot devrait l'analyser. Ajouté à la spec par amendement.
- Écarté : lire le libellé `nextStep`, parce qu'il casse au premier changement de formulation ; livrer `nextCommand` au lot 3, parce que le lot 1 touche déjà `status --json`.
- Conséquence : le lot 1 l'expose, en TDD ; le lot 3 s'en sert.

## 2026-12-04 : AC vérifiés sur un chantier mené après la fusion du lot
- Contexte : avec l'ADR 0008, un lot ne peut éprouver son propre comportement ; « vérifié sur un chantier réel » ne disait pas lequel. Ajouté à la spec par amendement.
- Écarté : un lot 5 dédié (un petit chantier mené en `minimal`), parce qu'artificiel.
- Conséquence : AC-3 sur le lot 3, AC-5 et AC-6 sur le lot 4, AC-10 sur un chantier mené en `minimal` après la fusion du lot 4 ; le bilan de l'EPIC cite leurs bilans.

## 2026-12-04 : marqueur `Claude` dans le titre des entrées de `decisions.md`
- Contexte : le dossier de décisions doit distinguer les décisions de l'IA des entrées qui portent un accord humain ; le §4 ne définissait le marqueur que pour `review.md`. Ajouté à la spec par amendement.
- Écarté : laisser le lot 4 le trancher, parce que le lot 2 écrit déjà des décisions de l'IA ; le marqueur dans le corps de l'entrée, parce que le titre est la ligne la plus simple à lire pour le code.
- Conséquence : `## AAAA-MM-JJ (Claude) : …`, terme dans `VOCABULARY`, à poser au lot 2.

## 2026-12-06 : le retrait d'une preuve ponctuelle nommée au plan est déjà tranché
- Contexte : EPIC-55 (règle des tests de chantier, AC-4 à AC-6) fait retirer, avant la revue de la dernière tranche, une preuve ponctuelle nommée au plan ou à la spec ; en TDD, ce retrait passe par la réouverture des tests. Or la relecture des tests à la réouverture (SB2) cherche les assertions perdues, et les niveaux `light` et `minimal` font du retrait d'une assertion figée un arrêt ou une décision.
- Écarté : traiter ce retrait comme une assertion perdue ou une décision nouvelle, parce qu'il est décidé d'avance par le plan validé.
- Conséquence : les lots d'EPIC-68 qui touchent la réouverture, le relecteur de tests ou la table « qui décide quoi » ne signalent ni ne font décider le retrait d'une preuve nommée au plan ou à la spec ; tout agent d'écriture des tests créé par EPIC-68 applique la règle d'EPIC-55 (son AC-6).
