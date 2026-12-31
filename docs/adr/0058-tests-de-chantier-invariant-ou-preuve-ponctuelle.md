# 0058. Un test qui ne valide que son chantier ne reste pas dans la suite : il devient un invariant positif durable, ou une preuve ponctuelle nommée d’avance puis retirée

- Date : 2026-12-23
- Chantiers d'origine : FEAT-81
<!-- Champs facultatifs, une ligne chacun, sous Chantiers d'origine :
- Décision prise le : AAAA-MM-JJ (ADR de rattrapage seulement : date de la décision d'origine)
- Remplace : NNNN (numéro d'un ADR, jamais une règle sans ADR : celle-ci se cite dans le Contexte) -->
<!-- Pas de statut écrit : l'emplacement du fichier le dit (proposé dans adr/ du chantier, rejeté dans adr/rejected/,
accepté dans le dossier des ADR, remplacé dans son sous-dossier superseded/). La Date est celle de l'acceptation,
posée par l'acceptation. Moins de 1 500 mots, dans la langue du projet. -->

## Contexte
<!-- Ce qui impose une décision : la contrainte, la règle antérieure remplacée si elle n'a pas d'ADR. -->
Un chantier a parfois besoin de prouver qu'il a été fait : une migration, un renommage, une forme retirée, les valeurs d'avant un `REF`. Un test écrit pour cela passe dans la suite du projet et y reste, rejoué à chaque lancement sans protéger aucun comportement. Au recensement du 2026-11-29, environ 85 des 637 tests du plugin ne protégeaient aucun comportement durable, dont 5 à 8 vraies preuves de chantier : ils figeaient des formes mortes et cassaient à chaque évolution. EPIC-55 les a retirés ; sans règle, chaque chantier en remet.

L'ADR 0036 réserve à l'utilisateur, en `full` et en `light`, le retrait d'une assertion figée. Il prévoit déjà qu'une preuve ponctuelle nommée au plan ou à la spec n'est pas un point du relecteur de tests.

## Décision
<!-- Une décision, un compromis : un « et » qui joint deux décisions qu'on pourrait défaire séparément en fait deux ADR.
Formule la règle voulue en « doit / ne doit jamais ». Ce que le code n'applique pas encore n'en est pas retiré et n'est
pas écrit ici. -->
Un test de la suite doit protéger un comportement durable du projet. Un test qui ne sert qu'à valider le chantier qui l'écrit ne doit jamais rester dans la suite :
- il doit se réécrire, autant que possible, en **invariant positif durable** (« on ne lit que X »), qui reste ;
- à défaut, c'est une **preuve ponctuelle**. Elle doit être nommée, avant d'être écrite, dans le plan du chantier, ou dans sa spec sans plan ; écrite et lancée comme un test ordinaire ; retirée dans la dernière tranche qui livre du code, avant sa revue ; citée au bilan avec le commit où elle figurait, le résultat de son dernier lancement et la PR. Elle doit être rejouée si une correction ultérieure touche ce qu'elle vérifiait.

Un seul principe, la suite ne protège que des comportements durables, donne aussi ces règles :
- une forme **retirée** ne doit avoir aucun test durable ; une forme **interdite** par une règle durable garde le sien ; un garde-fou nouveau doit s'écrire en liste blanche (« on ne lit que X ») chaque fois que la règle s'énonce ainsi ;
- un test sur un texte ne doit vérifier qu'un contrat avec le code, ou l'absence d'une forme interdite par une règle durable (ADR 0049) ; jamais la présence d'une formulation ;
- un test doit être nommé par le comportement qu'il vérifie, jamais par l'histoire du chantier (l'étiquette de critère en suffixe n'est pas concernée) ;
- un test qui vérifie un comportement qu'un `REF` doit garder est durable ; un test qui fige les valeurs exactes d'avant le `REF` est une preuve ponctuelle.

Nommer la preuve dans un plan ou une spec validés est la décision que demande l'ADR 0036 pour retirer une assertion figée. En `full`, l'utilisateur donne en plus son accord à la réouverture des tests. En `minimal`, où l'IA valide le plan, la preuve nommée doit en plus être inscrite au dossier de décisions. Pour un test que rien ne nomme, l'ADR 0036 s'applique sans exception.

## Alternatives rejetées
<!-- Au moins deux options écartées, dont le statu quo, chacune avec sa raison.
Option : raison. -->
- Statu quo, garder les preuves dans la suite : elles sont rejouées pour rien, obligent la suite à connaître des formes mortes et cassent à chaque évolution.
- Un dossier de tests propre au chantier, reconnu par la garde, le gel et les contrôles, avec sa commande et un archivage : un mécanisme lourd pour quelques preuves, une commande par runner (pytest ou jest découvrent les tests dans tout le dépôt), et rien pour le mode compagnon.
- Déplacer la preuve dans le dossier du chantier au lieu de la supprimer : elle ne sert qu'une fois, et ses imports relatifs ne marchent plus une fois déplacée.
- Laisser l'agent retirer tout test qu'il juge ponctuel : un test de fonctionnement pourrait disparaître sans décision préalable ni trace.

## Conséquences
<!-- Ce que la règle implique, avec au moins une conséquence négative acceptée.
Aucun contenu de chantier : ni écart du code, ni plan d'action, ni correction ; ces suites vont dans le bilan du chantier. -->
- La règle vaut dans tout projet, quel que soit son runner, et en compagnon : atelier n'a ni commande ni contrôle pour elle. Rien ne la vérifie automatiquement, la revue en répond (conséquence négative acceptée).
- Après une fusion par squash, le commit cité n'est plus dans l'historique de la branche par défaut : seule la PR le garde. Sans PR, rien ne garantit qu'il survive.
- En TDD, le commit cité contient la preuve mais pas le code final, parce qu'elle est retirée avant le commit du code : la preuve se rejoue en reprenant son fichier depuis ce commit.
- Le code peut changer après le dernier lancement. Une correction qui touche ce que la preuve vérifiait sans qu'on le voie n'est pas rejouée, et le bilan cite un résultat périmé (conséquence négative acceptée).
