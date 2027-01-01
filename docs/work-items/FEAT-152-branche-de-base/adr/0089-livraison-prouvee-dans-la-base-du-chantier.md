# 0089. Dans un compagnon, la livraison d’un chantier se prouve par git dans sa branche de livraison, ou se déclare dans sa spec, sans changer son statut

- Date :
- Chantiers d'origine : FEAT-152
- Remplace : 0078

## Contexte
Dans un compagnon, `done` veut dire « clos par atelier », jamais « fusionné chez le client » (ADR 0017), et l'utilisateur a besoin de savoir quels chantiers clos restent à faire fusionner. L'ADR 0078 tire la réponse du dépôt du client, par git seul : son code contient, ou non, celui du chantier. L'historique n'y suffit pas, parce qu'une fusion par squash ou par rebase ne garde pas les commits de la branche ; le contenu, si.

L'ADR 0078 cherche cette preuve dans une seule branche, la branche par défaut du client. Un projet peut désormais déclarer sa base, et un chantier la sienne (ADR 0083). Cherché dans la branche par défaut, un correctif fusionné dans `release/1.x` resterait à livrer, et un code arrivé dans la mauvaise branche passerait pour livré. Cet ADR reprend les autres règles du 0078 ; les renvois au 0078 dans les ADR en vigueur valent pour celui-ci.

L'ADR 0003 fait vivre l'état d'un chantier dans l'en-tête de sa spec. L'ADR 0021 interdit que ce qu'atelier propose au client cite atelier ou le chantier : la livraison ne peut pas être marquée chez lui.

## Décision
Dans un compagnon, la livraison d'un chantier qui a du code à fusionner chez le client doit être un fait distinct de son statut, connu par deux sources seulement :
- une date d'enregistrement de la livraison dans l'en-tête de sa spec, écrite par la seule CLI et sur l'accord de l'utilisateur ; elle fait foi, même quand la base du chantier a disparu ;
- à défaut, une preuve tirée du dépôt du client par git seul : fusionner le commit revu du chantier dans sa branche de livraison n'en changerait pas le contenu, dans son état présent ou dans un de ses états passés que le commit revu ne contient pas déjà.

La branche de livraison est celle que définit l'ADR 0083, lue dans le dépôt du client selon l'ADR 0081, à ne pas confondre avec la branche courante du compagnon, où se juge si le chantier est clos. L'enfant d'un EPIC livré d'un bloc ne doit être prouvé que dans la branche de livraison de cet EPIC (ADR 0082), jamais dans la branche d'un EPIC. En compagnon, l'ADR 0083 continue de juger si un chantier est clos, ce qu'il y appelle livraison ; la livraison chez le client, date enregistrée comprise, suit cet ADR.

Quand la branche de livraison est introuvable, la preuve ne doit jamais se chercher dans une autre : la livraison est non vérifiable, et le chantier doit rester en attente de livraison jusqu'à ce que l'utilisateur la déclare. La cause doit dire ce qui manque :
- une base déclarée introuvable, ou cachée par un EPIC illisible, a sa propre cause, que la page montre ; dans le terminal, seule la base du projet doit être signalée, une fois, avec sa clé et sa valeur, jamais la base déclarée par un chantier clos ;
- une branche par défaut inconnue est une autre cause, signalée dans le terminal.

Cette preuve doit porter sur le contenu de tout le code revu, jamais sur le nom d'une branche, le message d'un commit ou l'état d'une PR. Sa recherche ne doit rien écrire dans les documents, ni créer ou déplacer une référence, ni toucher aux fichiers du client ; elle peut récupérer du remote le commit revu qui lui manque, jamais approfondir un clone superficiel. Son résultat est une observation, pas un état enregistré du chantier (ADR 0003). Elle doit suivre la règle de coût de l'ADR 0083 : le nombre d'appels git dépend du nombre de bases distinctes, jamais du nombre de chantiers.

L'absence de preuve ne doit jamais être présentée comme une preuve de non-livraison, et une preuve impossible à chercher doit se distinguer d'une preuve cherchée et non trouvée. Aucune des deux ne doit bloquer une commande ni faire dire « livré » : le chantier reste « clos ».

La date d'enregistrement de la livraison doit se lire dans la même version de la spec que le statut du chantier (ADR 0083).

Un chantier sans code à fusionner chez le client (SPIKE, EPIC livré lot par lot) doit compter comme livré dès `done`. La livraison ne doit jamais changer le statut, ni conditionner la clôture ou la levée d'une dépendance, qui se jugent sur `done`.

Dans un projet sans compagnon, la livraison se lit dans la branche de livraison du chantier (ADR 0083) et ne doit jamais être écrite dans la spec.

## Alternatives rejetées
- Le statu quo, la seule branche par défaut du client (ADR 0078) : un correctif de version resterait à livrer jusqu'à son report, et un code présent dans la branche par défaut seulement ferait dire livré un chantier attendu ailleurs.
- Accepter une fusion dans toute branche du client : il faudrait deviner lesquelles comptent, alors que le chantier ou le projet déclare la sienne.
- Replier sur la branche par défaut quand la base a disparu : la livraison serait jugée, en silence, dans une branche qui n'est pas la sienne.
- Sortir des livraisons en attente un chantier clos dont la base a disparu : un chantier jamais fusionné serait oublié, alors qu'une déclaration règle le cas.
- Signaler dans le terminal la base disparue d'un chantier clos : supprimer une branche de version est normal, et l'avertissement reviendrait à chaque lancement.
- Confondre cette cause avec une branche de référence inconnue : le message serait faux, et demanderait un réglage inutile.
- Prouver l'enfant d'un EPIC livré d'un bloc dans la branche de l'EPIC : le projet annoncerait livré ce qui n'a pas rejoint sa base.
- Lire l'état de la PR du client : la réponse dépend de l'hébergeur, d'un outil et d'une connexion, et manque partout ailleurs (ADR 0079).
- Une commande réglable par projet, où l'on insère le commit : chaque outil rend un format et des mots différents, à traduire par l'utilisateur.
- Chercher le commit revu dans l'historique de la branche : il n'y figure jamais après un squash ou un rebase.
- Comparer les fichiers du chantier au seul état présent de la branche : une retouche ultérieure du client ferait repasser un chantier livré à « clos ».
- Accepter tout état passé de la branche, même contenu dans le commit revu : un chantier qui refait un code annulé passerait pour livré avant sa fusion.
- Un statut `delivered` après `done` : il changerait le sens de « clos » dans toutes les commandes, pour une information qui n'existe qu'en compagnon.
- Écrire la livraison dès qu'elle est prouvée : consulter une page modifierait, commiterait et pousserait des documents sans que l'utilisateur l'ait demandé.
- Lever les dépendances à la livraison : un chantier attendrait le rythme de l'équipe du client (ADR 0017).
- Un registre des livraisons hors des specs : un second endroit pour l'état d'un chantier, que l'ADR 0003 exclut.

## Conséquences
- La même règle vaut chez tout hébergeur, sans outil de plus que git ; elle répond tant que l'historique est complet et que le commit revu est présent ou rendu par le remote.
- Coût : un chantier clos dont la base est supprimée avant que sa livraison soit enregistrée redevient en attente, même si elle avait été prouvée ; il faut la déclarer. Enregistrer les livraisons avant de supprimer une branche de version l'évite.
- Coût : un chantier dont la base déclarée est fausse reste « clos » même fusionné ailleurs, jusqu'à ce que l'utilisateur le déclare.
- Coût : un code modifié entre la revue et la fusion n'est pas reconnu ; le chantier livré reste « clos » jusqu'à ce que l'utilisateur le déclare.
- Coût : sur une branche partagée, un chantier n'est prouvé que si le code de ceux qui le précèdent y est livré aussi, sans retouche sur les mêmes lignes.
- Coût : une déclaration fait foi sans que rien ne la vérifie ; faite par erreur, elle masque un chantier jamais fusionné.
- Coût : rien ne distingue une PR ouverte, une PR fermée sans fusion et une PR jamais créée.
- Coût : un code fusionné dans une branche intermédiaire du client, ou dans un dépôt d'origine qui n'est pas le remote retenu, n'est pas prouvé tant qu'il n'atteint pas la branche de livraison.
- Coût : dans un clone superficiel, fréquent dans une session cloud, un chantier ancien n'est pas vérifiable ; seule la déclaration reste si le remote ne rend plus son commit revu.
- Coût : un code retiré ensuite par le client reste « livré ».
- Coût : la recherche grandit avec le nombre de chantiers clos et pas enregistrés ; enregistrer les livraisons la borne.
- La livraison d'un chantier ne prouve pas ce que sa branche porte en plus : l'ADR 0082 s'applique toujours.
- Une dépendance levée peut ne pas être fusionnée chez le client : l'ordre des fusions reste à vérifier par l'utilisateur.
