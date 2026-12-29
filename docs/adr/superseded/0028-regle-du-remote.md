# 0028. Le remote et la branche par défaut d’un dépôt sont désignés par une seule règle de la CLI

- Date : 2026-12-10
- Chantiers d'origine : TEC-96
- Remplacée par : 0081
<!-- Champs facultatifs, une ligne chacun, sous Chantiers d'origine :
- Décision prise le : AAAA-MM-JJ (ADR de rattrapage seulement : date de la décision d'origine)
- Remplace : NNNN (numéro d'un ADR, jamais une règle sans ADR : celle-ci se cite dans le Contexte) -->
<!-- Pas de statut écrit : l'emplacement du fichier le dit (proposé dans adr/ du chantier, rejeté dans adr/rejected/,
accepté dans le dossier des ADR, remplacé dans son sous-dossier superseded/). La Date est celle de l'acceptation,
posée par l'acceptation. Moins de 1 500 mots, dans la langue du projet. -->

## Contexte
<!-- Ce qui impose une décision : la contrainte, la règle antérieure remplacée si elle n'a pas d'ADR. -->
Atelier lit et pousse des branches sur un remote : branche courante (push, fetch), branche d'intégration d'un EPIC (base d'un chantier, `set-reviewed`, `close-check`, `list --ready`), branche par défaut (base de la revue, point de départ, mesures du reviewer). Jusqu'à TEC-96, trois réponses coexistaient : la prose des skills (remote suivi par la branche courante, sinon `origin`, sinon l'unique), `pushRemote` pour le compagnon (la même), et `origin` en dur dans les commandes qui lisent une branche d'intégration ou la branche par défaut, avec un repli sur les branches locales `main` et `master` ; l'ADR 0025 désignait encore ainsi la branche de référence de la vue d'ensemble, et l'ADR 0041 le remplace pour qu'elle suive cette règle. Sur un dépôt dont le remote n'est pas `origin` (fork, remote renommé, dépôt client d'EPIC-14), la skill poussait sur un remote et les commandes jugeaient sur un autre, ou ne trouvaient rien. L'ADR 0026 confie à la CLI toute valeur tirée de git ; il ne dit pas laquelle choisir. La fin du repli sur les branches locales quand un remote existe découle de l'ADR 0011 (pas de repli sans cas réel) et sera réexaminée avec lui.

## Décision
<!-- Une décision, un compromis : un « et » qui joint deux décisions qu'on pourrait défaire séparément en fait deux ADR.
Formule la règle voulue en « doit / ne doit jamais ». Ce que le code n'applique pas encore n'en est pas retiré et n'est
pas écrit ici. -->
- Le remote et la branche par défaut d'un dépôt doivent être désignés par une seule règle, tenue par une fonction de la CLI ; aucune autre commande, skill ou agent ne doit nommer un remote en dur ni recalculer ce choix, et un message qui nomme un remote ou une branche distante ne doit jamais écrire `origin` à la place du remote retenu. Les lectures qui portent sur tous les remotes ne sont pas un choix et restent hors de cette règle : registre des compagnons (ADR 0020), index des chantiers, présence d'un remote exploitable.
- Le remote d'une branche est celui qu'elle suit en local s'il est l'un des remotes du dépôt, sinon `origin`, sinon l'unique remote. Le remote de la branche par défaut, dont le nom n'est connu qu'une fois le remote choisi, est `origin`, sinon l'unique remote. Une branche lue (branche d'intégration) prend son propre remote, jamais celui de la branche courante.
- Quand plusieurs remotes restent sans que la règle tranche, la CLI ne doit jamais en choisir un : elle rend l'absence de choix, que les commandes qui ont besoin de ce remote pour juger transforment en refus et que les autres traitent sans échouer (branche par défaut inconnue, fetch et push non faits, avec un message qui dit quoi régler) ; l'utilisateur décide en renommant un remote `origin`, ou, pour une branche lue ou poussée, en réglant son suivi ; la branche par défaut ignore le suivi : seul le renommage la tranche.
- La branche par défaut est celle que désigne `<remote>/HEAD`, sinon `<remote>/main`, sinon `<remote>/master` ; tant que l'ADR 0011 s'applique, les branches locales `main` et `master` ne doivent désigner la branche par défaut que dans un dépôt sans remote.

## Alternatives rejetées
<!-- Au moins deux options écartées, dont le statu quo, chacune avec sa raison.
Option : raison. -->
- Le statu quo, `origin` en dur dans les lectures et la règle en prose pour les pushs : deux réponses à la même question, et rien de trouvé sur un dépôt sans `origin`.
- `origin` seul, partout : simple, mais faux pour un fork ou un remote renommé, cas courants des dépôts clients.
- Le remote de la branche courante pour toute lecture : deux commandes lancées depuis deux branches liraient la même branche d'intégration sur deux remotes et jugeraient différemment la même revue.
- Demander à l'utilisateur quel remote prendre quand rien ne tranche : la skill devrait ensuite construire le fetch et le push avec ce choix, ce que l'ADR 0026 interdit, et la question reviendrait à chaque commande.
- Une clé de configuration d'atelier pour désigner le remote : git porte déjà ce choix (le nom `origin`, le suivi d'une branche), sans cas réel qui demande plus (ADR 0011).
- Choisir le premier remote dans l'ordre alphabétique quand rien ne tranche : un choix arbitraire et silencieux, qui peut pousser un chantier sur le mauvais dépôt.
- Garder le repli sur les branches locales quand un remote existe : une branche locale en retard ou en avance fausse une base sans que rien ne le signale, pour aucun cas réel.

## Conséquences
<!-- Ce que la règle implique, avec au moins une conséquence négative acceptée.
Aucun contenu de chantier : ni écart du code, ni plan d'action, ni correction ; ces suites vont dans le bilan du chantier. -->
- Une seule implémentation, testée, pour le push, le fetch et les lectures : les commandes et les skills donnent la même réponse sur tout dépôt.
- Coût : un dépôt à plusieurs remotes sans `origin` ni suivi impose un refus, ou un fetch et un push non faits, là où l'on aurait pu deviner.
- Coût : un dépôt avec un remote où ni `<remote>/HEAD`, ni `main`, ni `master` n'existent a une branche par défaut inconnue, même si une branche locale de ce nom existe : il faut un `git fetch` ou un `git remote set-head`.
- Coût : le remote suivi en local fait partie de la réponse ; un suivi mal réglé (branche qui suit un fork) change le remote lu, comme il change déjà celui du push.
- Coût : `remote.pushDefault` et `branch.<b>.pushRemote` ne sont pas lus ; dans un fork « triangulaire » (branche qui suit le dépôt d'origine, push voulu vers le fork), atelier pousse sur le remote suivi.
