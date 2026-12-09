# 0028. Le remote et la branche par défaut d’un dépôt sont désignés par une seule règle de la CLI

- Date :
- Chantiers d'origine : TEC-96
<!-- Champs facultatifs, une ligne chacun, sous Chantiers d'origine :
- Décision prise le : AAAA-MM-JJ (ADR de rattrapage seulement : date de la décision d'origine)
- Remplace : NNNN (numéro d'un ADR, jamais une règle sans ADR : celle-ci se cite dans le Contexte) -->
<!-- Pas de statut écrit : l'emplacement du fichier le dit (proposé dans adr/ du chantier, rejeté dans adr/rejected/,
accepté dans le dossier des ADR, remplacé dans son sous-dossier superseded/). La Date est celle de l'acceptation,
posée par l'acceptation. Moins de 1 500 mots, dans la langue du projet. -->

## Contexte
<!-- Ce qui impose une décision : la contrainte, la règle antérieure remplacée si elle n'a pas d'ADR. -->
Atelier lit et pousse des branches sur un remote : branche courante (push, fetch), branche d'intégration d'un EPIC (base d'un chantier, `set-reviewed`, `close-check`, `list --ready`), branche par défaut (base de la revue, point de départ, mesures du reviewer). Jusqu'à TEC-96, trois réponses coexistaient : la prose des skills (remote suivi par la branche courante, sinon `origin`, sinon l'unique), `pushRemote` pour le compagnon (la même), et `origin` en dur dans les commandes qui lisent une branche d'intégration ou la branche par défaut, avec un repli sur les branches locales `main` et `master`. Sur un dépôt dont le remote n'est pas `origin` (fork, remote renommé, dépôt client d'EPIC-14), la skill poussait sur un remote et les commandes jugeaient sur un autre, ou ne trouvaient rien. L'ADR 0026 confie à la CLI toute valeur tirée de git ; il ne dit pas laquelle choisir.

## Décision
<!-- Une décision, un compromis : un « et » qui joint deux décisions qu'on pourrait défaire séparément en fait deux ADR.
Formule la règle voulue en « doit / ne doit jamais ». Ce que le code n'applique pas encore n'en est pas retiré et n'est
pas écrit ici. -->
- Le remote et la branche par défaut d'un dépôt doivent être désignés par une seule règle, tenue par une fonction de la CLI ; aucune autre commande, skill ou agent ne doit nommer un remote en dur ni recalculer ce choix.
- Le remote d'une branche est celui qu'elle suit en local, sinon `origin`, sinon l'unique remote. Le remote de la branche par défaut, qui n'est la branche d'aucun choix, est `origin`, sinon l'unique remote. Une branche lue (branche d'intégration) prend son propre remote, jamais celui de la branche courante.
- Quand plusieurs remotes restent sans que la règle tranche, la CLI ne doit jamais en choisir un : elle refuse ou rend l'absence de choix, et l'utilisateur décide.
- La branche par défaut est celle que désigne `<remote>/HEAD`, sinon `<remote>/main`, sinon `<remote>/master` ; les branches locales `main` et `master` ne doivent servir que dans un dépôt sans remote.

## Alternatives rejetées
<!-- Au moins deux options écartées, dont le statu quo, chacune avec sa raison.
Option : raison. -->
- Le statu quo, `origin` en dur dans les lectures et la règle en prose pour les pushs : deux réponses à la même question, et rien de trouvé sur un dépôt sans `origin`.
- `origin` seul, partout : simple, mais faux pour un fork ou un remote renommé, cas courants des dépôts clients.
- Le remote de la branche courante pour toute lecture : deux commandes lancées depuis deux branches liraient la même branche d'intégration sur deux remotes et jugeraient différemment la même revue.
- Choisir le premier remote dans l'ordre alphabétique quand rien ne tranche : un choix arbitraire et silencieux, qui peut pousser un chantier sur le mauvais dépôt.
- Garder le repli sur les branches locales quand un remote existe : une branche locale en retard ou en avance fausse une base sans que rien ne le signale, pour aucun cas réel.

## Conséquences
<!-- Ce que la règle implique, avec au moins une conséquence négative acceptée.
Aucun contenu de chantier : ni écart du code, ni plan d'action, ni correction ; ces suites vont dans le bilan du chantier. -->
- Une seule implémentation, testée, pour le push, le fetch et les lectures : les commandes et les skills donnent la même réponse sur tout dépôt.
- Les messages qui nomment un remote ou une branche distante sont construits à partir de la règle, jamais écrits avec `origin`.
- Coût : un dépôt à plusieurs remotes sans `origin` ni suivi impose une question ou un refus là où l'on aurait pu deviner.
- Coût : un dépôt avec un remote où ni `<remote>/HEAD`, ni `main`, ni `master` n'existent a une branche par défaut inconnue, même si une branche locale de ce nom existe : il faut un `git fetch` ou un `git remote set-head`.
- Coût : le remote suivi en local fait partie de la réponse ; un suivi mal réglé (branche qui suit un fork) change le remote lu, comme il change déjà celui du push.

