# 0088. Une décision humaine se place à la date que porte son document ; son commit ne se montre que s’il en est proche

- Date :
- Chantiers d'origine : FEAT-160
- Remplace : 0060
<!-- Champs facultatifs, une ligne chacun, sous Chantiers d'origine :
- Décision prise le : AAAA-MM-JJ (ADR de rattrapage seulement : date de la décision d'origine)
- Remplace : NNNN (numéro d'un ADR, jamais une règle sans ADR : celle-ci se cite dans le Contexte) -->
<!-- Pas de statut écrit : l'emplacement du fichier le dit (proposé dans adr/ du chantier, rejeté dans adr/rejected/,
accepté dans le dossier des ADR, remplacé dans son sous-dossier superseded/). La Date est celle de l'acceptation,
posée par l'acceptation. Moins de 1 500 mots, dans la langue du chantier. -->

## Contexte
<!-- Ce qui impose une décision : la contrainte, la règle antérieure remplacée si elle n'a pas d'ADR. -->

La signature d'une spec, le verdict et la clôture d'un chantier sont des décisions humaines que l'historique d'un projet doit distinguer des autres commits. L'auteur git ne dit rien : en local les commits de l'agent portent le nom de l'utilisateur, en session cloud c'est l'inverse.

L'ADR 0060 attribue une décision au premier commit connu qui la porte, et place l'événement à ce commit. Ce commit n'est pas stable : un squash le remplace par celui de la fusion, et déplacer ou réécrire le document fait passer ce changement pour la décision. Le document, lui, porte sa date. Cet ADR remplace l'ADR 0060 ; il en garde la reconnaissance par le contenu et la façon de chercher le premier commit, et change trois choses : la place de la décision, l'affichage de son commit, et la fusion, datée par son commit, que remplace la clôture, datée par son document.

## Décision
<!-- Une décision, un compromis : un « et » qui joint deux décisions qu'on pourrait défaire séparément en fait deux ADR.
Formule la règle voulue en « doit / ne doit jamais ». Ce que le code n'applique pas encore n'en est pas retiré et n'est
pas écrit ici. -->

Une décision humaine doit se reconnaître au contenu des documents de chantier, se placer à la date que ce contenu porte, et ne doit jamais se déduire de l'auteur ou du committer git :
- une signature est portée par un état qui a `signed_by` et `signed_at` et un statut autre que `draft` ; un verdict, par sa ligne remplie et sa date ; une clôture, par le statut `done` et `done_at`, dans la branche de référence (dans le compagnon s'il y en a un, ADR 0017) ; toute autre décision humaine montrée doit suivre la même règle, sur le document qui la porte ;
- le document doit se lire dans la version du chantier que montre la vue d'ensemble (ADR 0077), la clôture dans la branche de référence ;
- le commit d'une décision est le premier connu qui la porte : celui dont aucun ancêtre ne la porte déjà (pour une clôture, en suivant le seul premier parent de la branche de référence) ; entre commits sans lien, le plus ancien. Les documents se cherchent à leur emplacement actuel, sans suivi des renommages ;
- ce commit ne doit être montré que s'il est du même jour que la décision, à un jour près. Sinon, ou s'il est à la limite d'un historique superficiel, la décision doit être montrée sans commit ;
- une date illisible doit être signalée comme telle ; la décision se place alors à la date de son commit ;
- le nom de l'auteur git peut être affiché, jamais présenté comme celui de la personne qui a décidé.

## Alternatives rejetées
<!-- Au moins deux options écartées, dont le statu quo, chacune avec sa raison.
Option : raison. -->

- Statu quo, la décision placée à son premier commit : toute réécriture du document la déplace, et la fait paraître récente.
- Ne plus montrer aucun commit : plus simple, mais le lien est utile et juste tant que le chantier vit sur sa branche.
- Enregistrer le commit dans le document : un commit ne peut pas contenir son propre hash, et un hash noté ensuite ne survit pas à un squash.
- L'auteur git : il désigne la machine ou la session qui a commité, pas la personne qui a décidé.
- Le sujet du commit : il suit une convention réglable par projet et ne survit pas au squash.

## Conséquences
<!-- Ce que la règle implique, avec au moins une conséquence négative acceptée.
Aucun contenu de chantier : ni écart du code, ni plan d'action, ni correction ; ces suites vont dans le bilan du chantier. -->

- Une décision garde sa place dans l'historique, quels que soient la façon de fusionner et les réécritures du document.
- Une correction du signataire ou de la date dans le document corrige l'historique.
- Coût : une date de décision est au jour près ; l'ordre des décisions d'un même jour n'est pas connu.
- Coût : une fusion n'est plus montrée comme décision ; la clôture s'affiche à sa date, et le commit de fusion comme un commit ordinaire.
- Limite : une réécriture du document le jour même ou le lendemain de la décision peut montrer le mauvais commit.
- Limite : le nom et la date montrés sont ceux qu'a enregistrés le document, pas une preuve d'identité (ADR 0013).
