# 0083. Le statut d'un chantier se juge dans l'arbre courant, sa livraison dans sa base, ses liens dans toutes les branches

- Date : 2026-12-29
- Chantiers d'origine : FEAT-152
- Remplace : 0041

## Contexte
Chaque chantier vit sur sa branche jusqu'à sa fusion : sa spec, donc son statut et ses liens, peut différer d'une branche à l'autre. L'ADR 0041 dit quelle version fait foi : l'arbre courant pour agir depuis la branche où l'on est, la branche de base ou de référence pour la vue d'ensemble, dont la réponse ne doit pas dépendre de cette branche.

Il suppose une seule branche de référence, la branche par défaut, sauf pour l'enfant d'un EPIC à branche d'intégration. Un projet peut désormais déclarer sa base, et un chantier la sienne. Jugé dans la branche par défaut, un correctif livré dans `release/1.x` paraîtrait encore en cours, et une dépendance livrée dans une autre version paraîtrait satisfaite ou manquante à tort.

## Décision
- **Découverte et liens : toutes les branches.** Un chantier doit être connu s'il existe dans l'arbre courant, une branche locale ou une branche distante connue. Un lien (`rel_parent`, `rel_depends_on`…) doit compter dès qu'une de ses versions le déclare, version du disque comprise.
- **Statut, pour agir depuis la branche : l'arbre courant.** Un chantier ne doit compter comme clos que si son statut clos est présent dans la branche où l'on est, c'est-à-dire fusionné ; un chantier présent seulement sur une autre branche compte comme ouvert, quel que soit son statut là-bas. Pour la branche courante, le disque fait foi, modifications non commitées comprises.
- **Vue d'ensemble : toute réponse qui doit être la même quelle que soit la branche où l'on est** (prêts et bloqués, incohérences, refs et branches supprimables, page de synthèse) ; agir depuis la branche, c'est ce qui décide d'une action sur la branche courante (clôture, `atelier status`).
- **Avancement propre d'un chantier, dans la vue d'ensemble : la version que montre `atelier list`.** Non commencé, commencé, abandonné ou statut affiché doivent se lire dans cette version (souvent la branche du chantier ou le disque), jamais dans la branche de base, où un chantier en cours n'existe pas encore.
- **Livraison, pour la vue d'ensemble : la base du chantier ou la base du projet, jamais l'arbre courant.** Toute question « clos ou non » que la vue d'ensemble pose sur un autre chantier que celui qu'elle juge doit lire le statut dans la branche de base du chantier jugé (les dépendances d'un chantier candidat, par exemple), et dans la branche de livraison du chantier concerné quand elle ne porte sur aucun chantier candidat (une ref ou une branche à supprimer, par exemple) :
  - la base d'un chantier est, dans l'ordre : son propre `branch_base` ; ce que fixe son EPIC ancêtre le plus proche qui fixe une base (sa branche s'il est livré d'un bloc, dont le nom suit l'ADR 0084 et la ref lue la règle ci-dessous ; sinon son `branch_base`) ; la base du projet ;
  - un parent introuvable ou en cycle donne la base du projet, avec un avertissement ; un EPIC illisible rend indisponible la base de ses enfants qui n'en déclarent pas ;
  - la branche de livraison d'un chantier est sa base, sauf pour l'enfant d'un EPIC livré d'un bloc : hors de cet EPIC, il ne doit compter comme livré que lorsque l'EPIC l'est dans sa propre base ; entre enfants, une dépendance se juge dans la branche de l'EPIC ;
  - la base du projet est `branchBase`, sinon la branche par défaut (ADR 0081) ; c'est elle que l'ADR 0060 nomme branche de référence ; elle se lit, comme toute base déclarée, dans la ref que désigne l'ADR 0081 ; inconnue, les chantiers qui en dépendent ne sont pas jugés, et elle ne doit jamais être remplacée par une branche locale ni par un remote choisi au hasard ;
  - la branche d'un EPIC livré d'un bloc (« EPIC à branche d'intégration » dans les ADR 0005 et 0021) doit se lire dans la plus avancée de sa ref locale et de sa ref distante, la branche courante comptant comme ref locale ; si elles ont divergé, si aucune n'existe, ou si son remote n'est pas désigné (ADR 0081), la base est indisponible et ne doit jamais être remplacée par une autre ;
  - un chantier clos dont la base est introuvable ne doit être compté ni en cours ni livré, sans signalement ;
  - quand la branche lue est la branche courante, son statut doit se lire dans l'arbre commité de `HEAD`, jamais sur le disque ;
  - dans un dépôt compagnon, la branche où se juge la livraison est la branche courante du compagnon, lue dans son arbre commité de `HEAD` (`done` y veut dire clos par atelier, ADR 0017). L'ADR 0017 ne fixe que le sens de `done` dans un compagnon ; il renvoie à l'ADR 0001 pour le lieu du jugement, qui suit désormais cet ADR.
- **Coût : le nombre d'appels git doit rester indépendant du nombre de branches et de chantiers**, à deux exceptions bornées près : un nombre constant d'appels git par base distincte utilisée, choix du remote compris (ADR 0081), et au plus un appel git par ref rattachée à un chantier `done` dans sa branche de livraison (comparaison de contenu des refs supprimables).

## Alternatives rejetées
- Le statu quo, une seule branche de référence : un correctif de version resterait « en cours » jusqu'à son report, et la limite de travaux en cours serait faussée.
- Compter un chantier livré dès qu'il est clos dans une base quelconque : une dépendance livrée dans `release/1.x` débloquerait un chantier basé sur `dev`, qui n'en a pas le code.
- Compter l'enfant d'un EPIC livré d'un bloc comme livré dès sa fusion dans l'EPIC : le projet annoncerait livré ce qui n'a pas rejoint sa base.
- Tout juger dans l'arbre courant, liens compris : la vue d'ensemble dépendrait de la branche où l'on est, un enfant déclaré sur une branche non fusionnée serait invisible, et un EPIC pourrait se clore à tort.
- Ne retenir que la version la plus récente d'un chantier : « récente » n'a pas de sens stable entre branches divergentes.
- Lire la branche d'un EPIC par sa seule ref de suivi, comme une base déclarée : elle se travaille en local et peut n'avoir jamais été poussée ; l'inverse, lire la plus avancée pour une base déclarée, annoncerait livré ce qu'aucun autre poste ne voit.
- Juger le statut sur la branche du chantier : on livrerait un chantier sans le code de sa dépendance dans sa base, ou on clôturerait un EPIC pendant qu'un enfant avance ailleurs.
- Lire le disque quand la branche lue est la branche courante : une dépendance passée à `done` sans commit serait annoncée livrée alors qu'aucun autre poste ne la voit.
- Juger l'avancement propre d'un chantier dans sa base : tout chantier en cours y paraîtrait non commencé.
- Replier sur une autre branche quand la base est indisponible : on jugerait un chantier, en silence, sur une base qui n'est pas la sienne.

## Conséquences
- Un refus de clôture peut venir d'une branche oubliée (enfant abandonné jamais fusionné, branche distante supprimée mais non élaguée) : le message la nomme.
- `atelier status` et la vue d'ensemble peuvent répondre différemment pour un même chantier : l'un agit depuis l'arbre courant, l'autre juge dans la base.
- Une dépendance fusionnée en local sans avoir été poussée n'est pas vue comme livrée tant que la ref de suivi ne la contient pas.
- Une dépendance close sur le disque sans commit n'est pas livrée : la vue d'ensemble le signale.
- Coût : quelques appels git de plus par base distincte, et non par chantier.
- Coût : une branche de version dont la configuration ne porte pas `branchBase` fausse la vue d'ensemble lancée depuis elle, tant que la clé n'y est pas reportée.
- Coût : un EPIC dont un enfant est livré sur une autre base ne se clôt qu'après le report de cet enfant.
- L'historique et les suites se lisent dans la base du projet : ceux d'un correctif de version n'y apparaissent qu'après son report.
- Tout outil qui agrège des chantiers applique la même règle.
