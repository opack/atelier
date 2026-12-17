# 0052. use et move récupèrent le remote une seule fois, et seulement quand le chantier ou sa branche est introuvable

- Date :
- Chantiers d'origine : FIX-123
<!-- Champs facultatifs, une ligne chacun, sous Chantiers d'origine :
- Décision prise le : AAAA-MM-JJ (ADR de rattrapage seulement : date de la décision d'origine)
- Remplace : NNNN (numéro d'un ADR, jamais une règle sans ADR : celle-ci se cite dans le Contexte) -->
<!-- Pas de statut écrit : l'emplacement du fichier le dit (proposé dans adr/ du chantier, rejeté dans adr/rejected/,
accepté dans le dossier des ADR, remplacé dans son sous-dossier superseded/). La Date est celle de l'acceptation,
posée par l'acceptation. Moins de 1 500 mots, dans la langue du projet. -->

## Contexte
<!-- Ce qui impose une décision : la contrainte, la règle antérieure remplacée si elle n'a pas d'ADR. -->
L'ADR 0050 fait de la branche officielle une lecture des refs connues localement : sans elles, un chantier est « introuvable », et `use` comme `move` refusent en conseillant un `git fetch` à la main. Ses conséquences le disent : « `move` ne récupère pas le remote ».

Ce conseil échoue systématiquement dans une session cloud : le clone neuf ne connaît que sa branche, et l'agent qui reçoit le refus doit relancer la commande après un fetch qu'il aurait pu ne jamais faire. Le refus est inutile là où `use` sert le plus.

L'ADR 0026 confie à la CLI les valeurs tirées de git et laisse aux skills les commandes git qui agissent ; son alternative rejetée était de « confier à la CLI les commandes git qui agissent ». La récupération est une commande git qui agit, mais sur les seules refs distantes : elle ne touche ni l'arbre, ni les branches locales, ni le remote, et n'attend aucun accord de l'utilisateur. La rendre à la skill comme une action imposerait une seconde passe de la commande pour un geste sans décision.

## Décision
<!-- Une décision, un compromis : un « et » qui joint deux décisions qu'on pourrait défaire séparément en fait deux ADR.
Formule la règle voulue en « doit / ne doit jamais ». Ce que le code n'applique pas encore n'en est pas retiré et n'est
pas écrit ici. -->
Quand la règle de l'ADR 0050 rend « introuvable » (chantier inconnu des refs, branche officielle introuvable, branche déclarée par le compagnon absente du projet, cible de `move` absente des refs connues), `use` et `move` doivent récupérer eux-mêmes le remote, puis relire les refs et décider à nouveau, avant tout refus et avant tout déplacement « remède ».

Bornes de la règle :
- Ils ne doivent jamais récupérer quand le chantier et sa branche sont trouvés du premier coup, ni plus d'une fois par commande.
- Le remote doit être celui que désigne la règle du remote (ADR 0028). Sans remote, ou avec plusieurs remotes sans choix possible, ils ne doivent rien récupérer.
- La récupération doit se faire sans invite d'identifiants et dans un délai borné ; un échec ou un délai dépassé doit se dire, jamais se taire.
- Ils ne doivent jamais récupérer ni tirer le compagnon (ADR 0018) : seul le projet est récupéré.
- Ils ne doivent jamais élaguer de ref distante : elles servent de preuve de contenu (ADR 0029).
- Ils ne doivent jamais approfondir d'office un clone superficiel ; un refus fondé sur un test d'ancêtre y conseille `git fetch --unshallow`.

## Alternatives rejetées
<!-- Au moins deux options écartées, dont le statu quo, chacune avec sa raison.
Option : raison. -->
- Statu quo, un refus qui conseille `git fetch` : échec systématique dans un clone neuf, et un aller-retour de l'agent pour un geste sans décision.
- Une action `fetch` rendue à la skill (ADR 0026 à la lettre) : une seconde passe de la commande, et une skill qui oublie le fetch retombe dans le statu quo.
- Récupérer à chaque `use` : un accès réseau à chaque rattachement, et un échec hors ligne là où les refs locales suffisaient.
- Récupérer avec élagage (`--prune`, ou `fetch.prune` du dépôt) : des refs distantes supprimées en silence, alors que `/atelier:branches` s'en sert comme preuve.
- Approfondir d'office un clone superficiel : un téléchargement lourd sans accord, pour un cas rare.

## Conséquences
<!-- Ce que la règle implique, avec au moins une conséquence négative acceptée.
Aucun contenu de chantier : ni écart du code, ni plan d'action, ni correction ; ces suites vont dans le bilan du chantier. -->
- Sur le chemin introuvable seulement, une commande peut attendre la durée du délai, et refuse hors ligne avec l'erreur de git.
- Les refs distantes du dépôt avancent par effet de bord : `list`, `branches` et la vue d'ensemble les voient ensuite.
- Un clone limité à une branche (`--single-branch`) ne trouve toujours pas la branche : sa configuration de récupération ne la ramène pas.
- La conséquence « `move` ne récupère pas le remote » de l'ADR 0050 vaut désormais hors du chemin introuvable seulement : depuis une ref distante périmée mais trouvée, `move` peut toujours rendre la branche ambiguë.
- L'alternative rejetée par l'ADR 0026 est rouverte pour ce seul geste : toute autre commande git qui agit reste à la skill.
