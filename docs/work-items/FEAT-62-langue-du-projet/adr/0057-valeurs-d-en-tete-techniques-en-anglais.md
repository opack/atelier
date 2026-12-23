# 0057. Les valeurs d’en-tête et les codes sont techniques, en anglais dans toutes les langues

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
Les clés d'en-tête sont en anglais et ne se traduisent pas (cadre d'EPIC-14), et l'ADR 0015 fixe de même les noms de fichiers. Rien ne le dit des valeurs. Une valeur française est restée : `slice: chantier`, partagée avec la portée écrite dans les titres de `review.md`, et le code d'étape `chantier-review` de `list --json` (REF-41/F1). Avec des documents en plusieurs langues (ADR 0056 proposé), une valeur d'en-tête traduite obligerait à connaître la langue avant de lire l'en-tête, qui est justement l'endroit où elle est écrite. Règle posée par l'utilisateur le 2026-12-23, au cadrage de FEAT-62.

## Décision
<!-- Une décision, un compromis : un « et » qui joint deux décisions qu'on pourrait défaire séparément en fait deux ADR.
Formule la règle voulue en « doit / ne doit jamais ». Ce que le code n'applique pas encore n'en est pas retiré et n'est
pas écrit ici. -->
- Une valeur d'en-tête qu'atelier lit ou écrit et un code rendu en JSON (étape, cause, portée, source) sont techniques : ils doivent être en anglais, identiques dans toutes les langues, et ne doivent jamais venir du vocabulaire des documents.
- Seules font exception les valeurs que l'utilisateur ou son dépôt fournit : `title`, `branch` et les noms de personnes.

## Alternatives rejetées
<!-- Au moins deux options écartées, dont le statu quo, chacune avec sa raison.
Option : raison. -->
- Statu quo, une valeur française parmi des valeurs anglaises : un document anglais porterait `slice: chantier`.
- Des valeurs traduites par le vocabulaire : la même donnée s'écrirait autrement d'un chantier à l'autre, et l'en-tête ne se lirait plus sans connaître la langue.
- Lire l'ancienne valeur et la nouvelle : double lecture interdite par l'ADR 0037.

## Conséquences
<!-- Ce que la règle implique, avec au moins une conséquence négative acceptée.
Aucun contenu de chantier : ni écart du code, ni plan d'action, ni correction ; ces suites vont dans le bilan du chantier. -->
- L'en-tête se lit de la même façon pour tous les chantiers, avant de connaître leur langue.
- Coût : renommer une valeur existante est une rupture (ADR 0037), à corriger à la main dans les specs qui la portent.
- Coût : un lecteur francophone voit des valeurs anglaises en tête d'un document français.
