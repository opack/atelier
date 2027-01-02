# 0076. Une spec signée ne change que par un amendement daté, avec un nouvel accord de l’utilisateur

- Date : 2026-12-27
- Chantiers d'origine : TEC-1, TEC-3, FEAT-147
- Remplace : 0012
- Remplacée par : 0080
<!-- Champs facultatifs, une ligne chacun, sous Chantiers d'origine :
- Décision prise le : AAAA-MM-JJ (ADR de rattrapage seulement : date de la décision d'origine)
- Remplace : NNNN (numéro d'un ADR, jamais une règle sans ADR : celle-ci se cite dans le Contexte) -->
<!-- Pas de statut écrit : l'emplacement du fichier le dit (proposé dans adr/ du chantier, rejeté dans adr/rejected/,
accepté dans le dossier des ADR, remplacé dans son sous-dossier superseded/). La Date est celle de l'acceptation,
posée par l'acceptation. Moins de 1 500 mots, dans la langue du chantier. -->

## Contexte
<!-- Ce qui impose une décision : la contrainte, la règle antérieure remplacée si elle n'a pas d'ADR. -->
La signature dit « cette spec suffit pour lancer le chantier ». Les tests, le plan, la revue et la clôture s'appuient sur elle. Une spec qui change en silence après la signature retire ce sens à tout le reste : un critère affaibli pendant l'implémentation passe la revue, puisque la revue compare le code à la spec du moment. Mais une spec ne peut pas non plus être figée : on découvre des oublis en avançant.

Cet ADR remplace l'ADR 0012 et en reprend toutes les règles, sauf une : `tdd` y était figé à la signature et ne changeait que par `atelier set-tdd`, qui écrivait un amendement. Le TDD se décide désormais au plan (ADR 0071) : la spec ne porte plus ce champ, et son changement n'est plus un amendement. Il précise aussi ce qu'est un champ d'en-tête libre, et fige `id`, `type` et `integration_branch` pour la CLI comme pour l'édition. Les renvois à l'ADR 0012 dans les ADR en vigueur valent pour celui-ci.

## Décision
<!-- Une décision, un compromis : un « et » qui joint deux décisions qu'on pourrait défaire séparément en fait deux ADR.
Formule la règle voulue en « doit / ne doit jamais ». Ce que le code n'applique pas encore n'en est pas retiré et n'est
pas écrit ici. -->
- Une spec signée ne doit jamais repasser en brouillon (`atelier set-status draft` est refusé) ni être réécrite sans trace.
- Toute modification de son corps ou d'un champ d'en-tête libre doit être précédée d'une entrée datée à la fin de sa section « Amendements » ; les entrées existantes ne doivent jamais être modifiées ni supprimées. La garde doit le vérifier en comparant à la version commitée.
- Un amendement ne doit être enregistré (commit `amend spec`) qu'après un « oui » explicite de l'utilisateur au diff présenté (`/atelier:amend`) ; il périme une revue déjà enregistrée.
- `id`, `type` et `integration_branch` ne doivent plus changer après la signature, ni aucun champ qu'un autre ADR fige (aujourd'hui `language`, ADR 0056). Les champs d'état qu'écrit la CLI (ADR 0003) ne se modifient pas par une édition, même avec un amendement. Tout autre champ d'en-tête est libre.

## Alternatives rejetées
<!-- Au moins deux options écartées, dont le statu quo, chacune avec sa raison.
Option : raison. -->
- Statu quo, garder `tdd` parmi les champs figés : la règle citerait un champ que la spec ne porte plus, et interdirait de le retirer d'une spec signée avant ce changement.
- Une spec librement modifiable : la signature ne prouverait rien.
- Une spec figée, toute modification imposant un nouveau chantier : un oubli mineur coûterait un abandon et une réouverture.
- Exiger l'entrée dans la même édition que le changement : un `Edit` ne remplace qu'un passage, et la section « Amendements » est loin du corps modifié ; il faudrait des éditions géantes.
- Vérifier que l'entrée décrit bien la modification : invérifiable par le code ; c'est l'accord de l'utilisateur qui en juge.

## Conséquences
<!-- Ce que la règle implique, avec au moins une conséquence négative acceptée.
Aucun contenu de chantier : ni écart du code, ni plan d'action, ni correction ; ces suites vont dans le bilan du chantier. -->
- `git log -p spec.md` montre chaque changement avec sa raison et son accord.
- Coût : une modification non commitée sans entrée, même faite par l'utilisateur, bloque les éditions de l'agent jusqu'à son commit ou l'ajout d'une entrée (conséquence négative acceptée).
- Coût : chaque amendement après la revue en impose une nouvelle, et peut ramener à l'écriture des tests.
- Cet ADR fige `id` et `type` parce qu'ils déterminent le dossier et les étapes du chantier, et `integration_branch` parce qu'elle est la base des enfants de l'EPIC (FEAT-21) ; permettre d'en changer un par amendement remplacerait cet ADR.
- Limite (ADR 0004) : par le shell, rien n'empêche de réécrire la spec ; la revue et `close-check` voient l'amendement, pas son absence.
