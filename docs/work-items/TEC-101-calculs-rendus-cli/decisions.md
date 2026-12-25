# Décisions : TEC-101 Calculs rendus par la CLI

## 2026-12-23 : la règle des points reportés reçoit la portée de la revue
- Contexte : `review-ids`, `waitingPoints` et bientôt TEC-102 ont besoin des mêmes points reportés à reprendre.
- Décision : `postponedPoints(parsed, scope)` (`lib/review-points.mjs`) reçoit la portée écrite que rend `currentReviewScope(workItem)` ; la limite de tranche fait partie de la règle. TEC-102 l'appellera avec `postponedPoints(parseReviewPoints(reviewText), currentReviewScope(workItem))`.
- Écarté : passer un numéro limite calculé par chaque appelant, ce qui ferait une seconde copie de la règle.
- Conséquence : `currentSliceNumber` ne sert plus qu'à repérer les sections de portée impossible. Le confondre avec la limite des reports aurait changé cette détection.

## 2026-12-23 : choix d'implémentation sans effet sur la spec
- Les arguments de `review-ids` sont analysés par une fonction pure de `lib/review-points.mjs`, avant toute lecture du projet. Écarté : l'analyse dans `lib/cli/`, contraire au rangement du dépôt.
- `sliceCriteria` est calculé à chaque lecture du statut, avec ou sans `--json` : le calcul est pur, sans git. Écarté : le conditionner comme `resumedSlice`.
- `/atelier:build`, `SPIKE` sans TDD (`sliceCriteria` vaut `null`) : `implementer` reçoit l'entrée de la tranche demandée, ou de la seule tranche du plan, telle que `plan.md` l'écrit ; sans plan, rien, la spec suffit (RD1). La spec ne dit rien de ce cas. Écarté : ne rien transmettre.
- `agents/reviewer.md` : la consigne sur un point réglé vise « un point à reprendre ou ouvert », et non plus « un point ouvert », pour s'accorder avec la liste reçue.

## 2026-12-23 : passage de l'overfit-checker, aucun point
- Aucun bloquant, aucune correction directe, aucune décision. Quatre informations, laissées telles quelles :
  - `postponedPoints` et `nextReviewIds` cherchent chacune la dernière occurrence par la même boucle ;
  - `reporté (tranches 2 et 3)`, au pluriel, n'est pas lu comme un report à une tranche, comme avant ce chantier ;
  - `--after` accepte un numéro démesuré, sans cas réel ;
  - `reviewer` peut encore devoir ouvrir `plan.md` pour reconnaître un test écrit pour une tranche à venir.
