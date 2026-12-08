# 0024. Le statut d'un chantier se juge dans l'arbre courant, sauf pour la vue d'ensemble qui le juge dans la branche de base ; ses liens dans toutes les branches

- Date :
- Chantiers d'origine : FEAT-86
- Remplace : 0001

## Contexte
L'ADR 0001 (FEAT-4) juge le statut d'un chantier dans l'arbre courant et ses liens dans toutes les branches. C'est juste pour ce qui agit depuis la branche où l'on est : clôture d'un chantier ou d'un EPIC, `atelier status`. La vue d'ensemble de l'EPIC-73 (`atelier list --ready`, puis les problèmes et la page de synthèse) répond à une autre question : quels chantiers peut-on commencer, et sur quelle base. Jugée dans l'arbre courant, sa réponse change selon la branche où l'on se trouve : depuis une branche de chantier, une dépendance close seulement sur cette branche paraît livrée, et une dépendance livrée sur la branche par défaut après le départ de la branche paraît manquante. Un chantier commence sur sa branche de base, pas sur la branche courante : c'est là que ses dépendances doivent être livrées.

## Décision
- **Découverte et liens : toutes les branches.** Un chantier doit être connu s'il existe dans l'arbre courant, une branche locale ou une branche distante connue. Un lien (`rel_parent`, `rel_depends_on`…) doit compter dès qu'une de ses versions le déclare, version du disque comprise.
- **Statut, cas général : l'arbre courant.** Un chantier ne doit compter comme clos que si son statut clos est présent dans la branche où l'on est. Pour la branche courante, le disque fait foi, modifications non commitées comprises.
- **Statut, vue d'ensemble : la branche de base du chantier jugé.** Pour dire si un chantier est prêt ou bloqué, le statut de chacune de ses dépendances doit se juger dans sa branche de base, jamais dans l'arbre courant :
  - la base est la branche d'intégration de son premier EPIC ancêtre qui en déclare une, sinon la branche de référence ;
  - la branche de référence est la cible d'`origin/HEAD`, résolue vers sa ref de suivi, sinon la première qui existe de `origin/main`, `origin/master`, `main`, `master` ; une ref de suivi doit toujours être préférée à la branche locale du même nom ;
  - quand la base est la branche courante, son statut doit se lire dans l'arbre commité de `HEAD`, jamais sur le disque ;
  - une branche d'intégration manquante ou divergée de sa distante rend la base indisponible : elle ne doit jamais être remplacée par la branche de référence.
- **Coût : indépendant du nombre de branches et de chantiers.** Les appels git d'une vue d'ensemble ne doivent pas croître avec le nombre de branches ni de chantiers, à un nombre borné d'appels près par branche d'intégration utilisée ; une vérification qui compare le contenu d'une ref (refs supprimables, AC-12 de l'EPIC-73) doit se borner aux refs rattachées à un chantier `done`.

## Alternatives rejetées
- Le statu quo, l'ADR 0001 pour tout : la vue d'ensemble dépendrait de la branche où l'on est, et annoncerait prêt depuis une branche de chantier ce qui ne l'est pas sur la base où le travail commencera.
- Juger le statut d'une dépendance sur sa propre branche : on commencerait un chantier sans le code de sa dépendance dans sa base.
- Lire le disque quand la base est la branche courante : une dépendance passée à `done` sans commit serait annoncée livrée alors qu'aucun autre poste ne la voit.
- Replier sur la branche de référence quand la branche d'intégration est indisponible : on jugerait l'enfant d'un EPIC sur une base qui n'est pas la sienne, en silence.

## Conséquences
- Deux réponses peuvent différer pour un même chantier : `atelier status` juge dans l'arbre courant, `atelier list --ready` dans la branche de base. C'est voulu, mais il faut le savoir pour lire l'une à côté de l'autre.
- Une dépendance close et fusionnée en local sans avoir été poussée reste « pas dans la branche de base » tant que la ref de suivi existe et ne la contient pas : il faut pousser pour la voir livrée.
- Une dépendance close sur le disque sans commit, dans la branche de base courante, n'est pas livrée : la vue d'ensemble le signale comme non commité.
- Lire l'arbre commité de `HEAD` et résoudre `origin/HEAD` coûte quelques appels git de plus que l'ADR 0001, bornés et indépendants du nombre de chantiers.
- Tout nouvel outil qui agrège des chantiers applique la même règle : liens par union des branches, statut par l'arbre courant pour agir depuis la branche, par la branche de base pour juger ce qui peut commencer.
