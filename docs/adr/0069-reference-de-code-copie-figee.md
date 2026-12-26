# 0069. Une référence de code est une copie figée, jamais un fichier vivant du projet

- Date : 2026-12-26
- Chantiers d'origine : FEAT-140
<!-- Champs facultatifs, une ligne chacun, sous Chantiers d'origine :
- Décision prise le : AAAA-MM-JJ (ADR de rattrapage seulement : date de la décision d'origine)
- Remplace : NNNN (numéro d'un ADR, jamais une règle sans ADR : celle-ci se cite dans le Contexte) -->
<!-- Pas de statut écrit : l'emplacement du fichier le dit (proposé dans adr/ du chantier, rejeté dans adr/rejected/,
accepté dans le dossier des ADR, remplacé dans son sous-dossier superseded/). La Date est celle de l'acceptation,
posée par l'acceptation. Moins de 1 500 mots, dans la langue du chantier. -->

## Contexte
<!-- Ce qui impose une décision : la contrainte, la règle antérieure remplacée si elle n'a pas d'ADR. -->

Un agent imite le code qui l'entoure. Si ce code se dégrade, il imite la dégradation, et chaque écriture l'aggrave. Il lui faut un modèle de style stable, choisi par l'utilisateur.

Désigner comme modèles des fichiers du code est la solution la plus simple. Mais ces fichiers continuent d'évoluer, souvent sous la main des agents mêmes qui les imitent : la référence dérive alors avec ce qu'elle devait corriger.

## Décision
<!-- Une décision, un compromis : un « et » qui joint deux décisions qu'on pourrait défaire séparément en fait deux ADR.
Formule la règle voulue en « doit / ne doit jamais ». Ce que le code n'applique pas encore n'en est pas retiré et n'est
pas écrit ici. -->

Une référence de code, c'est-à-dire un fichier désigné durablement aux agents comme modèle de style du projet, doit être une copie versionnée dans un emplacement à part du code. Elle ne doit jamais être un fichier vivant du projet. Citer un fichier voisin pour une tâche donnée n'en fait pas une référence.

- La copie n'évolue que par l'utilisateur, quand il le décide. Un agent la lit et ne doit jamais l'écrire.
- Aucun mécanisme ne doit la resynchroniser avec le fichier dont elle est tirée. L'utilisateur peut la retoucher pour la rendre exemplaire : un écart avec l'original n'est pas un défaut.
- Elle montre un style (découpage, noms, commentaires), jamais une règle métier ni une API à reprendre.

## Alternatives rejetées
<!-- Au moins deux options écartées, dont le statu quo, chacune avec sa raison.
Option : raison. -->

- Le statu quo, laisser l'agent imiter le code voisin : le modèle est alors le hasard du voisinage, dégradé ou non.
- Des fichiers vivants nommés dans `CLAUDE.md` : ni copie ni doublon, mais ils donnent leur propre dérive en exemple.
- Un fichier désigné à un commit donné : figé et sans doublon, mais l'utilisateur ne peut pas le retoucher pour le rendre exemplaire.

## Conséquences
<!-- Ce que la règle implique, avec au moins une conséquence négative acceptée.
Aucun contenu de chantier : ni écart du code, ni plan d'action, ni correction ; ces suites vont dans le bilan du chantier. -->

- Une fonction qui propose des références doit proposer des copies, que l'utilisateur pose lui-même.
- Un renommage global ou une refactorisation du code ne touche pas les références.
- Coût : une copie peut vieillir et montrer un style ou une API que le projet a quittés, sans que rien ne le signale ; la rafraîchir revient à l'utilisateur.
- Coût : du code est dupliqué dans le dépôt, à exclure des outils du projet (typage, lint, tests) quand ils le prendraient en compte.
- Coût : dans un compagnon, une copie tirée du code du client sort de son dépôt ; l'utilisateur juge s'il peut l'y mettre.
