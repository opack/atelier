# 0081. Le remote, la branche par défaut et toute base déclarée sont désignés par une seule règle de la CLI, sans repli

- Date : 2026-12-29
- Chantiers d'origine : FEAT-152
- Remplace : 0028

## Contexte
L'ADR 0028 désigne par une seule règle le remote et la branche par défaut d'un dépôt. Il ne connaît qu'une base par dépôt, celle de git. Un projet qui travaille sur `dev`, corrige une version depuis `main` ou tient une branche par version a une autre base, qu'il déclare désormais : `branchBase` dans la configuration, `branch_base` dans l'en-tête d'un chantier.

Il faut dire sur quel remote lire cette base, et quoi faire quand elle manque. Un clone sans `<remote>/HEAD`, comme un clone cloud, prend `main` sans rien signaler ; replier une base déclarée sur `main` ferait la même erreur en silence, et la revue porterait sur tout ce qui sépare les deux branches.

## Décision
- Le remote, la branche par défaut et toute base déclarée d'un dépôt doivent être désignés par une seule règle, tenue par une fonction de la CLI ; aucune autre commande, skill ou agent ne doit nommer un remote en dur ni recalculer ce choix, et un message qui nomme un remote ou une branche distante ne doit jamais écrire `origin` à la place du remote retenu. Les lectures qui portent sur tous les remotes ne sont pas un choix et restent hors de cette règle : registre des compagnons (ADR 0020), index des chantiers, présence d'un remote exploitable.
- Le remote d'une branche est celui qu'elle suit en local s'il est l'un des remotes du dépôt, sinon `origin`, sinon l'unique remote. Le remote de la branche par défaut, dont le nom n'est connu qu'une fois le remote choisi, est `origin`, sinon l'unique remote. La branche d'un EPIC livré d'un bloc, lue comme base de ses enfants, prend son propre remote, jamais celui de la branche courante.
- Quand plusieurs remotes restent sans que la règle tranche, la CLI ne doit jamais en choisir un : elle rend l'absence de choix, que les commandes qui ont besoin de ce remote pour juger transforment en refus et que les autres traitent sans échouer (branche par défaut inconnue, fetch et push non faits, avec un message qui dit quoi régler) ; l'utilisateur décide en renommant un remote `origin`, ou, pour une branche lue ou poussée, en réglant son suivi ; la branche par défaut et toute base déclarée ignorent le suivi : seul le renommage les tranche.
- La branche par défaut est celle que désigne `<remote>/HEAD`, sinon `<remote>/main`, sinon `<remote>/master` ; les branches locales `main` et `master` ne doivent désigner la branche par défaut que dans un dépôt sans remote (pas de repli sans cas réel, ADR 0037).
- Une base déclarée est un nom de branche, sans remote. Elle doit être validée comme nom de branche, puis se lire sur le remote de la branche par défaut, sans tenir compte du suivi local, et jamais sur une branche locale quand un remote existe.
- Une base déclarée absente des refs connues, ou dont le nom n'est pas valide, ne doit jamais être remplacée par une autre : la CLI signale la clé et sa valeur, avec la commande git à lancer si la branche manque, sauf pour un chantier clos, dont la base a pu être supprimée (ADR 0083).
- Dans un projet suivi par un compagnon, une base déclarée désigne une branche du dépôt du projet, jamais du compagnon.

## Alternatives rejetées
- `origin` en dur dans les lectures et la règle en prose pour les pushs, comme avant l'ADR 0028 : deux réponses à la même question, et rien de trouvé sur un dépôt sans `origin`.
- Le statu quo, la seule branche par défaut de git : fausse pour tout projet qui livre ailleurs, et la revue y compte du code étranger au chantier.
- Replier sur la branche par défaut quand la base déclarée manque : l'erreur redevient silencieuse, alors que la déclaration sert à l'éviter.
- Suivre le suivi local d'une base déclarée : deux postes liraient la même base sur deux remotes et jugeraient différemment la même revue.
- Déclarer la base avec son remote (`origin/dev`) : le nom du remote est propre à chaque clone, la déclaration est partagée.
- `origin` seul, partout : simple, mais faux pour un fork ou un remote renommé, cas courants des dépôts clients.
- Le remote de la branche courante pour toute lecture : deux commandes lancées depuis deux branches liraient la même branche d'intégration sur deux remotes et jugeraient différemment la même revue.
- Demander à l'utilisateur quel remote prendre quand rien ne tranche : la skill devrait ensuite construire le fetch et le push avec ce choix, ce que l'ADR 0026 interdit, et la question reviendrait à chaque commande.
- Une clé de configuration d'atelier pour désigner le remote : git porte déjà ce choix (le nom `origin`, le suivi d'une branche), sans cas réel qui demande plus (ADR 0037).
- Choisir le premier remote dans l'ordre alphabétique quand rien ne tranche : un choix arbitraire et silencieux, qui peut pousser un chantier sur le mauvais dépôt.
- Garder le repli sur les branches locales quand un remote existe : une branche locale en retard ou en avance fausse une base sans que rien ne le signale, pour aucun cas réel.

## Conséquences
- Une seule implémentation, testée, pour le push, le fetch et les lectures : les commandes et les skills donnent la même réponse sur tout dépôt.
- Coût : un dépôt à plusieurs remotes sans `origin` ni suivi impose un refus, ou un fetch et un push non faits, là où l'on aurait pu deviner.
- Coût : un dépôt avec un remote où ni `<remote>/HEAD`, ni `main`, ni `master` n'existent a une branche par défaut inconnue, même si une branche locale de ce nom existe : il faut un `git fetch` ou un `git remote set-head`.
- Coût : le remote suivi en local fait partie de la réponse ; un suivi mal réglé (branche qui suit un fork) change le remote lu, comme il change déjà celui du push.
- Coût : `remote.pushDefault` et `branch.<b>.pushRemote` ne sont pas lus ; dans un fork « triangulaire » (branche qui suit le dépôt d'origine, push voulu vers le fork), atelier pousse sur le remote suivi.
- Coût : une base déclarée absente du clone arrête les commandes qui en ont besoin, jusqu'à ce qu'elle soit récupérée.
- Coût : une base créée en local et jamais poussée est introuvable ; il faut la pousser, un `git fetch` n'y change rien.
- Coût : dans un clone limité à une branche, un `git fetch` simple ne ramène pas la base ; il faut la nommer.
