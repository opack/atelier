# 0048. Invoquée par l’enchaîneur dans sa session, une commande d’étape pose ses sollicitations et lui rend la main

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
L'ADR 0043 connaît deux façons de mener une commande d'étape : à la main, ou par un sous-agent d'étape (`step-runner`), qui suit alors l'ADR 0046. Quand Claude Code coupe l'imbrication des sous-agents (`CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH` inférieur à 2, cas des sessions cloud), un sous-agent d'étape ne peut plus lancer les sous-agents de l'étape. FEAT-79 y fait mener l'étape par l'enchaîneur lui-même, dans la session principale (mode direct). Ce troisième cas n'est ni l'un ni l'autre : la commande peut parler à l'utilisateur, comme à la main, mais elle ne doit pas lancer l'étape suivante, même à sa demande, ce que la commande lancée à la main peut faire. Sans règle commune, chaque commande d'étape dit seule, dans sa « Fin d'étape », ce qu'elle fait dans ce cas, et une commande nouvelle peut l'oublier.

## Décision
<!-- Une décision, un compromis : un « et » qui joint deux décisions qu'on pourrait défaire séparément en fait deux ADR.
Formule la règle voulue en « doit / ne doit jamais ». Ce que le code n'applique pas encore n'en est pas retiré et n'est
pas écrit ici. -->
- Une commande d'étape invoquée par l'enchaîneur dans sa propre session doit poser elle-même ses sollicitations à l'utilisateur, en entier (options, recommandation, conséquence de chacune), comme l'exige l'ADR 0046.
- Elle ne doit jamais lancer l'étape suivante, même si l'utilisateur la demande dans une réponse, ni une commande qui exige l'accord direct de l'utilisateur (amendement, signature, clôture, acceptation d'un ADR) : elle indique la commande et rend la main.
- Son étape finie, ou arrêtée, elle doit rendre la main à l'enchaîneur, qui demande la suite à la CLI.

## Alternatives rejetées
<!-- Au moins deux options écartées, dont le statu quo, chacune avec sa raison.
Option : raison. -->
- Statu quo, rien au-delà de l'ADR 0043 (le mode direct vu comme une commande lancée à la main) : la commande lancée à la main peut lancer l'étape suivante à la demande de l'utilisateur, ce qui contournerait les arrêts de la CLI ; et la règle ne vit que recopiée dans chaque skill.
- Refuser l'enchaîneur quand l'imbrication est coupée : il deviendrait inutilisable dans les sessions cloud, l'usage principal.
- Faire relayer les sollicitations par l'enchaîneur, comme avec un sous-agent d'étape : sans sous-agent à reprendre, le relais ne ferait que reformuler la question, au risque de la tronquer, ce que l'ADR 0046 interdit.

## Conséquences
<!-- Ce que la règle implique, avec au moins une conséquence négative acceptée.
Aucun contenu de chantier : ni écart du code, ni plan d'action, ni correction ; ces suites vont dans le bilan du chantier. -->
- Toute nouvelle commande d'étape doit tenir trois cas : à la main, menée par un sous-agent d'étape (ADR 0046), invoquée par l'enchaîneur dans sa session (cet ADR).
- L'étape menée dans la session principale n'a pas de contexte neuf : la session se remplit plus vite qu'avec un sous-agent d'étape. Accepté pour garder l'enchaîneur utilisable quand l'imbrication est coupée.
