# 0080. Une spec signée ne change que par un amendement daté et accepté ; un champ figé, que par une rupture de format

- Date : 2026-12-29
- Chantiers d'origine : FEAT-152
- Remplace : 0012

## Contexte
La signature dit « cette spec suffit pour lancer le chantier » : les tests, le plan, la revue et la clôture s'appuient sur elle. Une spec qui change en silence retire ce sens à tout le reste, mais une spec figée ne laisse aucune place aux oublis découverts en avançant. L'ADR 0012 a donc posé l'amendement daté et accepté, et figé quelques champs d'en-tête.

Il ne prévoit pas qu'un champ figé change de nom. Or une rupture de format (ADR 0037) n'admet ni migration automatique ni double lecture : une spec signée qui garde l'ancienne clé devient illisible, et la règle des champs figés interdit de la corriger. `integration_branch`, remplacé par `epic_delivery`, en est le premier cas.

## Décision
- Une spec signée ne doit jamais repasser en brouillon (`atelier set-status draft` est refusé) ni être réécrite sans trace.
- Toute modification de son corps ou d'un champ d'en-tête libre doit être précédée d'une entrée datée à la fin de sa section « Amendements » ; les entrées existantes ne doivent jamais être modifiées ni supprimées. La garde le vérifie en comparant à la version commitée.
- Un amendement ne doit être enregistré (commit `amend spec`) qu'après un « oui » explicite de l'utilisateur au diff présenté (`/atelier:amend`) ; il périme une revue déjà enregistrée.
- `id`, `type`, `epic_delivery`, `tdd` et `language` (ADR 0056) ne doivent plus changer par une édition après la signature ; `tdd` change par `atelier set-tdd`, qui écrit sa propre entrée.
- Seule exception : quand une rupture de format (ADR 0037) renomme un champ figé ou ses valeurs, les specs signées ou closes qui le portent peuvent être converties, seulement à sens égal, par un geste ponctuel, jamais par une commande d'atelier (ADR 0037). Chacune doit recevoir une entrée datée dans « Amendements », et l'utilisateur doit accepter le diff complet avant le commit. La garde ne doit pas être assouplie pour autant : la conversion se fait hors d'elle.
- Cette conversion ne suit pas `/atelier:amend` et peut réunir plusieurs specs dans un commit ; comme tout amendement, elle périme une revue déjà enregistrée.

## Alternatives rejetées
- Une spec librement modifiable après la signature, comme avant TEC-1, le chantier qui a introduit la garde des specs signées : la signature ne prouverait rien.
- Une spec figée, toute modification imposant un nouveau chantier : un oubli mineur coûterait un abandon et une réouverture.
- Exiger l'entrée dans la même édition que le changement : un `Edit` ne remplace qu'un passage, et la section « Amendements » est loin du corps modifié ; il faudrait des éditions géantes.
- Vérifier que l'entrée décrit bien la modification : invérifiable par le code ; c'est l'accord de l'utilisateur qui en juge.
- Le statu quo, aucun champ figé ne change jamais : une rupture de format rendrait des specs signées illisibles sans remède permis.
- Laisser la garde accepter le renommage d'un champ figé : une exception permanente dans le code pour un geste ponctuel, et une ouverture pour changer le sens d'une spec signée.

## Conséquences
- `git log -p spec.md` montre chaque changement avec sa raison et son accord.
- Coût : une modification non commitée sans entrée, même faite par l'utilisateur, bloque les éditions de l'agent jusqu'à son commit ou l'ajout d'une entrée.
- Coût : chaque amendement après la revue en impose une nouvelle, et peut ramener à l'écriture des tests.
- Les champs figés après signature (`id`, `type`, `epic_delivery`, `language`, `tdd` hors `set-tdd`) sont une précision du mécanisme, gardée ici ; permettre d'en changer un par amendement remplacerait cet ADR.
- Limite (ADR 0004) : par le shell, rien n'empêche de réécrire la spec ; la revue et `close-check` voient l'amendement, pas son absence.
- Coût : une rupture qui touche un champ figé demande de relire et d'accepter le diff de toutes les specs concernées, closes comprises.
