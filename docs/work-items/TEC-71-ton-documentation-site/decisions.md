# Décisions : TEC-71 Ton de documentation pour le site

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui dépasse le chantier (choix de lib, convention, architecture) remonte en ADR.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
-->

## 2026-12-05 : garde-fou en tranche 2, avec une liste temporaire de pages exemptées
- Contexte : le test d'AC-4 échoue tant que toutes les pages ne sont pas réécrites, et le hook de fin de tour lance les tests.
- Écarté : garde-fou en dernier, parce qu'aucune vérification automatique pendant les tranches de réécriture et ancres cassées vues à la fin seulement ; garde-fou en premier sans liste, parce que `npm test` resterait rouge pendant six tranches.
- Conséquence : `PAGES_NOT_YET_REWRITTEN` se vide tranche par tranche et disparaît en tranche 9.

## 2026-12-05 : ADR écrit en tranche 1, accepté en tranche 9
- Contexte : les réécritures doivent suivre une règle écrite, mais le style doit pouvoir s'ajuster sur les premières pages.
- Écarté : ADR en fin de chantier, parce que les tranches de réécriture n'auraient pas de règle écrite à suivre.
- Conséquence : l'ADR reste « proposée » et ajustable jusqu'à la tranche 9.

## 2026-12-05 : une tranche par groupe de la barre latérale, Cycle et Référence coupés en deux
- Contexte : AC-2 (aucune règle perdue) n'est vérifiable qu'en relisant chaque page avant / après ; 31 pages en une revue seraient survolées.
- Écarté : une seule tranche de réécriture, parce que la revue d'AC-2 serait survolée ; fusionner les tranches 1-2 et 8-9, proposé et non retenu.
- Conséquence : neuf tranches, neuf revues.

## 2026-12-05 : détecteurs du garde-fou dans le fichier de test, tranche sans TDD
- Contexte : `plugins/atelier/test/**` est dans `testPaths` ; en TDD, la phase d'implémentation ne pourrait pas écrire les détecteurs.
- Écarté : détecteurs dans `scripts/` avec TDD, parce que du code qui ne sert qu'au test n'a pas à sortir du test.
- Conséquence : les détecteurs sont testés sur des textes d'exemple dans le même fichier.
