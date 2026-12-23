# 0060. Une décision humaine se reconnaît dans les documents, au premier commit qui la porte, jamais à l'auteur git

- Date : 2026-12-23
- Chantiers d'origine : FEAT-90
<!-- Champs facultatifs, une ligne chacun, sous Chantiers d'origine :
- Décision prise le : AAAA-MM-JJ (ADR de rattrapage seulement : date de la décision d'origine)
- Remplace : NNNN (numéro d'un ADR, jamais une règle sans ADR : celle-ci se cite dans le Contexte) -->
<!-- Pas de statut écrit : l'emplacement du fichier le dit (proposé dans adr/ du chantier, rejeté dans adr/rejected/,
accepté dans le dossier des ADR, remplacé dans son sous-dossier superseded/). La Date est celle de l'acceptation,
posée par l'acceptation. Moins de 1 500 mots, dans la langue du projet. -->

## Contexte
<!-- Ce qui impose une décision : la contrainte, la règle antérieure remplacée si elle n'a pas d'ADR. -->
La signature d'une spec, le verdict de clôture et la fusion d'un chantier sont des décisions humaines (ADR 0013 pour les deux premières). Tout outil qui raconte l'histoire d'un projet doit les distinguer des autres commits. L'auteur git paraît être la source la plus simple, mais il ne dit rien : en local, les commits de l'agent portent le nom de l'utilisateur ; en session cloud, une signature donnée par l'utilisateur est commitée sous le nom de l'agent.

L'historique git n'est pas stable non plus. Un rebase ou un cherry-pick recopie une décision dans un autre commit ; un squash suivi de la suppression de la branche efface le commit d'origine et regroupe signature, verdict et fusion en un seul ; un clone superficiel cache le début de l'historique.


## Décision
<!-- Une décision, un compromis : un « et » qui joint deux décisions qu'on pourrait défaire séparément en fait deux ADR.
Formule la règle voulue en « doit / ne doit jamais ». Ce que le code n'applique pas encore n'en est pas retiré et n'est
pas écrit ici. -->
Une décision humaine doit se reconnaître au contenu des documents de chantier, au premier commit connu qui la porte, et ne doit jamais se déduire de l'auteur ou du committer git :
- une signature est portée par une spec qui a `signed_by` et `signed_at` et un statut autre que `draft` ; un verdict, par la ligne « Verdict » remplie du bilan ; une fusion, par le statut `done` dans la branche de référence, en suivant le premier parent (une clôture dans un compagnon, ADR 0017) ; cette liste n'est pas limitative : toute autre décision humaine montrée (acceptation d'un ADR, amendement, abandon) doit suivre la même règle, sur le document qui la porte ;
- le signataire, le verdict et leur date doivent être ceux que porte le document à ce premier commit ; une fusion ou une clôture est datée par son commit ;
- les documents doivent se lire à leur emplacement actuel, sans suivi des renommages (ADR 0037) ;
- le premier commit est celui dont aucun ancêtre ne porte déjà la décision (pour une fusion, les ancêtres se comptent en suivant le seul premier parent de la branche de référence, comme dans l'ADR 0029) ; entre commits sans lien, le plus ancien par date de commit ;
- quand ce premier commit est à la limite d'un historique superficiel, la décision ne doit être attribuée à aucun commit ;
- le nom de l'auteur git peut être affiché, jamais présenté comme celui de la personne qui a décidé.


## Alternatives rejetées
<!-- Au moins deux options écartées, dont le statu quo, chacune avec sa raison.
Option : raison. -->
- Le statu quo, aucune règle : chaque outil choisirait sa source, et deux vues du même projet donneraient des décisions différentes.
- L'auteur git : il désigne la machine ou la session qui a commité, pas la personne qui a décidé.
- Le seul commit où la spec passe à `signed` : il disparaît après un squash, et la signature de presque tous les chantiers livrés avec lui.
- Le sujet du commit (`sign spec`) : il suit une convention réglable par projet et ne survit pas au squash.
- Le commit le plus récent qui porte la décision : un rebase la ferait paraître nouvelle à chaque fois.


## Conséquences
<!-- Ce que la règle implique, avec au moins une conséquence négative acceptée.
Aucun contenu de chantier : ni écart du code, ni plan d'action, ni correction ; ces suites vont dans le bilan du chantier. -->
- Une même décision est montrée une fois, quelle que soit la façon de fusionner.
- Le format de ces champs devient la source de l'historique : le changer est une rupture de format (ADR 0037).
- Coût : il faut lire les versions des documents dans l'historique, plus cher que de lire l'auteur d'un commit.
- Coût : un signataire corrigé dans un commit ultérieur garde l'ancien nom tant que le premier commit existe ; de même, un verdict refusé, commité puis remplacé par un verdict accepté, reste montré comme refusé.
- Limite : le nom montré est celui qu'a enregistré le document, pas une identité vérifiée (ADR 0013).
- Limite : le commit montré peut changer quand une branche est supprimée, et différer entre deux clones qui ne connaissent pas les mêmes refs.
- Coût : un déplacement du dossier des chantiers fait passer le commit du déplacement pour le premier.

