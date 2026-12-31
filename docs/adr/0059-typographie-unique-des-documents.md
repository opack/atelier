# 0059. La CLI écrit les deux-points de la même façon dans toutes les langues, précédés d’un espace ; cet espace est facultatif à la lecture

- Date : 2026-12-23
- Chantiers d'origine : FEAT-62
<!-- Champs facultatifs, une ligne chacun, sous Chantiers d'origine :
- Décision prise le : AAAA-MM-JJ (ADR de rattrapage seulement : date de la décision d'origine)
- Remplace : NNNN (numéro d'un ADR, jamais une règle sans ADR : celle-ci se cite dans le Contexte) -->
<!-- Pas de statut écrit : l'emplacement du fichier le dit (proposé dans adr/ du chantier, rejeté dans adr/rejected/,
accepté dans le dossier des ADR, remplacé dans son sous-dossier superseded/). La Date est celle de l'acceptation,
posée par l'acceptation. Moins de 1 500 mots, dans la langue du projet. -->

## Contexte
<!-- Ce qui impose une décision : la contrainte, la règle antérieure remplacée si elle n'a pas d'ADR. -->
La CLI lit et écrit des lignes de la forme « Libellé : valeur » et « - AAAA-MM-JJ : texte ». L'espace avant les deux-points est une règle du français, pas de l'anglais. REF-34 (2026-11-25) a gardé la convention française pour toutes les langues, sans clé de vocabulaire et sans ADR. FEAT-62 introduit des documents anglais et la question s'est rouverte deux fois à son cadrage : un document anglais s'écrit naturellement sans cet espace, et la lecture stricte refuserait ses amendements. Avec et sans espace, ce sont deux graphies d'un même format, pas un ancien format : l'ADR 0037 ne s'y oppose pas. Les deux-points sont une ponctuation, pas un marqueur au sens de l'ADR 0056.

## Décision
<!-- Une décision, un compromis : un « et » qui joint deux décisions qu'on pourrait défaire séparément en fait deux ADR.
Formule la règle voulue en « doit / ne doit jamais ». Ce que le code n'applique pas encore n'en est pas retiré et n'est
pas écrit ici. -->
- La CLI doit écrire de la même façon dans toutes les langues, templates compris, précédés d'un espace ordinaire, les deux-points qui séparent les éléments d'une ligne qu'elle lit ou écrit (après un libellé, une date, un identifiant, une portée…) ; cette ponctuation ne doit jamais devenir un terme du vocabulaire.
- Toute lecture d'un document doit accepter ces deux-points sans espace avant, avec un espace ordinaire ou avec une espace insécable, dans toutes les langues : une seule expression de lecture, sans cas par langue.
- L'en-tête YAML entre `---` et les sujets de commit sont hors de la règle ; les champs en tête d'un ADR y sont soumis.

## Alternatives rejetées
<!-- Au moins deux options écartées, dont le statu quo, chacune avec sa raison.
Option : raison. -->
- Statu quo, une lecture qui exige l'espace dans certaines lignes, dont les entrées d'amendement : un amendement anglais écrit normalement serait refusé.
- Lecture stricte avec un message clair : elle refuserait à chaque fois une ligne correcte dans sa langue.
- Une ponctuation par langue, portée par le vocabulaire : il faudrait construire chaque ligne en assemblant des clés, pour un gain de forme.
- Écrire sans espace dans toutes les langues : fautif en français, la langue par défaut.

## Conséquences
<!-- Ce que la règle implique, avec au moins une conséquence négative acceptée.
Aucun contenu de chantier : ni écart du code, ni plan d'action, ni correction ; ces suites vont dans le bilan du chantier. -->
- Une seule façon d'écrire dans le code, et une personne ou un agent peut suivre l'usage de sa langue.
- Coût : un document anglais porte la ponctuation française sur toutes les lignes issues des templates ou écrites par la CLI.
- Coût : chaque nouvelle expression de lecture doit penser à l'espace facultatif.
