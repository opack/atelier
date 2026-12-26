# 0007. Une revue se prouve par l'historique git : un commit revu qui n'est plus ancêtre de HEAD périme la revue

- Date : 2026-12-02
- Décision prise le : 2026-11-26
- Chantiers d'origine : TEC-3, FIX-28, FEAT-21
- Remplacée par : 0045

## Contexte
La clôture doit garantir que le code livré est celui qui a été relu. atelier enregistre le commit revu (`reviewed_commit`, hash complet) dans l'en-tête de la spec (ADR 0003) et compare l'historique à ce commit.

TEC-3 (2026-11-20) a posé la règle et assumé qu'une fusion de la branche par défaut après la revue impose une nouvelle revue. FIX-28 (2026-11-24) a remplacé ce dernier point, qui faisait refaire des revues pour du code que la branche par défaut apportait tel quel, et poussait à ne pas fusionner `main` : seule la résolution d'une fusion compte. FEAT-21 (2026-11-26) a étendu la règle aux branches d'intégration d'EPIC, et à la clôture d'un tel EPIC, qui vérifie que les commits revus de ses enfants sont encore dans l'historique. Alternatives reconstituées au rattrapage (EPIC-50), sauf celles qu'un chantier cite.

## Décision
- Une revue doit être jugée obsolète dès que son commit revu est introuvable ou n'est plus un ancêtre de `HEAD` (rebase, squash, réécriture), dès qu'un fichier de code a été commité depuis, ou dès que la spec a été amendée depuis.
- Pour une fusion de la branche par défaut (ou de la branche d'intégration de l'EPIC parent) dans la branche du chantier, seule la résolution de la fusion, ce qui diffère de la fusion automatique, conflits compris, doit compter comme code du chantier, quand la branche par défaut est connue ; sinon (référence introuvable, ou cas de repli décrits dans `site/reference/limites.md`), la fusion compte entière.
- La clôture doit refuser un chantier dont la revue n'est pas à jour (un EPIC sans branche d'intégration, qui n'a pas de code, et un SPIKE sans TDD en sont exemptés) ; elle doit donc précéder une fusion par squash de la PR, qui effacerait le commit revu.
- Un enfant d'un EPIC à branche d'intégration doit y être fusionné par un commit de fusion, jamais par squash ni rebase.

## Alternatives rejetées
- Le statu quo de TEC-3 sur les fusions (toute fusion de `main` après la revue la périme) : revues refaites pour rien, clôture bloquée, et règle qui pousse à découvrir les conflits plus tard.
- Faire confiance à une déclaration (« revue faite ») sans référence à un commit : rien ne relierait le code livré au code relu.
- Comparer des empreintes de contenu (arbre ou diff) plutôt que l'ascendance : survit au rebase, mais oblige à recalculer un diff de référence et à décider quels changements de contexte comptent ; l'historique git le dit déjà.

## Conséquences
- « Clôturer avant de fusionner » s'impose : un squash-merge de la PR rend la revue obsolète après coup, sans conséquence parce que le chantier est déjà `done`.
- Coût : pas de rebase ni de squash sur une branche revue ; un historique à nettoyer se nettoie avant la revue, ou impose une nouvelle revue.
- Coût : le calcul des fichiers de code exige `git log --diff-merges=remerge`, donc git 2.36 ou plus.
- Coût : une fusion avec conflit résolu sur du code périme la revue, même quand la résolution est triviale.
