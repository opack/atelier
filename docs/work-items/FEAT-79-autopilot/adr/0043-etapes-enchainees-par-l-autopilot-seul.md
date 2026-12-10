# 0043. Seul l'autopilot enchaîne les étapes, et il relance sans jamais répondre à la place de l'utilisateur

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
Jusqu'à EPIC-68, l'utilisateur lançait chaque commande d'étape (`plan`, `write-tests`, `build`, `review`) à la main, et chaque skill d'étape lui posait ses questions directement. FEAT-79 ajoute `/atelier:autopilot`, qui enchaîne ces étapes à sa place, chacune exécutée par un sous-agent d'étape neuf ; or un sous-agent ne peut pas interroger l'utilisateur. Deux tentations naissent de là : faire enchaîner l'étape suivante par chaque skill (plus de commande à taper, même sans l'autopilot), et laisser le sous-agent d'étape, ou l'autopilot, trancher une question pour éviter un aller-retour. La supervision (ADR 0019) fixe déjà quelles questions reviennent à l'utilisateur ; il faut fixer qui relance, et qui répond.

## Décision
- Une commande d'étape lancée à la main doit faire son étape et s'arrêter en indiquant la suivante ; elle ne doit jamais enchaîner la suivante. Seul `/atelier:autopilot`, lancé par l'utilisateur, enchaîne les étapes.
- L'autopilot ne doit jamais répondre à la place de l'utilisateur : toute sollicitation qu'une skill d'étape adresse à l'utilisateur, au niveau de supervision effectif, doit lui parvenir telle quelle (options, recommandation, conséquences), et sa réponse doit être relayée mot pour mot à l'étape qui l'attend. Un sous-agent d'étape ne doit trancher aucune sollicitation : il la rend.
- L'autopilot ne doit jamais lancer une commande réservée à l'utilisateur (signature, amendement, acceptation d'un ADR, clôture, revue du chantier) : il s'arrête et la lui indique.

## Alternatives rejetées
- Statu quo, aucune commande ne relance : l'utilisateur reste l'aiguilleur de chaque étape, une vingtaine de commandes pour un chantier de cinq tranches, alors que la plupart ne lui posent aucune question.
- Chaque skill d'étape enchaîne la suivante : plus besoin d'autopilot, mais l'utilisateur ne peut plus mener une étape seule ni s'arrêter entre deux, et la règle d'arrêt se disperse dans chaque skill au lieu d'une seule commande.
- Le sous-agent d'étape tranche lui-même en suivant sa recommandation : un aller-retour de moins, mais la supervision ne décide plus de rien ; c'est `minimal` imposé à tous les niveaux, sans dossier de décisions.

## Conséquences
- Supervision et autopilot sont deux réglages indépendants, cumulables : l'autopilot en `full` épargne seulement les commandes, en `minimal` il laisse à l'utilisateur le seul rôle de product owner.
- Chaque question coûte un aller-retour entre le sous-agent d'étape et la session principale, et une session qui ne peut pas reprendre ce sous-agent relance l'étape depuis le disque, qui repose la question.
- Toute nouvelle skill d'étape doit suivre le contrat de fin d'étape et rendre ses sollicitations, pour rester pilotable.
