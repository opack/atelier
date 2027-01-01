# 0080. Une spec signée ne change que par un amendement daté et accepté ; un champ figé, que par une rupture de format

- Date : 2026-12-29
- Chantiers d'origine : FEAT-152
- Remplace : 0076

## Contexte
La signature dit « cette spec suffit pour lancer le chantier » : les tests, le plan, la revue et la clôture s'appuient sur elle. Une spec qui change en silence retire ce sens à tout le reste, mais une spec figée ne laisse aucune place aux oublis découverts en avançant. L'ADR 0012, puis l'ADR 0076, ont donc posé l'amendement daté et accepté, et figé quelques champs d'en-tête. Cet ADR en reprend toutes les règles ; les renvois à l'un ou à l'autre dans les ADR en vigueur valent pour celui-ci.

Ils ne prévoient pas qu'un champ change de nom ou disparaisse. Or une rupture de format (ADR 0037) n'admet ni migration automatique ni double lecture : une spec signée qui garde l'ancienne clé devient illisible, et la règle des champs figés peut interdire de la corriger. `integration_branch`, remplacé par `epic_delivery`, en est le premier cas ; `tdd` et `supervision`, que la spec ne porte plus (ADR 0071), en sont un autre.

## Décision
- Une spec signée ne doit jamais repasser en brouillon (`atelier set-status draft` est refusé) ni être réécrite sans trace.
- Toute modification de son corps ou d'un champ d'en-tête libre doit être précédée d'une entrée datée à la fin de sa section « Amendements » ; les entrées existantes ne doivent jamais être modifiées ni supprimées. La garde le vérifie en comparant à la version commitée.
- Un amendement ne doit être enregistré (commit `amend spec`) qu'après un « oui » explicite de l'utilisateur au diff présenté (`/atelier:amend`) ; il périme une revue déjà enregistrée.
- `id`, `type` et `epic_delivery` ne doivent plus changer après la signature, ni aucun champ qu'un autre ADR fige (aujourd'hui `language`, ADR 0056). Les champs d'état qu'écrit la CLI (ADR 0003) ne se modifient pas par une édition, même avec un amendement. Tout autre champ d'en-tête est libre.
- Seule exception : quand une rupture de format (ADR 0037) renomme un champ ou ses valeurs, ou supprime un champ, les specs signées ou closes qui le portent peuvent être converties par un geste ponctuel, jamais par une commande d'atelier (ADR 0037) : un renommage seulement à sens égal, une suppression en gardant la valeur retirée dans l'entrée. Chacune doit recevoir une entrée datée dans « Amendements », et l'utilisateur doit accepter le diff complet avant le commit.
- La garde ne doit jamais accepter le renommage d'un champ figé : cette conversion se fait hors d'elle. Elle accepte le seul retrait d'une clé qu'atelier ne connaît pas, tracé par une entrée, parce que rien de ce qu'atelier lit ne change.
- La lecture stricte doit valoir quel que soit le statut : une spec close qui garde une clé inconnue est illisible, comme une spec ouverte.
- Cette conversion ne suit pas `/atelier:amend` et peut réunir plusieurs specs dans un commit ; comme tout amendement, elle périme une revue déjà enregistrée.

## Alternatives rejetées
- Une spec librement modifiable après la signature, comme avant TEC-1, le chantier qui a introduit la garde des specs signées : la signature ne prouverait rien.
- Une spec figée, toute modification imposant un nouveau chantier : un oubli mineur coûterait un abandon et une réouverture.
- Exiger l'entrée dans la même édition que le changement : un `Edit` ne remplace qu'un passage, et la section « Amendements » est loin du corps modifié ; il faudrait des éditions géantes.
- Vérifier que l'entrée décrit bien la modification : invérifiable par le code ; c'est l'accord de l'utilisateur qui en juge.
- Le statu quo, aucun champ figé ne change jamais : une rupture de format rendrait des specs signées illisibles sans remède permis.
- Dispenser les chantiers clos de la lecture stricte : deux règles selon le statut, et un historique qui garde des clés sans sens.
- Laisser la garde accepter le renommage d'un champ figé : une exception permanente dans le code pour un geste ponctuel, et une ouverture pour changer le sens d'une spec signée.

## Conséquences
- `git log -p spec.md` montre chaque changement avec sa raison et son accord.
- Coût : une modification non commitée sans entrée, même faite par l'utilisateur, bloque les éditions de l'agent jusqu'à son commit ou l'ajout d'une entrée.
- Coût : chaque amendement après la revue en impose une nouvelle, et peut ramener à l'écriture des tests.
- Cet ADR fige `id` et `type` parce qu'ils déterminent le dossier et les étapes du chantier, et `epic_delivery` parce qu'il décide de la base des enfants de l'EPIC ; permettre d'en changer un par amendement remplacerait cet ADR.
- Limite (ADR 0004) : par le shell, rien n'empêche de réécrire la spec ; la revue et `close-check` voient l'amendement, pas son absence.
- Coût : une rupture qui renomme ou supprime un champ demande de relire et d'accepter le diff de toutes les specs concernées, closes comprises, dans chaque projet.
