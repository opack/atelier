# 0048. Une commande d'étape menée dans la session de l'enchaîneur se conduit comme à la main, sans jamais enchaîner

- Date : 2026-12-14
- Chantiers d'origine : FEAT-79
<!-- Champs facultatifs, une ligne chacun, sous Chantiers d'origine :
- Décision prise le : AAAA-MM-JJ (ADR de rattrapage seulement : date de la décision d'origine)
- Remplace : NNNN (numéro d'un ADR, jamais une règle sans ADR : celle-ci se cite dans le Contexte) -->
<!-- Pas de statut écrit : l'emplacement du fichier le dit (proposé dans adr/ du chantier, rejeté dans adr/rejected/,
accepté dans le dossier des ADR, remplacé dans son sous-dossier superseded/). La Date est celle de l'acceptation,
posée par l'acceptation. Moins de 1 500 mots, dans la langue du projet. -->

## Contexte
<!-- Ce qui impose une décision : la contrainte, la règle antérieure remplacée si elle n'a pas d'ADR. -->
L'ADR 0043 connaît deux façons de mener une commande d'étape : à la main, ou par un sous-agent d'étape (`step-runner`), qui suit alors l'ADR 0046. Quand Claude Code coupe l'imbrication des sous-agents (cas des sessions cloud), un sous-agent d'étape ne peut plus lancer les sous-agents de l'étape. FEAT-79 y fait mener l'étape par l'enchaîneur lui-même, dans la session principale (mode direct, décidé dans le chantier). Ce troisième cas n'est ni l'un ni l'autre : la commande peut parler à l'utilisateur, comme à la main, mais la dernière règle de l'ADR 0043, qui lance l'étape suivante que l'utilisateur demande explicitement, ferait enchaîner la commande elle-même, hors de la CLI. Sans règle commune, chaque commande d'étape dit seule, dans sa « Fin d'étape », ce qu'elle fait dans ce cas, et une commande nouvelle peut l'oublier.

## Décision
<!-- Une décision, un compromis : un « et » qui joint deux décisions qu'on pourrait défaire séparément en fait deux ADR.
Formule la règle voulue en « doit / ne doit jamais ». Ce que le code n'applique pas encore n'en est pas retiré et n'est
pas écrit ici. -->
- Invoquée par l'enchaîneur dans sa propre session, une commande d'étape doit se conduire comme lancée à la main (elle pose elle-même ses sollicitations, au niveau de supervision effectif, en entier : ADR 0046), sauf qu'elle ne doit jamais lancer l'étape suivante, même demandée explicitement par l'utilisateur, ni une commande qui exige son accord direct (amendement, signature, clôture, acceptation d'un ADR) : elle indique la commande et rend la main à l'enchaîneur.
- Ce cas précise la dernière règle de l'ADR 0043 : l'étape suivante demandée est servie par l'enchaîneur, qui demande la suite à la CLI et ne lance que l'étape qu'elle désigne ; si la CLI s'arrête ou en désigne une autre que celle demandée, il s'arrête et l'indique. Traiter un point de sa propre étape par une autre commande d'étape reste permis (ADR 0043) ; celle-ci suit la même règle et rend la main à la commande qui l'a lancée.
- Son étape finie, la commande rend la main et l'enchaîneur demande la suite à la CLI. Arrêtée, ou sur une pause ou une commande à accord direct demandées dans une réponse, elle rend la main et l'enchaîneur doit s'arrêter en indiquant la commande, sans rien relancer (ADR 0046).

## Alternatives rejetées
<!-- Au moins deux options écartées, dont le statu quo, chacune avec sa raison.
Option : raison. -->
- Statu quo, la commande suit à l'identique le contrat de la main, suite comprise : elle lancerait l'étape suivante à la demande de l'utilisateur, sans passer par la CLI, et sauterait ses arrêts ; et la règle ne vivrait que recopiée dans chaque skill.
- Faire relayer les sollicitations par l'enchaîneur, comme avec un sous-agent d'étape : sans sous-agent à reprendre, le relais ne ferait que reformuler la question, au risque de la tronquer, ce que l'ADR 0046 interdit.
- Refuser l'enchaîneur quand l'imbrication est coupée, pour n'avoir que deux cas : il deviendrait inutilisable dans les sessions cloud, l'usage principal.

## Conséquences
<!-- Ce que la règle implique, avec au moins une conséquence négative acceptée.
Aucun contenu de chantier : ni écart du code, ni plan d'action, ni correction ; ces suites vont dans le bilan du chantier. -->
- Toute nouvelle commande d'étape doit tenir trois cas : à la main, menée par un sous-agent d'étape (ADR 0046), invoquée par l'enchaîneur dans sa session (cet ADR).
- La commande ne sait qu'elle est invoquée par l'enchaîneur que par la conversation : aucun signal de la CLI ne le lui dit, et le modèle peut s'y tromper.
- Une étape suivante demandée explicitement n'est plus servie directement : elle passe par la CLI et peut se heurter à un arrêt que l'utilisateur n'attendait pas.
- Hérité du mode direct, non de cette règle : l'étape menée dans la session principale n'a pas de contexte neuf, et la session se remplit plus vite qu'avec un sous-agent d'étape.
