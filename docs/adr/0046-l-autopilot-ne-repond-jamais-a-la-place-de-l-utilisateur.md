# 0046. L'enchaîneur et ses sous-agents d'étape ne se substituent jamais à l'utilisateur

- Date : 2026-12-11
- Chantiers d'origine : FEAT-79
<!-- Champs facultatifs, une ligne chacun, sous Chantiers d'origine :
- Décision prise le : AAAA-MM-JJ (ADR de rattrapage seulement : date de la décision d'origine)
- Remplace : NNNN (numéro d'un ADR, jamais une règle sans ADR : celle-ci se cite dans le Contexte) -->
<!-- Pas de statut écrit : l'emplacement du fichier le dit (proposé dans adr/ du chantier, rejeté dans adr/rejected/,
accepté dans le dossier des ADR, remplacé dans son sous-dossier superseded/). La Date est celle de l'acceptation,
posée par l'acceptation. Moins de 1 500 mots, dans la langue du projet. -->

## Contexte
<!-- Ce qui impose une décision : la contrainte, la règle antérieure remplacée si elle n'a pas d'ADR. -->
L'ADR 0043 réserve l'enchaînement des étapes à un enchaîneur lancé par l'utilisateur (aujourd'hui `/atelier:autopilot`, FEAT-79), qui fait exécuter chaque commande d'étape par un sous-agent d'étape neuf ; or un sous-agent ne peut pas interroger l'utilisateur. La tentation est de laisser le sous-agent, ou l'enchaîneur, trancher une question pour éviter un aller-retour, ou faire transiter un accord de l'utilisateur par un relais. La supervision (ADR 0019) fixe quelles questions reviennent à l'utilisateur ; l'ADR 0013 lui réserve la signature, le verdict de clôture et l'acceptation d'un ADR, l'ADR 0012 exige son nouvel accord pour un amendement, mais aucun ne dit si ces accords peuvent passer par un relais, ni ce que peut faire celui qui relance à sa place.

## Décision
- L'enchaîneur ne doit être réservé à aucun niveau de supervision : la supervision décide quelles questions reviennent à l'utilisateur, l'enchaîneur seulement qui lance les commandes.
- L'enchaîneur ne doit jamais répondre à la place de l'utilisateur : toute sollicitation qu'une commande d'étape lui adresse, au niveau de supervision effectif, doit lui parvenir telle quelle (options, recommandation, conséquences). Un sous-agent d'étape ne doit trancher aucune sollicitation : il la rend.
- La réponse de l'utilisateur doit être relayée mot pour mot au sous-agent qui a posé la question, et à lui seul, jamais à un sous-agent neuf ; sauf si elle demande une pause ou une commande qui exige son accord direct : l'enchaîneur s'arrête alors sans la relayer.
- Un accord que les ADR 0012 et 0013 exigent de l'utilisateur (signature, amendement, acceptation d'un ADR, clôture) ne doit jamais transiter par un relais : l'utilisateur le donne dans la conversation où le diff ou le document lui est présenté. Ni l'enchaîneur ni un sous-agent d'étape ne doit lancer une commande qui l'exige : le sous-agent rend la sollicitation qui y mène, l'enchaîneur s'arrête et indique la commande à l'utilisateur.

## Alternatives rejetées
- Statu quo, ne rien fixer : chaque commande d'étape et l'enchaîneur règlent les sollicitations au cas par cas, et la supervision n'est plus garantie sous l'enchaîneur.
- Le sous-agent d'étape tranche en suivant sa recommandation : un aller-retour de moins, mais la supervision ne décide plus de rien ; c'est `minimal` imposé à tous les niveaux, sans dossier de décisions.
- L'enchaîneur reformule la réponse pour le sous-agent, ou la donne d'avance à un sous-agent neuf : plus de souplesse, mais une paraphrase peut transformer un « ok » en une décision que l'utilisateur n'a pas prise, et une étape relancée peut poser une autre question que l'ancienne réponse.
- L'enchaîneur lance l'amendement ou la clôture en relayant l'accord : moins d'arrêts, mais l'utilisateur donnerait son accord loin du diff qu'il engage.
- Réserver l'enchaîneur à un niveau de supervision (par exemple `minimal`) : il ne servirait plus à l'utilisateur qui veut tout décider sans taper de commande.

## Conséquences
- Supervision et enchaîneur sont deux axes indépendants, cumulables : l'enchaîneur en `full` épargne seulement les commandes ; en `minimal`, une fois ce niveau livré, il laisse à l'utilisateur le rôle de product owner.
- Chaque question coûte un aller-retour entre le sous-agent d'étape et la session principale ; une session qui ne peut pas reprendre ce sous-agent relance l'étape depuis le disque, qui repose la question.
- Un amendement, même mineur, interrompt l'enchaîneur jusqu'à ce que l'utilisateur le relance.
