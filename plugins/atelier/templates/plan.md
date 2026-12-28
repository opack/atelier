# Plan : {{ID}} {{TITLE}}

## Approche
<!-- 2 à 5 lignes : la solution retenue et pourquoi elle plutôt qu'une autre. -->

## Fichiers et couches touchés
<!-- - chemin : rôle du changement -->

## Tranches
<!-- Une entrée numérotée de premier niveau par tranche, dans l'ordre : atelier y lit le nombre de tranches.
Chaque tranche : livrable seule, relisible en moins de 15 minutes ; tests, build et revue se font par tranche.
Une tranche garde son numéro ; on ne retire du plan que des tranches à venir.
Chaque tranche déclare son TDD : une tranche qui n'a rien à tester (doc, site, version) se déclare « TDD : non » ; « TDD : oui » exige au moins un AC.
Chaque tranche déclare sa supervision : « full », « light » ou « minimal », suivie au besoin d'une raison entre parenthèses.
1. <tranche> — AC couverts : AC-1, AC-2 — TDD : oui|non — Supervision : full|light|minimal
En supervision minimal, une tranche sans TDD d'un chantier « tdd: yes » porte sa raison : « TDD : non (raison) ».
Une tranche qui ne livre que des documents du dossier du chantier (journal, ADR proposé…) se termine par « — sans livrable de code » (forcément « TDD : non ») :
2. <tranche> — AC couverts : AC-3 — TDD : non — Supervision : full — sans livrable de code -->

## Preuves ponctuelles
<!-- Tests qui ne valident que ce chantier (migration, renommage, forme retirée, valeurs d'avant un REF) et qui ne se réécrivent pas en invariant durable : retirés de la suite avant la revue de la dernière tranche qui livre du code. « Aucune. » s'il n'y en a pas. Une preuve nomme un test, jamais un groupe (describe).
- <ce qu'elle prouve> : `fichier › nom` — écrite en tranche N, retirée en tranche M -->

## Risques et points d'attention
<!-- - risque : parade -->
