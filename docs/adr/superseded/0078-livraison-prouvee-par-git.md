# 0078. Dans un compagnon, la livraison d’un chantier se prouve par git ou se déclare dans sa spec, sans changer son statut

- Date : 2026-12-28
- Chantiers d'origine : FEAT-146
- Remplace : 0068
- Remplacée par : 0089
<!-- Champs facultatifs, une ligne chacun, sous Chantiers d'origine :
- Décision prise le : AAAA-MM-JJ (ADR de rattrapage seulement : date de la décision d'origine)
- Remplace : NNNN (numéro d'un ADR, jamais une règle sans ADR : celle-ci se cite dans le Contexte) -->
<!-- Pas de statut écrit : l'emplacement du fichier le dit (proposé dans adr/ du chantier, rejeté dans adr/rejected/,
accepté dans le dossier des ADR, remplacé dans son sous-dossier superseded/). La Date est celle de l'acceptation,
posée par l'acceptation. Moins de 1 500 mots, dans la langue du chantier. -->

## Contexte
<!-- Ce qui impose une décision : la contrainte, la règle antérieure remplacée si elle n'a pas d'ADR. -->
Dans un compagnon, `done` veut dire « clos par atelier », jamais « fusionné chez le client » (ADR 0017), et l'utilisateur a besoin de savoir quels chantiers clos restent à faire fusionner. L'ADR 0068 lisait la réponse dans la PR du client. Cette source dépend d'un hébergeur, d'un outil installé et connecté, et de droits : ailleurs, ou dans une session cloud, elle ne répond jamais.

Le dépôt du client répond à la même question sans dépendre de l'hébergeur : son code contient, ou non, celui du chantier. L'historique n'y suffit pas, parce qu'une fusion par squash ou par rebase ne garde pas les commits de la branche ; le contenu, si.

L'ADR 0003 fait vivre l'état d'un chantier dans l'en-tête de sa spec. L'ADR 0021 interdit que ce qu'atelier propose au client cite atelier ou le chantier : la livraison ne peut pas être marquée chez lui.

## Décision
<!-- Une décision, un compromis : un « et » qui joint deux décisions qu'on pourrait défaire séparément en fait deux ADR.
Formule la règle voulue en « doit / ne doit jamais ». Ce que le code n'applique pas encore n'en est pas retiré et n'est
pas écrit ici. -->
Dans un compagnon, la livraison d'un chantier qui a du code à fusionner chez le client doit être un fait distinct de son statut, connu par deux sources seulement :
- une date d'enregistrement de la livraison dans l'en-tête de sa spec, écrite par la seule CLI et sur l'accord de l'utilisateur ; elle fait foi ;
- à défaut, une preuve tirée du dépôt du client par git seul : fusionner le commit revu du chantier dans la branche de référence du projet n'en changerait pas le contenu, dans son état présent ou dans un de ses états passés que le commit revu ne contient pas déjà.

Cette preuve doit porter sur le contenu de tout le code revu, jamais sur le nom d'une branche, le message d'un commit ou l'état d'une PR. La branche de référence du projet est sa branche par défaut, désignée par l'ADR 0028, à ne pas confondre avec celle du compagnon (ADR 0041). La recherche de la preuve ne doit rien écrire dans les documents, ni créer ou déplacer une référence, ni toucher aux fichiers du client ; elle peut récupérer du remote le commit revu qui lui manque, jamais approfondir un clone superficiel. Son résultat est une observation, pas un état enregistré du chantier (ADR 0003). Elle doit suivre la règle de coût de l'ADR 0041 : le nombre d'appels git ne dépend pas du nombre de chantiers.

L'absence de preuve ne doit jamais être présentée comme une preuve de non-livraison, et une preuve impossible à chercher doit se distinguer d'une preuve cherchée et non trouvée. Aucune des deux ne doit bloquer une commande ni faire dire « livré » : le chantier reste « clos ».

En compagnon, l'ADR 0041 continue de juger si un chantier est clos ; la date d'enregistrement de la livraison doit se lire dans la même version de la spec que ce statut.

Un chantier sans code à fusionner chez le client (SPIKE, EPIC sans branche d'intégration) doit compter comme livré dès `done`. La livraison ne doit jamais changer le statut, ni conditionner la clôture ou la levée d'une dépendance, qui se jugent sur `done`.

Dans un projet sans compagnon, la livraison se lit dans la branche de référence (ADR 0041) et ne doit jamais être écrite dans la spec.

## Alternatives rejetées
<!-- Au moins deux options écartées, dont le statu quo, chacune avec sa raison.
Option : raison. -->
- Le statu quo, lire l'état de la PR du client (ADR 0068) : la réponse dépend de l'hébergeur, d'un outil et d'une connexion, et manque partout ailleurs.
- Git d'abord, la PR en complément : deux sources à maintenir, avec un outil, des délais et des erreurs de plus, pour des cas qu'une déclaration règle une fois pour toutes.
- Une commande réglable par projet, où l'on insère le commit : chaque outil rend un format et des mots différents, à traduire par l'utilisateur, et l'outil reste à installer.
- Chercher le commit revu dans l'historique de la branche de référence : il n'y figure jamais après un squash ou un rebase.
- Comparer les fichiers du chantier à l'état présent de la branche de référence : une retouche ultérieure du client ferait repasser un chantier livré à « clos ».
- Accepter une fusion dans toute branche ou tout dépôt du client, comme l'ADR 0068 : il faudrait deviner lesquels comptent, alors que la branche par défaut suit la même règle qu'en projet (ADR 0028, ADR 0041).
- Accepter tout état passé de la branche de référence, même contenu dans le commit revu : un chantier qui refait un code annulé passerait pour livré avant sa fusion.
- Un statut `delivered` après `done` : il changerait le sens de « clos » dans toutes les commandes, pour une information qui n'existe qu'en compagnon.
- Écrire la livraison dès qu'elle est prouvée : consulter une page modifierait, commiterait et pousserait des documents sans que l'utilisateur l'ait demandé.
- Lever les dépendances à la livraison : un chantier attendrait le rythme de l'équipe du client (ADR 0017).
- Un registre des livraisons hors des specs, dans une branche ou une base : un second endroit pour l'état d'un chantier, que l'ADR 0003 exclut.

## Conséquences
<!-- Ce que la règle implique, avec au moins une conséquence négative acceptée.
Aucun contenu de chantier : ni écart du code, ni plan d'action, ni correction ; ces suites vont dans le bilan du chantier. -->
- La même règle vaut chez tout hébergeur, sans réglage ni outil de plus que git ; elle répond tant que l'historique est complet et que le commit revu est présent ou rendu par le remote.
- Aucun geste de plus qu'en projet n'est nécessaire dans le cas courant.
- Coût : un code modifié entre la revue et la fusion n'est pas reconnu ; le chantier livré reste « clos » jusqu'à ce que l'utilisateur le déclare.
- Coût : sur une branche partagée, un chantier n'est prouvé que si le code de ceux qui le précèdent y est livré aussi, sans retouche sur les mêmes lignes.
- Coût : une déclaration fait foi sans que rien ne la vérifie ; faite par erreur, elle masque un chantier jamais fusionné.
- Coût : rien ne distingue une PR ouverte, une PR fermée sans fusion et une PR jamais créée.
- Coût : un code fusionné dans une branche intermédiaire du client, ou dans le dépôt d'origine d'un fork qui n'est pas le remote retenu, n'est pas prouvé tant qu'il n'atteint pas la branche de référence.
- Coût : dans un clone superficiel, fréquent dans une session cloud, un chantier ancien n'est pas vérifiable ; il ne l'est plus nulle part si le remote ne rend plus son commit revu, et seule la déclaration reste.
- Coût : un code retiré ensuite par le client reste « livré ».
- Coût : la recherche grandit avec le nombre de chantiers clos et pas enregistrés ; enregistrer les livraisons la borne.
- La livraison d'un chantier ne prouve pas ce que sa branche porte en plus : l'ADR 0029 s'applique toujours.
- Une dépendance levée peut ne pas être fusionnée chez le client : l'ordre des fusions reste à vérifier par l'utilisateur.
