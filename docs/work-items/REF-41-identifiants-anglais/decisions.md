# Décisions : REF-41 Identifiants du code en anglais

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui dépasse le chantier (choix de lib, convention, architecture) remonte en ADR.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
-->

## 2026-11-29 : REF malgré le changement des clés de `status --json`
- Contexte : `chantier` et `chantierSource` sont des clés de sortie de `atelier status --json` (`chantierSource` fixé par TEC-6 AC-6).
- Écarté : TEC, parce que ces clés sont une interface interne entre `bin/` et les skills, livrées dans la même version du plugin, sans consommateur tiers ; garder les clés françaises, parce que le test d'architecture devrait les tolérer.
- Conséquence : `skills/new/SKILL.md` suit dans le même commit ; `chantierSource` rejoint `OLD_NAMES`.

## 2026-11-29 : référence de comparaison cd97c5d
- Contexte : AC-3 compare le dépôt à la fin du chantier avec une référence fixe.
- Écarté : « `main` au moment de la comparaison », parce que `main` peut bouger.
- Conséquence : cd97c5d (merge-base avec `main` à l'ouverture, TEC-39 fusionné) ; à mettre à jour ici si `main` est refusionnée.

## 2026-11-29 : table globale, générée puis arbitrée
- Contexte : plusieurs noms anciens peuvent tomber sur un nom existant.
- Écarté : un nom par portée, parce que les choix sortiraient du script rejouable.
- Conséquence : un seul nom nouveau par identifiant ancien ; le script refuse un homonyme, l'arbitrage s'écrit dans `rename-table.json`.

## 2026-11-29 : tout en « TDD : non », analyseur au vert en tranche 1
- Contexte : le hook de fin lance `npm test` ; un test d'architecture rouge bloquerait chaque tour.
- Écarté : tranche 1 rouge sur le code actuel ; TDD pour le renommage, parce que les tests figés empêcheraient de renommer dans `test/`.
- Conséquence : l'assertion sur tout le dépôt (AC-2) arrive en tranche 2 avec le renommage.

## 2026-11-29 : version 0.11.1
- Contexte : la version se monte dans la dernière tranche.
- Écarté : 0.12.0, parce que rien ne change pour l'utilisateur.
- Conséquence : le site lit la version au build ; aucune autre page à modifier.

## 2026-11-29 : segments d'un identifiant
- Contexte : l'analyseur (tranche 1) doit dire quand un identifiant contient un mot visé.
- Écarté : recherche de sous-chaîne, parce qu'elle prendrait `preview`, `bilanguage` ou `mychantier` ; chiffres collés au mot, parce qu'un `chantier2` échapperait à la règle.
- Conséquence : frontières aux changements de casse (`aB`, `ABc`), aux chiffres, à `_` et `$` ; un segment compte s'il vaut le mot ou le mot + « s », sans casse. `mychantier` (sans frontière) n'est pas relevé : limite acceptée.
