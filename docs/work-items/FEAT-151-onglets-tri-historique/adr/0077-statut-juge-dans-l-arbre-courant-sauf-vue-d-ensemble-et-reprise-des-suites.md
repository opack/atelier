# 0077. Le statut d'un chantier se juge dans l'arbre courant pour agir depuis la branche, sauf pour la vue d'ensemble et la reprise d'une suite, qui suivent la version montrée et la branche de base ou de référence

- Date :
- Chantiers d'origine : FEAT-4, FEAT-86, TEC-96, FEAT-151
- Remplace : 0041
<!-- Champs facultatifs, une ligne chacun, sous Chantiers d'origine :
- Décision prise le : AAAA-MM-JJ (ADR de rattrapage seulement : date de la décision d'origine)
- Remplace : NNNN (numéro d'un ADR, jamais une règle sans ADR : celle-ci se cite dans le Contexte) -->
<!-- Pas de statut écrit : l'emplacement du fichier le dit (proposé dans adr/ du chantier, rejeté dans adr/rejected/,
accepté dans le dossier des ADR, remplacé dans son sous-dossier superseded/). La Date est celle de l'acceptation,
posée par l'acceptation. Moins de 1 500 mots, dans la langue du chantier. -->

## Contexte
<!-- Ce qui impose une décision : la contrainte, la règle antérieure remplacée si elle n'a pas d'ADR. -->
Chaque chantier vit sur sa branche jusqu'à sa fusion : son statut et ses relations (`rel_*`) peuvent différer d'une branche à l'autre, et tout ce qui raisonne sur plusieurs chantiers doit dire quelle version fait foi. L'ADR 0041 (issu des ADR 0001 et 0025) distingue deux cas. Ce qui agit depuis la branche où l'on est (clôture, `atelier status`) juge dans l'arbre courant. La vue d'ensemble dit où en est le projet, indépendamment de cette branche : jugée dans l'arbre courant, une dépendance close seulement sur la branche courante y paraîtrait livrée. L'ADR 0028 désigne le remote et la branche par défaut.

Reste la suite d'un bilan qu'un autre chantier reprend (`rel_origin: <ID>/Fn`). Son état est celui de ce chantier, qui vit le plus souvent sur sa propre branche : jugé dans l'arbre courant, il y est inconnu. La fermer à la main est pourtant une action sur la branche courante, que l'ADR 0041 soumet à l'arbre courant : une suite dont le seul repreneur est abandonné sur sa branche se lirait « ouverte », et sa fermeture serait refusée. Cet ADR reprend la règle de l'ADR 0041 sans la changer, et y ajoute celle de la reprise d'une suite.

## Décision
<!-- Une décision, un compromis : un « et » qui joint deux décisions qu'on pourrait défaire séparément en fait deux ADR.
Formule la règle voulue en « doit / ne doit jamais ». Ce que le code n'applique pas encore n'en est pas retiré et n'est
pas écrit ici. -->
- **Découverte et liens : toutes les branches.** Un chantier doit être connu s'il existe dans l'arbre courant, une branche locale ou une branche distante connue. Un lien (`rel_parent`, `rel_depends_on`…) doit compter dès qu'une de ses versions le déclare, version du disque comprise.
- **Statut, pour agir depuis la branche : l'arbre courant.** Un chantier ne doit compter comme clos que si son statut clos est présent dans la branche où l'on est, c'est-à-dire fusionné ; un chantier présent seulement sur une autre branche compte comme ouvert, quel que soit son statut là-bas, sauf pour la reprise d'une suite, ci-dessous. Pour la branche courante, le disque fait foi, modifications non commitées comprises.
- **Vue d'ensemble : toute réponse qui doit être la même quelle que soit la branche où l'on est** (prêts et bloqués, incohérences, refs et branches supprimables, page de synthèse) ; agir depuis la branche, c'est ce qui décide d'une action sur la branche courante (clôture, `atelier status`).
- **Avancement propre d'un chantier, dans la vue d'ensemble : la version que montre `atelier list`.** Non commencé, commencé, abandonné ou statut affiché doivent se lire dans cette version (souvent la branche du chantier ou le disque), jamais dans la branche de base, où un chantier en cours n'existe pas encore.
- **Livraison, pour la vue d'ensemble : la branche de base ou de référence, jamais l'arbre courant.** Toute question « clos ou non » que la vue d'ensemble pose sur un autre chantier que celui qu'elle juge doit lire le statut dans la branche de base du chantier jugé (les dépendances d'un chantier candidat, par exemple), et dans la branche de référence quand elle ne porte sur aucun chantier candidat (une ref ou une branche à supprimer, par exemple) :
  - la base d'un chantier est la branche d'intégration de son premier EPIC ancêtre (le plus proche) qui en déclare une, sinon la branche de référence ;
  - la branche de référence est la branche par défaut que désigne l'ADR 0028, lue dans sa ref de suivi (`<remote>/HEAD` résolue vers sa cible) ; inconnue (aucun remote désigné, ou aucune des refs que désigne l'ADR 0028), les chantiers qui en dépendent ne sont pas jugés, et elle ne doit jamais être remplacée par une branche locale ni par un remote choisi au hasard ;
  - une branche d'intégration doit se lire dans la plus avancée de sa ref locale et de sa ref distante, la branche courante comptant comme ref locale ; si elles ont divergé, si aucune n'existe, ou si son remote n'est pas désigné (ADR 0028), la base est indisponible et ne doit jamais être remplacée par la branche de référence ;
  - quand la branche lue est la branche courante, son statut doit se lire dans l'arbre commité de `HEAD`, jamais sur le disque ;
  - dans un dépôt compagnon, la branche de base et de référence est la branche courante du compagnon, lue dans son arbre commité de `HEAD` (`done` y veut dire clos par atelier, ADR 0017). L'ADR 0017 ne fixe que le sens de `done` dans un compagnon ; il renvoie à l'ADR 0001 pour le lieu du jugement, qui suit désormais cet ADR.
- **Reprise d'une suite : la version que montre `atelier list`, partout.** L'état d'une suite reprise, et le fait qu'un chantier abandonné ne la reprenne plus, doivent se lire dans la version montrée du chantier qui la reprend, dans les listes comme pour autoriser ou refuser sa fermeture à la main. Seule sa fermeture par un chantier livré se juge dans l'arbre où la commande juge les suites : l'arbre courant pour `atelier follow-ups` et `atelier close-follow-up`, la branche de référence pour la vue d'ensemble.
- **Coût : le nombre d'appels git doit rester indépendant du nombre de branches et de chantiers**, à deux exceptions bornées près : au plus deux appels git par branche d'intégration utilisée, plus un appel git pour lire son suivi et choisir son remote (ADR 0028), et au plus un appel git par ref rattachée à un chantier `done` dans la branche de référence (comparaison de contenu des refs supprimables).

## Alternatives rejetées
<!-- Au moins deux options écartées, dont le statu quo, chacune avec sa raison.
Option : raison. -->
- Le statu quo, l'ADR 0041 pour la fermeture d'une suite : la même suite serait « ouverte » dans la liste et refusée à la fermeture, avec le conseil d'abandonner un chantier qui l'est déjà.
- Lire l'abandon dans l'arbre courant pour les listes aussi : elles diraient reprise une suite que personne ne traite plus, tant que la branche abandonnée n'est pas fusionnée, ce qui n'arrive souvent jamais.
- L'ADR 0001 pour tout : la vue d'ensemble dépendrait de la branche où l'on est, et annoncerait prêt depuis une branche de chantier ce qui ne l'est pas sur la base où le travail commencera.
- Tout juger dans l'arbre courant, liens compris : un enfant rattaché ou une dépendance déclarée sur une branche non fusionnée serait invisible, et un EPIC pourrait se clore à tort.
- Juger le statut sur la branche du chantier : on livrerait un chantier sans le code de sa dépendance dans sa base, ou on clôturerait un EPIC pendant qu'un enfant avance ailleurs.
- Ne retenir que la version la plus récente d'un chantier : « récente » n'a pas de sens stable entre branches divergentes, et la règle redeviendrait implicite.
- Lire le disque quand la branche lue est la branche courante : une dépendance passée à `done` sans commit serait annoncée livrée alors qu'aucun autre poste ne la voit.
- Juger aussi l'avancement propre d'un chantier dans la branche de base : tout chantier en cours y paraîtrait non commencé, serait proposé comme prêt, et la limite de travaux en cours ne serait jamais atteinte.
- Lire la branche d'intégration comme la branche de référence, par sa seule ref de suivi : une branche d'intégration se travaille en local et peut n'avoir jamais été poussée, alors que la branche de référence est la vérité partagée ; l'inverse, lire la plus avancée pour la branche de référence, annoncerait livré ce qu'aucun autre poste ne voit.
- Replier sur la branche de référence quand la branche d'intégration est indisponible : on jugerait l'enfant d'un EPIC sur une base qui n'est pas la sienne, en silence.

## Conséquences
<!-- Ce que la règle implique, avec au moins une conséquence négative acceptée.
Aucun contenu de chantier : ni écart du code, ni plan d'action, ni correction ; ces suites vont dans le bilan du chantier. -->
- Un refus de clôture peut venir d'une branche oubliée (enfant abandonné jamais fusionné, branche distante supprimée mais non élaguée) : le message nomme la branche et invite à la fusionner ou à la supprimer.
- Deux réponses peuvent différer pour un même chantier : `atelier status` juge dans l'arbre courant, la vue d'ensemble dans la branche de base. C'est voulu, mais il faut le savoir pour lire l'une à côté de l'autre.
- Une dépendance close et fusionnée dans la branche de référence locale sans avoir été poussée reste « pas dans la branche de base » tant que la ref de suivi existe et ne la contient pas : il faut pousser pour la voir livrée.
- Une dépendance close sur le disque sans commit, dans la branche lue quand c'est la branche courante, n'est pas livrée : la vue d'ensemble le signale comme non commité.
- Tout nouvel outil qui agrège des chantiers applique la même règle : liens par union des branches, statut par l'arbre courant pour agir depuis la branche ; pour la vue d'ensemble, avancement propre par la version que montre `atelier list`, livraison par la branche de base ou de référence ; pour la reprise d'une suite, version montrée.
- Une suite peut être fermée à la main alors que son repreneur n'est abandonné que sur une branche non fusionnée : s'il est repris plus tard, la suite reste fermée. Accepté : la fermeture est un geste explicite, et `git revert` l'annule.
