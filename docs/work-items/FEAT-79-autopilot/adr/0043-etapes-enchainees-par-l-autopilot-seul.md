# 0043. Une commande d'étape n'enchaîne jamais la suivante : seul l'autopilot enchaîne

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
Jusqu'à EPIC-68, l'utilisateur lançait chaque commande d'étape (`plan`, `write-tests`, `build`, `review`) à la main. FEAT-79 ajoute `/atelier:autopilot`, qui enchaîne ces étapes à sa place. Une tentation naît de là : faire enchaîner l'étape suivante par chaque skill, pour qu'aucune commande ne soit plus à taper, même sans l'autopilot.

## Décision
- Une commande d'étape lancée à la main doit faire son étape et s'arrêter en indiquant la prochaine commande du chantier ; elle ne doit jamais la lancer. Seul `/atelier:autopilot`, lancé par l'utilisateur, enchaîne les étapes.
- Lancer une autre skill d'étape pour traiter un point de sa propre étape (rouvrir les tests depuis `build`, faire corriger un point de revue par `build` ou `write-tests` depuis `review`) n'est pas enchaîner : l'étape en cours n'est pas finie.

## Alternatives rejetées
- Statu quo, aucune commande ne relance : l'utilisateur reste l'aiguilleur de chaque étape, une vingtaine de commandes pour un chantier de cinq tranches, alors que la plupart ne lui posent aucune question.
- Chaque skill d'étape enchaîne la suivante : plus besoin d'autopilot, mais l'utilisateur ne peut plus mener une étape seule ni s'arrêter entre deux, et la règle d'arrêt se disperse dans chaque skill au lieu d'une seule commande de la CLI.

## Conséquences
- L'utilisateur choisit, à chaque lancement, entre une étape à la main et l'enchaînement par l'autopilot.
- Toute nouvelle skill d'étape doit suivre le contrat de fin d'étape pour rester pilotable par l'autopilot.
- Sans l'autopilot, l'utilisateur tape toujours une commande par étape, même quand l'étape ne lui a rien demandé.
