# 0083. Le statut d'un chantier se juge dans l'arbre courant, sa livraison dans sa base, ses liens dans toutes les branches

- Date : 2026-12-29
- Chantiers d'origine : FEAT-152
- Remplace : 0077

## Contexte
Chaque chantier vit sur sa branche jusqu'à sa fusion : sa spec, donc son statut et ses liens, peut différer d'une branche à l'autre. L'ADR 0041, puis l'ADR 0077, disent quelle version fait foi : l'arbre courant pour agir depuis la branche où l'on est, la branche de base ou de référence pour la vue d'ensemble, dont la réponse ne doit pas dépendre de cette branche, et l'état de son repreneur pour la suite d'un bilan. Cet ADR en reprend les règles ; les renvois à l'un ou à l'autre dans les ADR en vigueur valent pour celui-ci.

Ils supposent une seule branche de référence, la branche par défaut, sauf pour l'enfant d'un EPIC à branche d'intégration. Un projet peut désormais déclarer sa base, et un chantier la sienne. Jugé dans la branche par défaut, un correctif livré dans `release/1.x` paraîtrait encore en cours, et une dépendance livrée dans une autre version paraîtrait satisfaite ou manquante à tort.

## Décision
- **Découverte et liens : toutes les branches.** Un chantier doit être connu s'il existe dans l'arbre courant, une branche locale ou une branche distante connue. Un lien (`rel_parent`, `rel_depends_on`…) doit compter dès qu'une de ses versions le déclare, version du disque comprise.
- **Statut, pour agir depuis la branche : l'arbre courant.** Un chantier ne doit compter comme clos que si son statut clos est présent dans la branche où l'on est, c'est-à-dire fusionné ; un chantier présent seulement sur une autre branche compte comme ouvert, quel que soit son statut là-bas, sauf pour la reprise d'une suite, ci-dessous. Pour la branche courante, le disque fait foi, modifications non commitées comprises.
- **Vue d'ensemble : toute réponse qui doit être la même quelle que soit la branche où l'on est** (prêts et bloqués, incohérences, refs et branches supprimables, page de synthèse) ; agir depuis la branche, c'est ce qui décide d'une action sur la branche courante (clôture, `atelier status`).
- **Avancement propre d'un chantier, dans la vue d'ensemble : la version que montre `atelier list`.** Non commencé, commencé, abandonné ou statut affiché doivent se lire dans cette version (souvent la branche du chantier ou le disque), jamais dans la branche de base, où un chantier en cours n'existe pas encore.
- **Livraison, pour la vue d'ensemble : la base du chantier ou la base du projet, jamais l'arbre courant.** Toute question « clos ou non » que la vue d'ensemble pose sur un autre chantier que celui qu'elle juge doit lire le statut dans la branche de base du chantier jugé (les dépendances d'un chantier candidat, par exemple), et dans la branche de livraison du chantier concerné quand elle ne porte sur aucun chantier candidat (une ref ou une branche à supprimer, par exemple) :
  - la base d'un chantier est, dans l'ordre : son propre `branch_base` ; ce que fixe son EPIC ancêtre le plus proche qui fixe une base (sa branche s'il est livré d'un bloc, dont le nom suit l'ADR 0084 et la ref lue la règle ci-dessous ; sinon son `branch_base`) ; la base du projet ;
  - un parent introuvable ou en cycle donne la base du projet, avec un avertissement ; un EPIC illisible rend indisponible la base de ses enfants qui n'en déclarent pas ;
  - la branche de livraison d'un chantier est sa base, sauf pour l'enfant d'un EPIC livré d'un bloc : hors de cet EPIC, il ne doit compter comme livré que lorsque l'EPIC l'est dans sa propre base ; entre enfants, une dépendance se juge dans la branche de l'EPIC ;
  - la base du projet est `branchBase`, sinon la branche par défaut (ADR 0081) ; c'est elle que l'ADR 0060 nomme branche de référence ; elle se lit, comme toute base déclarée, dans la ref que désigne l'ADR 0081 ; inconnue, les chantiers qui en dépendent ne sont pas jugés, et elle ne doit jamais être remplacée par une branche locale (sauf dépôt sans remote, ADR 0081) ni par un remote choisi au hasard ;
  - la branche d'un EPIC livré d'un bloc (« EPIC à branche d'intégration » dans les ADR 0005 et 0021) doit se lire dans la plus avancée de sa ref locale et de sa ref distante, la branche courante comptant comme ref locale ; si elles ont divergé, si aucune n'existe, ou si son remote n'est pas désigné (ADR 0081), la base est indisponible et ne doit jamais être remplacée par une autre ;
  - un chantier clos dont la base est introuvable ne doit être compté ni en cours ni livré, sans signalement ;
  - quand la branche lue est la branche courante, son statut doit se lire dans l'arbre commité de `HEAD`, jamais sur le disque ;
  - dans un dépôt compagnon, la branche où se juge la livraison est la branche courante du compagnon, lue dans son arbre commité de `HEAD` (`done` y veut dire clos par atelier, ADR 0017). Le lieu du jugement, pour lequel l'ADR 0017 renvoie à l'ADR 0001, suit cet ADR.
- **Reprise d'une suite (`rel_origin: <ID>/Fn`) : l'état que la vue d'ensemble donne au chantier qui la reprend, partout.** Cet état (avancement propre et abandon dans la version montrée, livraison et dépendances dans la base, comme ci-dessus) doit valoir dans les listes comme pour autoriser ou refuser la fermeture à la main ; un chantier abandonné ne reprend plus la suite. Seule sa fermeture par un chantier clos se juge dans l'arbre où la commande juge les suites : l'arbre courant pour `atelier follow-ups` et `atelier close-follow-up`, la base du projet pour la vue d'ensemble.
- **Coût : le nombre d'appels git doit rester indépendant du nombre de branches et de chantiers**, à deux exceptions bornées près : un nombre constant d'appels git par base distincte utilisée, choix du remote compris (ADR 0081), et au plus un appel git par ref rattachée à un chantier `done` dans sa branche de livraison (comparaison de contenu des refs supprimables).

## Alternatives rejetées
- Le statu quo, une seule branche de référence : un correctif de version resterait « en cours » jusqu'à son report, et la limite de travaux en cours serait faussée.
- Compter un chantier livré dès qu'il est clos dans une base quelconque : une dépendance livrée dans `release/1.x` débloquerait un chantier basé sur `dev`, qui n'en a pas le code.
- Compter l'enfant d'un EPIC livré d'un bloc comme livré dès sa fusion dans l'EPIC : le projet annoncerait livré ce qui n'a pas rejoint sa base.
- Tout juger dans l'arbre courant, liens compris : la vue d'ensemble dépendrait de la branche où l'on est, un enfant déclaré sur une branche non fusionnée serait invisible, et un EPIC pourrait se clore à tort.
- Juger la reprise d'une suite dans l'arbre courant : son repreneur vit le plus souvent sur sa propre branche ; la même suite serait « ouverte » dans la liste et refusée à la fermeture, et une suite abandonnée sur une branche jamais fusionnée resterait reprise.
- Lire la branche d'un EPIC par sa seule ref de suivi, comme une base déclarée : elle se travaille en local et peut n'avoir jamais été poussée ; l'inverse, lire la plus avancée pour une base déclarée, annoncerait livré ce qu'aucun autre poste ne voit.
- Juger le statut sur la branche du chantier : on livrerait un chantier sans le code de sa dépendance dans sa base, ou on clôturerait un EPIC pendant qu'un enfant avance ailleurs.
- Replier sur une autre branche quand la base est indisponible : on jugerait un chantier, en silence, sur une base qui n'est pas la sienne.

## Conséquences
- Un refus de clôture peut venir d'une branche oubliée (enfant abandonné jamais fusionné, branche distante supprimée mais non élaguée) : le message la nomme.
- `atelier status` et la vue d'ensemble peuvent répondre différemment pour un même chantier : l'un agit depuis l'arbre courant, l'autre juge dans la base.
- Une dépendance fusionnée en local sans avoir été poussée n'est pas vue comme livrée tant que la ref de suivi ne la contient pas.
- Coût : une branche de version dont la configuration ne porte pas `branchBase` fausse la vue d'ensemble lancée depuis elle, tant que la clé n'y est pas reportée.
- Coût : un EPIC dont un enfant est livré sur une autre base ne se clôt qu'après le report de cet enfant.
- L'historique et les suites se lisent dans la base du projet : ceux d'un correctif de version n'y apparaissent qu'après son report.
- Coût : une suite fermée à la main, parce que son repreneur est abandonné sur une branche non fusionnée, reste fermée s'il est repris.
- Tout outil qui agrège des chantiers applique la même règle.
