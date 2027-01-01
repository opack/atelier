# 0086. Une revue se prouve par l'historique git ; seuls la fusion de la base du chantier, une montée de version déclarée et le retrait du code d'un SPIKE ne la périment pas

- Date : 2026-12-29
- Chantiers d'origine : FEAT-152
- Remplace : 0075

## Contexte
Une revue vaut pour un commit : atelier enregistre le commit revu dans l'en-tête de la spec (ADR 0003) et juge la revue obsolète dès que du code arrive ensuite. L'ADR 0045, puis l'ADR 0075, en exceptent la fusion de la branche par défaut (ou de la branche d'intégration de l'EPIC parent), dont le code est déjà là où le chantier sera livré, la montée de version, que chaque chantier refait juste avant sa fusion, et le retrait du code d'un SPIKE, dont la revue vérifie que le code exploré soutient la réponse donnée avant qu'il soit retiré. Cet ADR en reprend toutes les règles, sauf la première exception ; les renvois à l'un ou à l'autre dans les ADR en vigueur valent pour celui-ci.

Cette première exception suppose que tout chantier est livré dans la branche par défaut. Un chantier peut désormais déclarer une autre base. Pour un correctif basé sur `release/1.x`, la règle se trompe dans les deux sens : fusionner `main` laisserait la revue à jour alors que du code étranger à la version y entrerait sans avoir été relu, et fusionner `release/1.x`, pour se mettre à jour, périmerait la revue pour rien.

## Décision
- Une revue doit être jugée obsolète dès que son commit revu est introuvable ou n'est plus un ancêtre de `HEAD` (rebase, squash, réécriture), dès qu'un fichier de code a été commité depuis, ou dès que la spec a été amendée depuis.
- Pour une fusion de la base du chantier dans sa branche, quelle que soit la règle qui donne cette base (ADR 0083), seule la résolution de la fusion, ce qui diffère de la fusion automatique, conflits compris, doit compter comme code du chantier, quand cette base est connue ; sinon (référence introuvable, ou cas de repli décrits dans `site/reference/limites.md`), la fusion compte entière.
- La fusion de toute autre branche, y compris la branche par défaut quand elle n'est pas la base du chantier, doit compter entière comme code du chantier, sauf les commits que la base du chantier contient déjà.
- Un commit de montée de version ne doit jamais compter comme code pour juger la revue. Il en est un quand il ne modifie que les fichiers de version déclarés par le projet et que, dans chaque bloc de son diff, chaque ligne ajoutée est la ligne retirée qui lui répond, où seul un numéro de version (l'ancien) est remplacé par un autre (le nouveau), les mêmes pour tout le commit. Toute autre modification de ces fichiers doit compter comme code. Un commit de fusion n'en est jamais un : la règle précédente s'y applique.
- Le retrait du code d'un SPIKE ne doit jamais périmer sa revue, qui doit le précéder : une fois la revue du chantier enregistrée, un fichier ramené à son état de la base et commité ne doit pas compter comme code, quand la base est connue. Toute autre modification compte. Pour tout autre type, ramener du code à la base périme la revue.
- La clôture doit refuser un chantier dont la revue n'est pas à jour (seul un EPIC livré lot par lot, qui n'a pas de code, en est exempté) ; elle doit donc précéder une fusion par squash de la PR, qui effacerait le commit revu.
- Un enfant d'un EPIC livré d'un bloc doit y être fusionné par un commit de fusion, jamais par squash ni rebase ; la clôture de cet EPIC doit vérifier que les commits revus de ses enfants sont encore dans l'historique.

## Alternatives rejetées
- Le statu quo, la branche par défaut toujours neutre : dans un chantier livré ailleurs, tout le code de la branche par défaut entrerait sans revue.
- Rendre neutres à la fois la branche par défaut et la base du chantier : la même faille, pour éviter une revue dans un cas où elle est justifiée.
- Ne rendre neutre aucune fusion : revues refaites pour du code déjà livré dans la base, et conflits découverts plus tard.
- Exempter de revue un SPIKE sans TDD : un type de chantier garderait un parcours à part, avec une revue facultative à décider à chaque fois.
- Faire la revue d'un SPIKE après le retrait de son code : elle porterait sur un diff sans code.
- Exempter les fichiers de version en entier : une autre modification du même fichier (un champ de `plugin.json`, un script ou une dépendance ajoutée dans `package.json`) échapperait à la revue.
- Exempter les commits marqués par atelier (trailer) sans regarder leur contenu : une déclaration prouverait la neutralité, ce que la règle refuse pour la revue elle-même.
- Faire confiance à une déclaration (« revue faite ») sans référence à un commit, ou comparer des empreintes de contenu plutôt que l'ascendance (alternatives écartées dès l'ADR 0007) : rien ne relierait le code livré au code relu, ou il faudrait décider quels changements de contexte comptent.
- Périmer la revue à chaque montée de version : une revue pour une ligne, et une seconde quand un chantier parallèle a pris le numéro.

## Conséquences
- « Clôturer avant de fusionner » s'impose : un squash-merge de la PR rend la revue obsolète après coup, sans conséquence parce que le chantier est déjà `done`.
- La version peut se monter à la clôture, et se remonter après la fusion d'un autre chantier, sans nouvelle revue, sauf conflit sur la ligne de version avant la clôture ; après `done`, l'obsolescence de la revue est sans effet.
- Coût : pas de rebase ni de squash sur une branche revue ; un historique à nettoyer se nettoie avant la revue, ou impose une nouvelle revue.
- Coût : le calcul des fichiers de code exige `git log --diff-merges=remerge`, donc git 2.36 ou plus.
- Coût : une fusion avec conflit résolu sur du code périme la revue, même quand la résolution est triviale, y compris un conflit sur la seule ligne de version.
- Coût : un fichier de version qui ne porte pas le numéro en clair sur la ligne modifiée (version calculée, encodée) ne bénéficie pas de l'exception.
- Coût : la règle ne reconnaît pas la version du projet. Tout commit qui ne change qu'un numéro de version dans un fichier déclaré passe pour neutre, y compris celui d'une dépendance (`4.17.20` → `4.17.21`), qui échappe alors à la revue. Risque accepté ; déclarer de préférence un fichier sans dépendances.
- Coût : fusionner la branche par défaut dans un chantier basé ailleurs, même volontairement, impose une nouvelle revue de ce que la base ne contient pas.
- Coût : un SPIKE, au code jetable, passe lui aussi par une revue avant sa clôture.
- Coût : changer le `branch_base` d'un chantier déjà revu est un amendement, qui périme sa revue ; changer `branchBase` ou la base de son EPIC change les fusions neutres, donc peut la périmer.
