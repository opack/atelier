# Décisions : FIX-54 Livrables d'un SPIKE perdus faute de fusion

## 2026-12-02 : « code et tests » = tout fichier hors des chemins non-code de la configuration
- Contexte : la garde de clôture d'un SPIKE distingue le code à retirer des autres fichiers à reporter en suite ; `package.json` et `.claude/**` étaient ambigus.
- Écarté : reprendre `reviewCodeFiles` (où `.claude/**` compte comme du code), parce que les réglages de `.claude/` méritent d'être reportés en suite plutôt que jetés.
- Conséquence : `package.json`, `tsconfig.json` sont du code à retirer ; `.claude/**`, `README.md`, `CLAUDE.md` sont des autres fichiers (spec amendée).

## 2026-12-02 : un SPIKE se clôt sur la branche que déclare son `branch:` (AC-13)
- Contexte : sur la branche par défaut, le merge-base vaut `HEAD`, le diff net est vide et la garde ne voit rien.
- Écarté : laisser AC-7 couvrir le cas, parce qu'il ne le couvre que si un autre chantier déclare la branche.
- Conséquence : amendement de la spec, AC-13 dans la tranche 1.

## 2026-12-02 : branche partagée, tous les autres chantiers comptent, clos compris
- Contexte : AC-7 dit « un autre chantier déclare la branche » sans préciser le statut.
- Écarté : ne compter que les chantiers ouverts, parce qu'un chantier clos sur la branche a aussi du travail dans son diff.
- Conséquence : lecture littérale de `branch:` dans toutes les specs de l'arbre courant.

## 2026-12-02 : comparer à `HEAD`, pas à la copie de travail
- Contexte : une restauration non commitée d'un test figé reste signalée par le Stop hook et `tests-changed`.
- Écarté : inclure la copie de travail, parce que le retrait doit être commité et que `/atelier:close` fait retrait et commit dans la même étape.
- Conséquence : aucun amendement ; `set-reviewed` couvert par `testFilesChangedSince` sans AC dédié.

## 2026-12-02 : garde et branche partagée dans une seule tranche
- Contexte : le planner proposait AC-7 dans une tranche à part.
- Écarté : deux tranches, parce que la tranche 2 était minuscule et coûtait une revue de plus.
- Conséquence : 4 tranches ; les tranches 3 (skills) et 4 (site) sont en TDD non, sans rien à tester hors AC-11, ajouté dans la tranche 3.
