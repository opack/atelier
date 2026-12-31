# 0025. Le statut d'un chantier se juge dans l'arbre courant, sauf pour la vue d'ensemble qui le juge dans la branche de base ou de référence ; ses liens dans toutes les branches

- Date : 2026-12-08
- Chantiers d'origine : FEAT-4, FEAT-86
- Remplace : 0001
- Remplacée par : 0041

## Contexte
L'ADR 0001 (FEAT-4) juge le statut d'un chantier dans l'arbre courant et ses liens dans toutes les branches. Chaque chantier vit sur sa branche jusqu'à sa fusion : sa spec, donc son statut et ses relations (`rel_*`), peut différer d'une branche à l'autre, et tout ce qui raisonne sur plusieurs chantiers doit dire quelle version fait foi. La règle de l'ADR 0001 est juste pour ce qui agit depuis la branche où l'on est : clôture d'un chantier ou d'un EPIC, `atelier status`. La vue d'ensemble des chantiers (prêts et bloqués, incohérences, refs et branches supprimables, page de synthèse) répond à une autre question : où en est le projet, indépendamment de la branche où l'on se trouve. Jugée dans l'arbre courant, sa réponse change avec cette branche : depuis une branche de chantier, une dépendance close seulement sur cette branche paraît livrée, une dépendance livrée sur la branche par défaut après le départ de la branche paraît manquante, et une branche déjà fusionnée paraît encore utile.

## Décision
- **Découverte et liens : toutes les branches.** Un chantier doit être connu s'il existe dans l'arbre courant, une branche locale ou une branche distante connue. Un lien (`rel_parent`, `rel_depends_on`…) doit compter dès qu'une de ses versions le déclare, version du disque comprise.
- **Statut, pour agir depuis la branche : l'arbre courant.** Un chantier ne doit compter comme clos que si son statut clos est présent dans la branche où l'on est, c'est-à-dire fusionné ; un chantier présent seulement sur une autre branche compte comme ouvert, quel que soit son statut là-bas. Pour la branche courante, le disque fait foi, modifications non commitées comprises.
- **Vue d'ensemble : toute réponse qui doit être la même quelle que soit la branche où l'on est** (prêts et bloqués, incohérences, refs et branches supprimables, page de synthèse) ; agir depuis la branche, c'est ce qui décide d'une action sur la branche courante (clôture, `atelier status`).
- **Avancement propre d'un chantier, dans la vue d'ensemble : la version que montre `atelier list`.** Non commencé, commencé, abandonné ou statut affiché doivent se lire dans cette version (souvent la branche du chantier ou le disque), jamais dans la branche de base, où un chantier en cours n'existe pas encore.
- **Livraison, pour la vue d'ensemble : la branche de base ou de référence, jamais l'arbre courant.** Toute question « clos ou non » que la vue d'ensemble pose sur un autre chantier que celui qu'elle juge doit lire le statut dans la branche de base du chantier jugé (les dépendances d'un chantier candidat, par exemple), et dans la branche de référence quand elle ne porte sur aucun chantier candidat (une ref ou une branche à supprimer, par exemple) :
  - la base d'un chantier est la branche d'intégration de son premier EPIC ancêtre (le plus proche) qui en déclare une, sinon la branche de référence ;
  - la branche de référence est la cible d'`origin/HEAD`, résolue vers sa ref de suivi, sinon la première qui existe de `origin/main`, `origin/master`, `main`, `master` ; pour elle, une ref de suivi doit toujours être préférée à la branche locale du même nom ;
  - une branche d'intégration doit se lire dans la plus avancée de sa ref locale et de sa ref distante, la branche courante comptant comme ref locale ; si elles ont divergé, ou si aucune n'existe, la base est indisponible et ne doit jamais être remplacée par la branche de référence ;
  - quand la branche lue est la branche courante, son statut doit se lire dans l'arbre commité de `HEAD`, jamais sur le disque ;
  - dans un dépôt compagnon, la branche de base et de référence est la branche courante du compagnon, lue dans son arbre commité de `HEAD` (`done` y veut dire clos par atelier, ADR 0017). L'ADR 0017 ne fixe que le sens de `done` dans un compagnon ; il renvoie à l'ADR 0001 pour le lieu du jugement, qui suit désormais cet ADR.
- **Coût : le nombre d'appels git doit rester indépendant du nombre de branches et de chantiers**, à deux exceptions bornées près : au plus deux appels git par branche d'intégration utilisée, et au plus un appel git par ref rattachée à un chantier `done` dans la branche de référence (comparaison de contenu des refs supprimables).

## Alternatives rejetées
- Le statu quo, l'ADR 0001 pour tout : la vue d'ensemble dépendrait de la branche où l'on est, et annoncerait prêt depuis une branche de chantier ce qui ne l'est pas sur la base où le travail commencera.
- Tout juger dans l'arbre courant, liens compris : un enfant rattaché ou une dépendance déclarée sur une branche non fusionnée serait invisible, et un EPIC pourrait se clore à tort.
- Juger le statut sur la branche du chantier : on livrerait un chantier sans le code de sa dépendance dans sa base, ou on clôturerait un EPIC pendant qu'un enfant avance ailleurs.
- Ne retenir que la version la plus récente d'un chantier : « récente » n'a pas de sens stable entre branches divergentes, et la règle redeviendrait implicite.
- Lire le disque quand la branche lue est la branche courante : une dépendance passée à `done` sans commit serait annoncée livrée alors qu'aucun autre poste ne la voit.
- Juger aussi l'avancement propre d'un chantier dans la branche de base : tout chantier en cours y paraîtrait non commencé, serait proposé comme prêt, et la limite de travaux en cours ne serait jamais atteinte.
- Lire la branche d'intégration comme la branche de référence, par sa seule ref de suivi : une branche d'intégration se travaille en local et peut n'avoir jamais été poussée, alors que la branche de référence est la vérité partagée ; l'inverse, lire la plus avancée pour la branche de référence, annoncerait livré ce qu'aucun autre poste ne voit.
- Replier sur la branche de référence quand la branche d'intégration est indisponible : on jugerait l'enfant d'un EPIC sur une base qui n'est pas la sienne, en silence.

## Conséquences
- Un refus de clôture peut venir d'une branche oubliée (enfant abandonné jamais fusionné, branche distante supprimée mais non élaguée) : le message nomme la branche et invite à la fusionner ou à la supprimer.
- Deux réponses peuvent différer pour un même chantier : `atelier status` juge dans l'arbre courant, la vue d'ensemble dans la branche de base. C'est voulu, mais il faut le savoir pour lire l'une à côté de l'autre.
- Une dépendance close et fusionnée dans la branche de référence locale sans avoir été poussée reste « pas dans la branche de base » tant que la ref de suivi existe et ne la contient pas : il faut pousser pour la voir livrée.
- Une dépendance close sur le disque sans commit, dans la branche lue quand c'est la branche courante, n'est pas livrée : la vue d'ensemble le signale comme non commité.
- Résoudre `origin/HEAD`, lire l'arbre commité de `HEAD` et comparer les refs des chantiers livrés coûtent des appels git de plus que l'ADR 0001, bornés comme le dit la règle de coût.
- Tout nouvel outil qui agrège des chantiers applique la même règle : liens par union des branches, statut par l'arbre courant pour agir depuis la branche ; pour la vue d'ensemble, avancement propre par la version que montre `atelier list`, livraison par la branche de base ou de référence.
