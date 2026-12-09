# 0030. Le plan d'un EPIC est écrit une fois, sauf sa colonne « Chantier », que seule la CLI écrit

- Date :
- Chantiers d'origine : FEAT-108
<!-- Champs facultatifs, une ligne chacun, sous Chantiers d'origine :
- Décision prise le : AAAA-MM-JJ (ADR de rattrapage seulement : date de la décision d'origine)
- Remplace : NNNN (numéro d'un ADR, jamais une règle sans ADR : celle-ci se cite dans le Contexte) -->
<!-- Pas de statut écrit : l'emplacement du fichier le dit (proposé dans adr/ du chantier, rejeté dans adr/rejected/,
accepté dans le dossier des ADR, remplacé dans son sous-dossier superseded/). La Date est celle de l'acceptation,
posée par l'acceptation. Moins de 1 500 mots, dans la langue du projet. -->

## Contexte
<!-- Ce qui impose une décision : la contrainte, la règle antérieure remplacée si elle n'a pas d'ADR. -->
Un EPIC découpe sa vision en lots, dans le tableau « Lots » de son plan ; chaque lot devient un chantier enfant qui déclare son parent (`rel_parent`). La règle d'écriture du plan d'EPIC, jusqu'ici sans ADR, est dans `/atelier:plan` : il s'écrit une fois puis reste tel quel, les écarts allant dans `decisions.md` et la confrontation prévu / réalisé dans le bilan. Mais rien ne dit quel enfant réalise quel lot, alors que d'autres chantiers en ont besoin : signaler un EPIC mal relié à ses enfants, afficher le numéro de lot d'un enfant. Ce lien ne se connaît qu'après l'écriture du plan, à l'ouverture de chaque enfant.


## Décision
<!-- Une décision, un compromis : un « et » qui joint deux décisions qu'on pourrait défaire séparément en fait deux ADR.
Formule la règle voulue en « doit / ne doit jamais ». Ce que le code n'applique pas encore n'en est pas retiré et n'est
pas écrit ici. -->
- Le plan d'un EPIC doit porter, dans son tableau « Lots », une colonne « Chantier » qui donne les identifiants des chantiers qui réalisent chaque lot, ou rien. Tout enfant de l'EPIC doit y figurer, dans un seul lot ; un enfant qui ne réalise aucun lot prévu rejoint le plus proche.
- Cette colonne est la seule partie du plan d'un EPIC qui peut changer après son premier commit, et elle ne doit être écrite que par la CLI ; le reste du plan ne doit jamais être réécrit.
- La colonne situe un enfant dans un lot ; elle ne doit jamais remplacer le rattachement, qui reste déclaré chez l'enfant (`rel_parent`).


## Alternatives rejetées
<!-- Au moins deux options écartées, dont le statu quo, chacune avec sa raison.
Option : raison. -->
- Statu quo (aucun lien écrit, lots et enfants rapprochés par leurs titres) : rapprochement à l'œil, invérifiable par la CLI ; les identifiants ajoutés à la main dans le texte des lots divergent sans que rien le signale.
- Numéro de lot dans l'en-tête de l'enfant (`epic_lot`) : le lien serait déclaré chez l'enfant comme les autres, mais un plan relu ne montrerait pas quels lots sont pris, et deux enfants pourraient déclarer le même lot sans que le plan le voie.
- Ligne ajoutée au tableau pour un enfant hors lot : le plan perdrait sa valeur de découpage prévu, et la règle « écrit une fois » aurait une seconde exception.
- Plan d'EPIC entièrement réécrit au fil des enfants : le plan cesserait d'être la trace du découpage prévu, que le bilan confronte au réalisé.


## Conséquences
<!-- Ce que la règle implique, avec au moins une conséquence négative acceptée.
Aucun contenu de chantier : ni écart du code, ni plan d'action, ni correction ; ces suites vont dans le bilan du chantier. -->
- Le plan d'un EPIC dit quels chantiers réalisent chaque lot, lisible par un humain comme par la CLI.
- Un enfant imprévu est rangé dans un lot qui ne le décrivait pas exactement : l'écart se lit dans le bilan de l'EPIC, pas dans le plan.
- Une même relation est écrite à deux endroits (le `rel_parent` de l'enfant et la cellule du plan) : ils peuvent diverger, ce qu'un contrôle doit signaler.
- Deux enfants ouverts en parallèle sur des branches différentes s'inscrivent dans le même plan sans se voir tant que l'un n'a pas fusionné ; un conflit de fusion peut en résulter.
- Un plan d'EPIC sans la colonne est un plan à corriger, pas un ancien format à lire : un plan antérieur à cette règle se corrige une fois, à la main, en ajoutant la colonne.

