# 0056. La langue des documents se fixe par chantier, avec un défaut par projet ; celle des échanges suit l’utilisateur

- Date : 2026-12-23
- Chantiers d'origine : FEAT-62
- Remplace : 0009
<!-- Champs facultatifs, une ligne chacun, sous Chantiers d'origine :
- Décision prise le : AAAA-MM-JJ (ADR de rattrapage seulement : date de la décision d'origine)
- Remplace : NNNN (numéro d'un ADR, jamais une règle sans ADR : celle-ci se cite dans le Contexte) -->
<!-- Pas de statut écrit : l'emplacement du fichier le dit (proposé dans adr/ du chantier, rejeté dans adr/rejected/,
accepté dans le dossier des ADR, remplacé dans son sous-dossier superseded/). La Date est celle de l'acceptation,
posée par l'acceptation. Moins de 1 500 mots, dans la langue du projet. -->

## Contexte
<!-- Ce qui impose une décision : la contrainte, la règle antérieure remplacée si elle n'a pas d'ADR. -->
L'ADR 0009 distingue la langue des documents de celle des échanges, et fait de la première un réglage unique du projet. Il en découle une contrainte : la langue ne change pas pendant qu'un chantier est ouvert, et un changement rend illisible tout l'historique, que `list`, `overview`, `follow-ups` et `adr list` relisent encore. L'ADR 0037 interdit de lire ces documents de travers en silence.

Au cadrage de FEAT-62 (2026-12-23), l'utilisateur a proposé une langue par chantier avec un défaut par projet, sans ajouter une clé à toutes les specs. Cet ADR réénonce toute la règle de l'ADR 0009 avec ce changement.

## Décision
<!-- Une décision, un compromis : un « et » qui joint deux décisions qu'on pourrait défaire séparément en fait deux ADR.
Formule la règle voulue en « doit / ne doit jamais ». Ce que le code n'applique pas encore n'en est pas retiré et n'est
pas écrit ici. -->
- Atelier doit distinguer deux langues, jamais confondues en un seul réglage : celle des documents (fichiers d'atelier, commits, PR) et celle de l'utilisateur (messages des hooks et de la CLI, échanges des skills), réglage personnel jamais commité.
- La langue des documents doit être une propriété du chantier, portée par la clé `language` de l'en-tête de sa spec. Une spec sans cette clé est en français, quelle que soit la configuration du projet. Tous les documents d'un chantier sont dans sa langue. Elle ne doit plus changer une fois la spec signée, même par amendement.
- La configuration du projet donne la langue du projet : celle des nouveaux chantiers, de la section Process et, par défaut, de l'utilisateur. Elle ne doit jamais servir à lire un document de chantier ou un ADR existant.
- Un ADR accepté doit être lu dans la langue dont il porte les titres de section, et signalé s'il ne correspond à aucune.
- Tout titre de section, colonne, mot-clé ou marqueur d'un document de chantier ou d'un ADR, lu ou écrit par le code, doit venir du vocabulaire de la langue de ce document, jamais être écrit en dur. Les noms fixes (ADR 0015) et les clés et valeurs d'en-tête n'en relèvent pas.

## Alternatives rejetées
<!-- Au moins deux options écartées, dont le statu quo, chacune avec sa raison.
Option : raison. -->
- Statu quo, une langue unique par projet (ADR 0009) : changer de langue impose de clore les chantiers ouverts et rend l'historique illisible.
- Une spec sans `language` suit la langue du projet : changer ce réglage ferait relire toutes les anciennes specs dans la mauvaise langue, le défaut même qu'on veut supprimer.
- La clé `language` obligatoire dans toutes les specs : non ambigu, mais toutes les specs existantes seraient à corriger sans rien y gagner.
- Reconnaître la langue d'un chantier à ses titres, comme pour un ADR : une spec mal formée n'aurait plus de langue, alors que son en-tête peut la dire.
- Permettre de la changer par amendement : le plan et les amendements déjà écrits seraient lus dans la mauvaise langue, sans message.
- Lire la langue d'un ADR dans son chantier d'origine, ou lui donner un champ de langue : il peut citer plusieurs chantiers, ce champ est lui-même traduit, et ses titres suffisent.
- Laisser l'agent traduire à la volée les titres lus par le code : la lecture deviendrait non déterministe.

## Conséquences
<!-- Ce que la règle implique, avec au moins une conséquence négative acceptée.
Aucun contenu de chantier : ni écart du code, ni plan d'action, ni correction ; ces suites vont dans le bilan du chantier. -->
- Changer la langue d'un projet ne touche aucun document de chantier ni ADR existant ; des chantiers de langues différentes cohabitent.
- Coût : le français est un défaut inscrit dans le format. Dans un projet anglais, une spec écrite à la main sans `language` est lue en français et signalée incomplète.
- Coût : après un changement de langue du projet, la section Process de son `CLAUDE.md` est à régénérer ; d'ici là, elle est jugée absente.
- Coût : une spec signée dans la mauvaise langue impose d'abandonner le chantier et d'en ouvrir un autre.
- Coût : un message rédigé dans la langue de l'utilisateur doit citer les titres dans la langue du document visé.
- Coût : les commits et les PR d'un même dépôt peuvent être en plusieurs langues.
- Coût : une commande qui lit plusieurs chantiers manie plusieurs vocabulaires à la fois ; aucun vocabulaire global n'est possible.
- Coût : un vocabulaire et un jeu de templates à tenir par langue, et des titres d'ADR qui doivent différer d'une langue à l'autre.
