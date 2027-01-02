# 0075. Une revue se prouve par l’historique git ; seuls une montée de version déclarée et le retrait du code d’un SPIKE ne la périment pas

- Date : 2026-12-27
- Chantiers d'origine : TEC-3, FIX-28, FEAT-21, FIX-54, FEAT-114, FEAT-147
- Remplace : 0045
- Remplacée par : 0086
<!-- Champs facultatifs, une ligne chacun, sous Chantiers d'origine :
- Décision prise le : AAAA-MM-JJ (ADR de rattrapage seulement : date de la décision d'origine)
- Remplace : NNNN (numéro d'un ADR, jamais une règle sans ADR : celle-ci se cite dans le Contexte) -->
<!-- Pas de statut écrit : l'emplacement du fichier le dit (proposé dans adr/ du chantier, rejeté dans adr/rejected/,
accepté dans le dossier des ADR, remplacé dans son sous-dossier superseded/). La Date est celle de l'acceptation,
posée par l'acceptation. Moins de 1 500 mots, dans la langue du chantier. -->

## Contexte
<!-- Ce qui impose une décision : la contrainte, la règle antérieure remplacée si elle n'a pas d'ADR. -->
L'ADR 0045 fait prouver une revue par l'historique git : atelier enregistre le commit revu (`reviewed_commit`, hash complet) dans l'en-tête de la spec (ADR 0003) et compare l'historique à ce commit ; un commit revu qui n'est plus ancêtre de `HEAD`, ou un fichier de code commité depuis, périme la revue. Cet ADR le remplace et en reprend toutes les règles, sauf une : un SPIKE sans TDD était exempté de revue. Tous les types, sauf l'EPIC, suivent désormais le même cycle (ADR 0071). La revue d'un SPIKE porte sur ce qui en reste : elle vérifie que le code exploré soutient la réponse donnée, avant qu'il soit retiré. Cet ADR énonce aussi une règle que FIX-54 a posée et que l'ADR 0045 omettait : ce retrait ne périme pas la revue. TEC-3 (2026-11-20) a posé la règle et assumé qu'une fusion de la branche par défaut après la revue impose une nouvelle revue ; FIX-28 (2026-11-24) a remplacé ce point, qui faisait refaire des revues pour du code que la branche par défaut apportait tel quel : seule la résolution d'une fusion compte ; FEAT-21 (2026-11-26) a étendu la règle aux branches d'intégration d'EPIC.

Claude Code ne récupère une nouvelle version d'un plugin que si son numéro change : sur ce dépôt, chaque chantier monte la version avant sa fusion. Le fichier de version est du code : le monter après la revue la périmait, et la clôture refusait. Les chantiers ont donc monté la version dans leur dernière tranche, avant la revue, ou relancé une revue pour une seule ligne. Les chantiers parallèles prennent souvent le même numéro (0.27.0, 0.28.0 en double le 2026-12-10) : la remontée périmait de nouveau la revue.

## Décision
<!-- Une décision, un compromis : un « et » qui joint deux décisions qu'on pourrait défaire séparément en fait deux ADR.
Formule la règle voulue en « doit / ne doit jamais ». Ce que le code n'applique pas encore n'en est pas retiré et n'est
pas écrit ici. -->
- Une revue doit être jugée obsolète dès que son commit revu est introuvable ou n'est plus un ancêtre de `HEAD` (rebase, squash, réécriture), dès qu'un fichier de code a été commité depuis, ou dès que la spec a été amendée depuis.
- Pour une fusion de la branche par défaut (ou de la branche d'intégration de l'EPIC parent) dans la branche du chantier, seule la résolution de la fusion, ce qui diffère de la fusion automatique, conflits compris, doit compter comme code du chantier, quand la branche par défaut est connue ; sinon (référence introuvable, ou cas de repli décrits dans `site/reference/limites.md`), la fusion compte entière.
- Un commit de montée de version ne doit jamais compter comme code pour juger la revue. Il en est un quand il ne modifie que les fichiers de version déclarés par le projet et que, dans chaque bloc de son diff, chaque ligne ajoutée est la ligne retirée qui lui répond, où seul un numéro de version (l'ancien) est remplacé par un autre (le nouveau), les mêmes pour tout le commit. Toute autre modification de ces fichiers doit compter comme code. Un commit de fusion n'en est jamais un : la règle précédente s'y applique.
- Le retrait du code d'un SPIKE ne doit jamais périmer sa revue, qui doit le précéder : une fois la revue du chantier enregistrée, un fichier ramené à son état de la base et commité ne doit pas compter comme code, quand la base est connue. Toute autre modification compte. Pour tout autre type, ramener du code à la base périme la revue.
- La clôture doit refuser un chantier dont la revue n'est pas à jour (seul un EPIC sans branche d'intégration, qui n'a pas de code, en est exempté) ; elle doit donc précéder une fusion par squash de la PR, qui effacerait le commit revu.
- Un enfant d'un EPIC à branche d'intégration doit y être fusionné par un commit de fusion, jamais par squash ni rebase ; la clôture de cet EPIC doit vérifier que les commits revus de ses enfants sont encore dans l'historique.

## Alternatives rejetées
<!-- Au moins deux options écartées, dont le statu quo, chacune avec sa raison.
Option : raison. -->
- Statu quo, garder l'exemption du SPIKE sans TDD : un type de chantier garderait un parcours à part, avec une revue facultative à décider à chaque fois.
- Faire la revue d'un SPIKE après le retrait de son code : elle porterait sur un diff sans code.
- La règle de TEC-3 sur les fusions (toute fusion de `main` après la revue la périme) : revues refaites pour rien, clôture bloquée, et règle qui pousse à découvrir les conflits plus tard.
- La règle de l'ADR 0007 (une montée de version après la revue la périme) : une revue pour une ligne, et une seconde quand un chantier parallèle a pris le numéro.
- Exempter les fichiers de version en entier : une autre modification du même fichier (un champ de `plugin.json`, un script ou une dépendance ajoutée dans `package.json`) échapperait à la revue.
- Exempter les commits marqués par atelier (trailer) sans regarder leur contenu : une déclaration prouverait la neutralité, ce que la règle refuse pour la revue elle-même.
- Faire confiance à une déclaration (« revue faite ») sans référence à un commit, ou comparer des empreintes de contenu plutôt que l'ascendance (alternatives déjà écartées par l'ADR 0007) : rien ne relierait le code livré au code relu, ou il faudrait décider quels changements de contexte comptent.

## Conséquences
<!-- Ce que la règle implique, avec au moins une conséquence négative acceptée.
Aucun contenu de chantier : ni écart du code, ni plan d'action, ni correction ; ces suites vont dans le bilan du chantier. -->
- « Clôturer avant de fusionner » s'impose : un squash-merge de la PR rend la revue obsolète après coup, sans conséquence parce que le chantier est déjà `done`.
- La version peut se monter à la clôture, et se remonter après la fusion d'un autre chantier, sans nouvelle revue, sauf conflit sur la ligne de version avant la clôture ; après `done`, l'obsolescence de la revue est sans effet.
- Coût : pas de rebase ni de squash sur une branche revue ; un historique à nettoyer se nettoie avant la revue, ou impose une nouvelle revue.
- Coût : le calcul des fichiers de code exige `git log --diff-merges=remerge`, donc git 2.36 ou plus.
- Coût : une fusion avec conflit résolu sur du code périme la revue, même quand la résolution est triviale, y compris un conflit sur la seule ligne de version.
- Coût : un fichier de version qui ne porte pas le numéro en clair sur la ligne modifiée (version calculée, encodée) ne bénéficie pas de l'exception.
- Coût : la règle ne reconnaît pas la version du projet. Tout commit qui ne change qu'un numéro de version dans un fichier déclaré passe pour neutre, y compris celui d'une dépendance (`4.17.20` → `4.17.21`), qui échappe alors à la revue. Risque accepté ; déclarer de préférence un fichier sans dépendances.
- Coût : un SPIKE, au code jetable, passe lui aussi par une revue avant sa clôture (conséquence négative acceptée).
