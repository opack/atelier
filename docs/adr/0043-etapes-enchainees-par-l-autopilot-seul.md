# 0043. Une commande d'étape n'enchaîne jamais la suivante : seul l'autopilot enchaîne

- Date : 2026-12-10
- Chantiers d'origine : FEAT-79
<!-- Champs facultatifs, une ligne chacun, sous Chantiers d'origine :
- Décision prise le : AAAA-MM-JJ (ADR de rattrapage seulement : date de la décision d'origine)
- Remplace : NNNN (numéro d'un ADR, jamais une règle sans ADR : celle-ci se cite dans le Contexte) -->
<!-- Pas de statut écrit : l'emplacement du fichier le dit (proposé dans adr/ du chantier, rejeté dans adr/rejected/,
accepté dans le dossier des ADR, remplacé dans son sous-dossier superseded/). La Date est celle de l'acceptation,
posée par l'acceptation. Moins de 1 500 mots, dans la langue du projet. -->

## Contexte
<!-- Ce qui impose une décision : la contrainte, la règle antérieure remplacée si elle n'a pas d'ADR. -->
Avant FEAT-79, l'utilisateur lançait chaque commande d'étape (`plan`, `write-tests`, `build`, `review`) à la main. FEAT-79 ajoute `/atelier:autopilot`, qui enchaîne ces étapes à sa place en demandant chacune à la CLI, qui s'arrête aux moments réservés à l'utilisateur (ADR 0026). Une tentation naît de là : faire enchaîner l'étape suivante par chaque skill, ou par l'agent sur un « continue », pour qu'aucune commande ne soit plus à taper, même sans l'autopilot ; les arrêts de la CLI seraient alors sautés.

## Décision
- Une commande d'étape est une commande que la CLI peut désigner à l'enchaîneur (aujourd'hui `plan`, `write-tests`, `build`, `review`).
- Une commande d'étape, lancée à la main ou par un sous-agent d'étape, doit faire son étape et s'arrêter en indiquant la prochaine commande du chantier, telle que la CLI la donne ; elle ne doit jamais la lancer. Lancer une autre skill d'étape pour traiter un point de sa propre étape (rouvrir les tests depuis `build`, faire corriger un point de revue par `build` ou `write-tests` depuis `review`) n'est pas enchaîner : l'étape en cours n'est pas finie.
- Seul un enchaîneur lancé par l'utilisateur, qui demande chaque étape à la CLI (aujourd'hui `/atelier:autopilot`), doit enchaîner les étapes. Il ne doit être lancé que par l'utilisateur, jamais par une skill ni un agent.
- Une étape suivante que l'utilisateur demande explicitement est lancée comme une commande d'étape à la main ; une demande d'enchaîner plusieurs étapes doit se traiter en proposant l'enchaîneur, jamais en enchaînant soi-même.

## Alternatives rejetées
- Statu quo, aucune commande ne relance : l'utilisateur reste l'aiguilleur de chaque étape, une vingtaine de commandes pour un chantier de cinq tranches, alors que la plupart ne lui posent aucune question.
- Chaque skill d'étape enchaîne la suivante : plus besoin d'enchaîneur, mais l'utilisateur ne peut plus mener une étape seule ni s'arrêter entre deux, et la règle d'arrêt se disperse dans chaque skill au lieu d'une seule commande de la CLI.
- Un enchaînement à la demande par commande (`/atelier:build --continue`, ou un réglage du projet) : il disperse aussi la règle d'arrêt, et double l'enchaîneur.

## Conséquences
- L'utilisateur choisit, à chaque lancement, entre une étape à la main et l'enchaînement.
- Toute nouvelle commande d'étape doit suivre cette règle et, menée par un sous-agent d'étape, celle de l'ADR 0046, pour rester pilotable par l'enchaîneur.
- Sans l'enchaîneur, l'utilisateur tape toujours une commande par étape, même quand l'étape ne lui a rien demandé ; un « continue » ne fait avancer que d'une étape.
