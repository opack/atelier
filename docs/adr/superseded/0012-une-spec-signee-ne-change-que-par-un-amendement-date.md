# 0012. Une spec signée ne change que par un amendement daté, avec un nouvel accord de l'utilisateur

- Date : 2026-12-02
- Décision prise le : 2026-11-26
- Chantiers d'origine : TEC-1, TEC-3
- Remplacée par : 0076

## Contexte
La signature dit « cette spec suffit pour lancer le chantier ». Les tests, le plan, la revue et la clôture s'appuient sur elle. Une spec qui change en silence après la signature retire ce sens à tout le reste : un critère affaibli pendant l'implémentation passe la revue, puisque la revue compare le code à la spec du moment. Mais une spec ne peut pas non plus être figée : on découvre des oublis en avançant.

TEC-1 (2026-11-09) a bloqué la réécriture d'une spec signée tout en permettant des éditions ciblées. TEC-3 (2026-11-20) a fixé le mécanisme : section « Amendements », entrée datée, comparaison à la version commitée, nouvel accord, commit, et figé `id` et `type`. FEAT-21 (2026-11-26) a figé `integration_branch` à la signature. Alternatives reconstituées au rattrapage (EPIC-50), sauf celles qu'un chantier cite.

## Décision
- Une spec signée ne doit jamais repasser en brouillon (`atelier set-status draft` est refusé) ni être réécrite sans trace.
- Toute modification de son corps ou d'un champ d'en-tête libre doit être précédée d'une entrée datée à la fin de sa section « Amendements » ; les entrées existantes ne doivent jamais être modifiées ni supprimées. La garde le vérifie en comparant à la version commitée.
- Un amendement ne doit être enregistré (commit `amend spec`) qu'après un « oui » explicite de l'utilisateur au diff présenté (`/atelier:amend`) ; il périme une revue déjà enregistrée.
- `id`, `type`, `integration_branch` et `tdd` ne doivent plus changer par une édition après la signature ; `tdd` change par `atelier set-tdd`, qui écrit sa propre entrée.

## Alternatives rejetées
- Le statu quo d'avant TEC-1, une spec librement modifiable : la signature ne prouverait rien.
- Une spec figée, toute modification imposant un nouveau chantier : un oubli mineur coûterait un abandon et une réouverture.
- Exiger l'entrée dans la même édition que le changement : un `Edit` ne remplace qu'un passage, et la section « Amendements » est loin du corps modifié ; il faudrait des éditions géantes.
- Vérifier que l'entrée décrit bien la modification : invérifiable par le code ; c'est l'accord de l'utilisateur qui en juge.

## Conséquences
- `git log -p spec.md` montre chaque changement avec sa raison et son accord.
- Coût : une modification non commitée sans entrée, même faite par l'utilisateur, bloque les éditions de l'agent jusqu'à son commit ou l'ajout d'une entrée.
- Coût : chaque amendement après la revue en impose une nouvelle, et peut ramener à l'écriture des tests.
- Les champs figés après signature (`id`, `type`, `integration_branch`, `tdd` hors `set-tdd`) sont une précision du mécanisme, gardée ici ; permettre d'en changer un par amendement remplacerait cet ADR.
- Limite (ADR 0004) : par le shell, rien n'empêche de réécrire la spec ; la revue et `close-check` voient l'amendement, pas son absence.
