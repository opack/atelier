# Décisions : TEC-75 Mesurer et accélérer la suite de tests

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui dépasse le chantier (choix de lib, convention, architecture) remonte en ADR.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
-->

## 2026-12-07 : trois tranches, avec un arrêt par amendement après la mesure de départ
- Contexte : le seuil de l'AC-5 se fixe après l'AC-2 (SB1).
- Écarté : une seule tranche, parce que le seuil serait fixé après le code ; mesurer à la main, parce que le lot 7 et la clôture d'EPIC-55 doivent mesurer dans les mêmes conditions.
- Conséquence : aucune ligne de la tranche 2 avant `/atelier:amend`.

## 2026-12-07 : le script de mesure a un mode `--suite` et sépare les `git` des tests et ceux de la CLI
- Contexte : AC-2, AC-5, lot 7 et clôture d'EPIC-55 mesurent la même médiane ; la part CLI décide du REF « moins de git par commande ».
- Écarté : médiane prise à la main, parce que la comparabilité, déjà fragile (261 à 300 s), en souffrirait ; un total de `git` unique, parce qu'il ne dit pas quel levier vise ce lot.
- Conséquence : compteur `node` préchargé qui redirige les traces `git` de `bin/atelier` vers `cli/`.

## 2026-12-07 : copie des modèles par `fs.cpSync`
- Contexte : choix du moyen de copie (AC-3, AC-4).
- Écarté : `git clone --no-hardlinks`, parce qu'il ajoute un remote `origin` qui casse les tests compagnon et n'économise que 2 processus ; `clone --shared` et `alternates`, interdits par la spec (SD3).
- Conséquence : zéro processus par copie ; `fs.cpSync` stable depuis Node 22.3.

## 2026-12-07 : `companionRepository` sort du périmètre des dépôts modèles
- Contexte : son unique commit dépend des arguments du test ; un modèle n'y gagnerait qu'un processus.
- Écarté : la garder avec « au moins 1 git de moins », parce que ce processus serait mangé par le coût de la copie.
- Conséquence : à porter dans la spec par l'amendement de l'arrêt (§3, AC-3).

## 2026-12-07 : pas de montée de version du plugin pour ce chantier
- Contexte : `CLAUDE.md` impose une montée avant chaque fusion sur `main`, le §6 de la spec exclut `plugin.json`.
- Écarté : monter la version, parce qu'aucun fichier livré du plugin ne change et que Claude Code récupérerait une version identique.
- Conséquence : justification à porter par l'amendement de l'arrêt.

## 2026-12-07 : TDD : non pour les trois tranches, y compris l'AC-4
- Contexte : l'AC-4 a la forme entrée / sortie.
- Écarté : TDD pour l'AC-4, parce que `plugins/atelier/test/**` fait partie des `testPaths` (le gel bloquerait l'implémentation, qui vit sous `test/`) et que l'indépendance est déjà vraie avec l'ancien code : le test ne serait pas rouge par conception.
- Conséquence : test de l'AC-4 écrit avec l'implémentation, en garde-fou d'invariant.
