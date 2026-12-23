# 0059. La CLI écrit une seule typographie dans toutes les langues ; l’espace avant les deux-points est facultatif à la lecture

- Date :
- Chantiers d'origine : FEAT-62
<!-- Champs facultatifs, une ligne chacun, sous Chantiers d'origine :
- Décision prise le : AAAA-MM-JJ (ADR de rattrapage seulement : date de la décision d'origine)
- Remplace : NNNN (numéro d'un ADR, jamais une règle sans ADR : celle-ci se cite dans le Contexte) -->
<!-- Pas de statut écrit : l'emplacement du fichier le dit (proposé dans adr/ du chantier, rejeté dans adr/rejected/,
accepté dans le dossier des ADR, remplacé dans son sous-dossier superseded/). La Date est celle de l'acceptation,
posée par l'acceptation. Moins de 1 500 mots, dans la langue du projet. -->

## Contexte
<!-- Ce qui impose une décision : la contrainte, la règle antérieure remplacée si elle n'a pas d'ADR. -->
La CLI lit et écrit des lignes de la forme « Libellé : valeur » et « - AAAA-MM-JJ : texte ». L'espace avant les deux-points est une règle du français, pas de l'anglais. REF-34 (2026-11-25) a gardé la convention française pour toutes les langues, sans clé de vocabulaire, dans son seul journal. FEAT-62 introduit des documents anglais et la question s'est rouverte deux fois à son cadrage : un document anglais s'écrit naturellement sans cet espace, et la lecture stricte refuserait ses amendements.

## Décision
<!-- Une décision, un compromis : un « et » qui joint deux décisions qu'on pourrait défaire séparément en fait deux ADR.
Formule la règle voulue en « doit / ne doit jamais ». Ce que le code n'applique pas encore n'en est pas retiré et n'est
pas écrit ici. -->
- Dans le corps des documents (ni l'en-tête, ni les sujets de commit), la CLI doit écrire les deux-points qui suivent un libellé ou une date de la même façon dans toutes les langues, précédés d'un espace ; cette ponctuation ne doit jamais devenir un terme du vocabulaire.
- Toute lecture du corps d'un document doit accepter ces deux-points avec ou sans espace avant, dans toutes les langues.

## Alternatives rejetées
<!-- Au moins deux options écartées, dont le statu quo, chacune avec sa raison.
Option : raison. -->
- Statu quo, une lecture qui exige l'espace : un amendement anglais écrit normalement serait refusé.
- Une ponctuation par langue, portée par le vocabulaire : il faudrait construire chaque ligne en assemblant des clés, pour un gain de forme.
- Écrire sans espace dans toutes les langues : fautif en français, la langue par défaut.

## Conséquences
<!-- Ce que la règle implique, avec au moins une conséquence négative acceptée.
Aucun contenu de chantier : ni écart du code, ni plan d'action, ni correction ; ces suites vont dans le bilan du chantier. -->
- Une seule façon d'écrire dans le code, et une personne ou un agent peut suivre l'usage de sa langue.
- Coût : un document anglais porte quelques lignes à la typographie française.
- Coût : chaque nouvelle expression de lecture doit penser à l'espace facultatif.
