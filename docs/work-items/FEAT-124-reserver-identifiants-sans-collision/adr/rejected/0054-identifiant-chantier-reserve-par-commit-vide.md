# 0054. L'identifiant d'un chantier se réserve par un commit vide poussé dès son choix, se vérifie aussitôt après, et se lâche s'il est porté ailleurs

- Date : 2026-12-17
- Chantiers d'origine : FEAT-124
<!-- Champs facultatifs, une ligne chacun, sous Chantiers d'origine :
- Décision prise le : AAAA-MM-JJ (ADR de rattrapage seulement : date de la décision d'origine)
- Remplace : NNNN (numéro d'un ADR, jamais une règle sans ADR : celle-ci se cite dans le Contexte) -->
<!-- Pas de statut écrit : l'emplacement du fichier le dit (proposé dans adr/ du chantier, rejeté dans adr/rejected/,
accepté dans le dossier des ADR, remplacé dans son sous-dossier superseded/). La Date est celle de l'acceptation,
posée par l'acceptation. Moins de 1 500 mots, dans la langue du projet. -->

## Contexte
<!-- Ce qui impose une décision : la contrainte, la règle antérieure remplacée si elle n'a pas d'ADR. -->
L'identifiant d'un nouveau chantier (`atelier next-id`) est le plus grand numéro visible plus un, tous préfixes confondus : le compteur est commun à tous les types. `/atelier:new` récupère le remote avant de numéroter, mais ne pousse le commit qui porte l'identifiant qu'à la fin du cadrage de la spec, souvent plus d'une heure après ; pendant ce temps, l'identifiant n'est visible que localement, et rien ne vérifie ensuite qu'un autre chantier ne l'a pas pris. La collision se découvre dans les incohérences de `/atelier:list` ou à la fusion, quand des documents citent déjà l'identifiant. L'ADR 0047 disait à tort que `/atelier:new` poussait aussitôt le brouillon.

Réserver par le commit de la spec puis renommer quand l'identifiant est lâché ne tient pas : le champ `branch:` ne change que par `atelier move` (ADR 0050), et un renommage laisse un dossier en double ou pousse sous l'ancien nom de branche. Les numéros d'ADR suivent la même logique (ADR 0053), avec d'autres sources et une autre façon de lâcher.

## Décision
<!-- Une décision, un compromis : un « et » qui joint deux décisions qu'on pourrait défaire séparément en fait deux ADR.
Formule la règle voulue en « doit / ne doit jamais ». Ce que le code n'applique pas encore n'en est pas retiré et n'est
pas écrit ici. -->
- L'identifiant d'un nouveau chantier doit être formé du plus grand numéro trouvé dans les dossiers de chantier de l'arbre courant, et dans les sujets de commit et noms de branche de toutes les branches connues, tous préfixes confondus, plus un.
- Toutes les questions qui ne dépendent pas de l'identifiant doivent être posées avant de numéroter ; le remote doit être récupéré juste avant ; plus aucune interaction ne doit avoir lieu jusqu'à la fin de la vérification, pour garder courte la fenêtre entre le choix et la vérification et réduire les doubles abandons.
- L'identifiant doit être réservé par un commit vide, poussé aussitôt, dont le sujet, ou le nom de la branche qui le porte, contient l'identifiant sous une forme que lit la numérotation.
- À la vérification qui suit la réservation, après une nouvelle récupération du remote, une commande de la CLI doit dire si une autre branche porte le même numéro, quel que soit le préfixe. Une branche ne doit être écartée comme celle du porteur que si elle contient sa réservation, jamais par son seul nom ni par son suivi.
- Si une autre branche porte le numéro, l'identifiant doit être lâché : une branche de réservation créée pour l'occasion doit être supprimée, localement et sur le remote ; sur une branche gardée, le commit vide doit rester. Atelier ne doit jamais supprimer une autre branche, ni une branche qui contient autre chose que ce commit vide. Un nouvel identifiant doit ensuite être pris après un délai aléatoire tiré par la CLI, dans un nombre de tentatives borné par la CLI, au-delà duquel l'utilisateur tranche.
- Un identifiant fourni par l'utilisateur doit être vérifié de même, mais ne doit jamais être lâché sans lui.
- Le dossier et la spec ne doivent être créés qu'une fois l'identifiant gardé, ou, quand la réservation n'a pas lieu, après l'avoir signalé : le protocole ne doit jamais renommer un identifiant.
- Une collision découverte plus tard (à la fusion, ou faute de réservation) ne doit rien lâcher automatiquement.
- Dans un compagnon, qui n'est pas partagé et n'a qu'une branche, l'identifiant doit être réservé sans vérification ni abandon.
- Ni l'absence ni l'échec de la récupération, du push ou de la vérification ne doivent bloquer l'ouverture d'un chantier ; ils doivent être signalés : l'identifiant n'est alors pas réservé.

## Alternatives rejetées
<!-- Au moins deux options écartées, dont le statu quo, chacune avec sa raison.
Option : raison. -->
- Le statu quo (réservation à la fin du cadrage, sans vérification) : la fenêtre de collision dure toute la discussion de la spec, et la collision se découvre tard.
- Réserver par le commit de la spec puis renommer dossier et branche si l'identifiant est lâché : `branch:` ne change que par `atelier move` (ADR 0050), et le renommage laisse un dossier en double ou pousse sous l'ancien nom.
- Signaler une collision sans lâcher, l'utilisateur tranchant : une interaction au milieu du protocole rouvre la fenêtre, et les deux porteurs peuvent garder l'identifiant.
- Réserver par le seul nom de la branche créée, sans commit vide : une branche sans commit propre a pour pointe son commit de départ, elle contient donc le `HEAD` de l'autre porteur ; chacun écarte la branche de l'autre et les deux gardent le numéro ; et une branche gardée n'a pas de nom qui porte l'identifiant.
- Les numéros d'un outil de tickets : un petit chantier de suite ou une tâche technique n'y est pas toujours.
- Une ref git dédiée par numéro : une session cloud ne peut pas la pousser, et elle ferait un second système de réservation.
- Un commit de réservation sur la branche par défaut : un commit sur cette branche à chaque ouverture de chantier, et une session cloud ne peut pas y pousser.

## Conséquences
<!-- Ce que la règle implique, avec au moins une conséquence négative acceptée.
Aucun contenu de chantier : ni écart du code, ni plan d'action, ni correction ; ces suites vont dans le bilan du chantier. -->
- Deux chantiers ne peuvent plus garder le même numéro tant que la récupération, le push et la vérification ont lieu, hors identifiant fourni que l'utilisateur choisit de garder.
- La collision se règle à l'ouverture, avant que rien ne cite l'identifiant, et le protocole ne renomme jamais un identifiant.
- Coût : un commit vide de plus par chantier, et une récupération du remote de plus.
- Coût : un numéro lâché laisse un trou quand son commit reste (branche gardée, en cloud ou en local) ; supprimé avec sa branche de réservation, il redevient libre.
- Coût : face à une branche gardée (en cloud ou en local), dont le commit vide lâché reste visible, une collision se termine souvent par un double abandon et une tentative de plus.
- Coût : le commit vide d'un identifiant lâché sur une branche gardée entre dans l'historique, une fois fusionné, avec l'identifiant d'un autre chantier ; une lecture des commits par identifiant doit le tolérer.
- Coût : sans remote, sans remote choisi, en HEAD détaché, dans un clone qui ne récupère pas toutes les branches, avec une convention qui ne porte pas l'identifiant, ou quand la récupération ou le push échoue, rien n'est réservé : la collision redevient possible et se découvre à la fusion. Deux chantiers qui partagent alors un identifiant restent tels : la règle ne prévoit aucune sortie.
- Une branche supprimée sans avoir été fusionnée libère ses identifiants, qui peuvent être redonnés.
