# 0068. Dans un compagnon, la livraison d'un chantier est déclarée dans sa spec ou lue dans la PR du client, sans changer son statut

- Date : 2026-12-27
- Chantiers d'origine : FEAT-146
- Remplacée par : 0078
<!-- Champs facultatifs, une ligne chacun, sous Chantiers d'origine :
- Décision prise le : AAAA-MM-JJ (ADR de rattrapage seulement : date de la décision d'origine)
- Remplace : NNNN (numéro d'un ADR, jamais une règle sans ADR : celle-ci se cite dans le Contexte) -->
<!-- Pas de statut écrit : l'emplacement du fichier le dit (proposé dans adr/ du chantier, rejeté dans adr/rejected/,
accepté dans le dossier des ADR, remplacé dans son sous-dossier superseded/). La Date est celle de l'acceptation,
posée par l'acceptation. Moins de 1 500 mots, dans la langue du chantier. -->

## Contexte
<!-- Ce qui impose une décision : la contrainte, la règle antérieure remplacée si elle n'a pas d'ADR. -->
Dans un compagnon, `done` veut dire « clos par atelier », jamais « fusionné chez le client » (ADR 0017). Cet ADR a écarté un statut « livré » faute de source de vérité dans le compagnon, et son sens de `done` ne change pas. Mais l'utilisateur a besoin de savoir quels chantiers clos restent à faire fusionner, et une source existe : la PR du client, dont l'hébergeur donne l'état. Elle n'est pas toujours lisible (hébergeur, droits, réseau), et elle naît après la clôture.

L'ADR 0003 fait vivre l'état d'un chantier dans l'en-tête de sa spec. L'ADR 0021 interdit que ce qu'atelier propose au client cite atelier ou le chantier : la livraison ne peut donc pas être marquée dans la PR.

## Décision
<!-- Une décision, un compromis : un « et » qui joint deux décisions qu'on pourrait défaire séparément en fait deux ADR.
Formule la règle voulue en « doit / ne doit jamais ». Ce que le code n'applique pas encore n'en est pas retiré et n'est
pas écrit ici. -->
Dans un compagnon, la livraison d'un chantier qui a du code à fusionner chez le client doit être un fait distinct de son statut, connu par deux sources seulement :
- une date d'enregistrement de la livraison dans l'en-tête de sa spec, écrite par la seule CLI et sur l'accord de l'utilisateur ; elle fait foi ;
- à défaut, l'état « fusionnée », quelle que soit la branche cible, d'au moins une PR du client, lu chez l'hébergeur au moment de l'affichage : celle dont l'en-tête porte l'adresse, écrite elle aussi par la seule CLI, ou une PR qui contient le commit revu du chantier. Une PR retrouvée ne doit jamais compter sur le seul nom de sa branche. Cette lecture ne doit rien écrire, ni dans les documents ni chez le client.

L'état lu dans une PR est une observation, pas un état enregistré du chantier (ADR 0003). Le dépôt où la PR est cherchée doit être celui que désigne l'outil de l'hébergeur : une PR vit souvent dans le dépôt d'origine d'un fork, que la règle du remote (ADR 0028) ne désigne pas.

En compagnon, l'ADR 0041 continue de juger si un chantier est clos ; la date d'enregistrement de la livraison doit se lire dans la même version de la spec que ce statut.

Un chantier sans code à fusionner chez le client (SPIKE, EPIC sans branche d'intégration) doit compter comme livré dès `done`.

Une source illisible ne doit jamais bloquer une commande ni faire dire « livré » : le chantier reste « clos ». Une PR ouverte ou fermée après une première fusion ne doit jamais retirer la livraison. La livraison ne doit jamais changer le statut, ni conditionner la clôture ou la levée d'une dépendance, qui se jugent sur `done`.

Dans un projet sans compagnon, la livraison se lit dans la branche de référence (ADR 0041) et ne doit jamais être écrite dans la spec.

## Alternatives rejetées
<!-- Au moins deux options écartées, dont le statu quo, chacune avec sa raison.
Option : raison. -->
- Le statu quo, ne rien dire de la livraison : l'utilisateur ouvre chaque PR à la main pour savoir ce qui attend.
- Un statut `delivered` après `done` : il changerait le sens de « clos » dans toutes les commandes, pour une information qui n'existe qu'en compagnon.
- Écrire la livraison dès que la PR est lue fusionnée : consulter une page modifierait, commiterait et pousserait des documents sans que l'utilisateur l'ait demandé.
- Exiger de l'utilisateur l'adresse de chaque PR : un geste de plus que dans un projet, et un lien oublié rend la livraison invisible.
- Retrouver la PR par le nom de la branche : une branche longue ou partagée porte aussi des PR sans le code du chantier, qui passerait pour livré sans aucun signal.
- Ne juger que la PR la plus récente : une PR complémentaire ferait repasser un chantier livré à « clos ».
- Lire la PR sans jamais rien écrire : aucune réponse hors ligne ou quand l'hébergeur n'est pas lisible, et un nombre de lectures qui grandit avec l'historique.
- Lever les dépendances à la livraison : un chantier attendrait le rythme de l'équipe du client (ADR 0017).
- Un registre des livraisons hors des specs, dans une branche ou une base : un second endroit pour l'état d'un chantier, que l'ADR 0003 exclut.

## Conséquences
<!-- Ce que la règle implique, avec au moins une conséquence négative acceptée.
Aucun contenu de chantier : ni écart du code, ni plan d'action, ni correction ; ces suites vont dans le bilan du chantier. -->
- Les chantiers clos que le client n'a pas fusionnés se voient, quel que soit son hébergeur.
- Coût : tant que la livraison n'est pas écrite, l'affichage dépend du réseau ; un même chantier peut paraître « livré » puis « clos » hors ligne.
- Quand la PR est lisible, aucun geste de plus qu'en projet n'est nécessaire pour voir « livré », quel que soit le nombre de chantiers sur une branche.
- Coût : du code fusionné dans une branche intermédiaire du client se lit « livré » sans être dans sa branche principale.
- Coût : un code retiré ensuite par le client reste « livré ».
- Coût : une branche réécrite après la revue rend la PR introuvable ; son adresse ou une déclaration à la main la remplace.
- Coût : une PR complémentaire oubliée ne se voit pas, comme dans un projet.
- Coût : chez un hébergeur qu'atelier ne sait pas lire, rien n'est détecté ; la livraison dépend de ce que l'utilisateur déclare, et rien ne la vérifie.
- La livraison d'un chantier ne prouve pas le contenu de sa branche : l'ADR 0029 s'applique toujours.
- Une dépendance levée peut ne pas être fusionnée chez le client : l'ordre des fusions reste à vérifier par l'utilisateur.
