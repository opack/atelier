# 0046. L'autopilot et ses sous-agents d'étape ne répondent jamais à la place de l'utilisateur et ne lancent aucune commande qui lui est réservée

- Date :
- Chantiers d'origine : FEAT-79
<!-- Champs facultatifs, une ligne chacun, sous Chantiers d'origine :
- Décision prise le : AAAA-MM-JJ (ADR de rattrapage seulement : date de la décision d'origine)
- Remplace : NNNN (numéro d'un ADR, jamais une règle sans ADR : celle-ci se cite dans le Contexte) -->
<!-- Pas de statut écrit : l'emplacement du fichier le dit (proposé dans adr/ du chantier, rejeté dans adr/rejected/,
accepté dans le dossier des ADR, remplacé dans son sous-dossier superseded/). La Date est celle de l'acceptation,
posée par l'acceptation. Moins de 1 500 mots, dans la langue du projet. -->

## Contexte
<!-- Ce qui impose une décision : la contrainte, la règle antérieure remplacée si elle n'a pas d'ADR. -->
`/atelier:autopilot` (FEAT-79) fait exécuter chaque étape par un sous-agent d'étape neuf ; or un sous-agent ne peut pas interroger l'utilisateur. La tentation est de laisser le sous-agent, ou l'autopilot, trancher une question pour éviter un aller-retour. La supervision (ADR 0019) fixe quelles questions reviennent à l'utilisateur ; l'ADR 0013 lui réserve la signature, le verdict et l'acceptation d'un ADR, et l'ADR 0012 exige son nouvel accord pour un amendement. Reste à fixer ce que peut faire celui qui relance à sa place.

## Décision
- L'autopilot ne doit jamais répondre à la place de l'utilisateur : toute sollicitation qu'une skill d'étape lui adresse, au niveau de supervision effectif, doit lui parvenir telle quelle (options, recommandation, conséquences). Un sous-agent d'étape ne doit trancher aucune sollicitation : il la rend.
- La réponse de l'utilisateur doit être relayée mot pour mot à l'étape qui l'attend, sauf si elle demande une pause ou une commande réservée : l'autopilot s'arrête alors sans la relayer.
- L'autopilot ne doit jamais lancer une commande réservée à l'utilisateur (signature, amendement, acceptation d'un ADR, clôture, revue du chantier) : il s'arrête et la lui indique.

## Alternatives rejetées
- Le sous-agent d'étape tranche en suivant sa recommandation : un aller-retour de moins, mais la supervision ne décide plus de rien ; c'est `minimal` imposé à tous les niveaux, sans dossier de décisions.
- L'autopilot reformule la réponse pour le sous-agent : plus de souplesse, mais une paraphrase peut transformer un « ok » en une décision que l'utilisateur n'a pas prise.
- L'autopilot lance l'amendement ou la revue du chantier en relayant l'accord : moins d'arrêts, mais un accord réservé passerait par un relais, ce que les ADR 0012 et 0013 excluent.

## Conséquences
- Supervision et autopilot sont deux réglages indépendants, cumulables : l'autopilot en `full` épargne seulement les commandes, en `minimal` il laisse à l'utilisateur le seul rôle de product owner.
- Chaque question coûte un aller-retour entre le sous-agent d'étape et la session principale ; une session qui ne peut pas reprendre ce sous-agent relance l'étape depuis le disque, qui repose la question.
- Un amendement, même mineur, interrompt l'autopilot jusqu'à ce que l'utilisateur le relance.
