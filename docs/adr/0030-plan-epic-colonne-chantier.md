# 0030. Le plan d'un EPIC est écrit une fois ; seuls sa colonne « Chantier » et les lots ajoutés en fin de tableau changent ensuite

- Date : 2026-12-10
- Chantiers d'origine : FEAT-108
<!-- Champs facultatifs, une ligne chacun, sous Chantiers d'origine :
- Décision prise le : AAAA-MM-JJ (ADR de rattrapage seulement : date de la décision d'origine)
- Remplace : NNNN (numéro d'un ADR, jamais une règle sans ADR : celle-ci se cite dans le Contexte) -->
<!-- Pas de statut écrit : l'emplacement du fichier le dit (proposé dans adr/ du chantier, rejeté dans adr/rejected/,
accepté dans le dossier des ADR, remplacé dans son sous-dossier superseded/). La Date est celle de l'acceptation,
posée par l'acceptation. Moins de 1 500 mots, dans la langue du projet. -->

## Contexte
<!-- Ce qui impose une décision : la contrainte, la règle antérieure remplacée si elle n'a pas d'ADR. -->
Un EPIC découpe sa vision en lots, dans le tableau « Lots » de son plan ; chaque lot devient un chantier enfant qui déclare son parent (`rel_parent`). La règle d'écriture du plan d'EPIC, jusqu'ici sans ADR, est dans `/atelier:plan` : il s'écrit une fois puis reste tel quel, les écarts allant dans `decisions.md` et la confrontation prévu / réalisé dans le bilan. Mais rien ne dit quel enfant réalise quel lot, alors que d'autres chantiers en ont besoin : signaler un EPIC mal relié à ses enfants, afficher le numéro de lot d'un enfant. Ce lien ne se connaît qu'après l'écriture du plan, à l'ouverture de chaque enfant.


## Décision
<!-- Une décision, un compromis : un « et » qui joint deux décisions qu'on pourrait défaire séparément en fait deux ADR.
Formule la règle voulue en « doit / ne doit jamais ». Ce que le code n'applique pas encore n'en est pas retiré et n'est
pas écrit ici. -->
- Le plan d'un EPIC doit porter, dans son tableau « Lots », une colonne « Chantier » qui donne les identifiants des chantiers qui réalisent chaque lot, ou rien. Tout enfant de l'EPIC, abandonné compris, doit y figurer, dans un seul lot, dont l'objectif doit concorder avec le sien ; un enfant ne doit jamais être rangé dans un lot qui ne le décrit pas. La concordance est un jugement : elle doit être proposée par l'agent et décidée par l'utilisateur, jamais calculée par la CLI, qui ne fait qu'écrire le choix. Un enfant abandonné reste inscrit : le lien compte dès qu'une version le déclare (ADR 0025), et un remplaçant reprend sa place par `rel_replaces`.
- Après son premier commit, le plan d'un EPIC ne doit changer qu'en deux points : la colonne « Chantier », et une ligne de lot ajoutée en fin de tableau pour un enfant dont aucun lot ne concorde ; une ligne existante du tableau ne doit jamais être réécrite hors de cette colonne. Ces changements doivent passer par la CLI, sauf ceux qu'elle n'offre pas (retirer un identifiant ou le changer de lot hors reprise, ajouter la colonne à un plan qui ne l'a pas) : ils se font à la main et doivent être tracés dans le `decisions.md` de l'EPIC.
- La colonne situe un enfant dans un lot ; elle ne doit jamais remplacer le rattachement, qui reste déclaré chez l'enfant (`rel_parent`).


## Alternatives rejetées
<!-- Au moins deux options écartées, dont le statu quo, chacune avec sa raison.
Option : raison. -->
- Statu quo (aucun lien écrit, lots et enfants rapprochés par leurs titres) : rapprochement à l'œil, invérifiable par la CLI ; les identifiants ajoutés à la main dans le texte des lots divergent sans que rien le signale.
- Numéro de lot dans l'en-tête de l'enfant (`epic_lot`) : le lien serait déclaré chez l'enfant comme les autres, mais un plan relu ne montrerait pas quels lots sont pris, et deux enfants pourraient déclarer le même lot sans que le plan le voie.
- Enfant rangé dans le lot « le moins éloigné » quand aucun ne concorde : le plan mentirait sur ce que réalise chaque lot.
- Enfant laissé hors du plan : le lien entre l'EPIC et l'enfant ne serait vérifiable que d'un côté.
- Colonne écrite à la main, contrôlée par `check-plan` : ce contrôle ne voit que la forme ; un identifiant bien formé mais faux (enfant d'un autre EPIC, faute de frappe) passerait, alors que la CLI vérifie que l'enfant existe, déclare l'EPIC et n'est pas déjà dans un autre lot.
- Plan d'EPIC entièrement réécrit au fil des enfants : le plan cesserait d'être la trace du découpage prévu, que le bilan confronte au réalisé.


## Conséquences
<!-- Ce que la règle implique, avec au moins une conséquence négative acceptée.
Aucun contenu de chantier : ni écart du code, ni plan d'action, ni correction ; ces suites vont dans le bilan du chantier. -->
- Le plan d'un EPIC dit quels chantiers réalisent chaque lot, lisible par un humain comme par la CLI.
- Le tableau des lots mêle le découpage prévu et des lots ajoutés en cours de route ; seuls `decisions.md` et le bilan de l'EPIC disent lesquels étaient prévus.
- Une même relation est écrite à deux endroits (le `rel_parent` de l'enfant et la cellule du plan) : ils peuvent diverger, ce qu'un contrôle doit signaler.
- Deux enfants ouverts en parallèle sur des branches différentes s'inscrivent dans le même plan sans se voir tant que l'un n'a pas fusionné ; un conflit de fusion peut en résulter, et sa résolution ne doit garder que des écritures permises.
- Certaines écritures permises n'ont pas de commande (retrait ou déplacement hors reprise, ajout de la colonne) : faites à la main, elles ne sont contrôlées par rien d'autre que la revue.
- Limite (ADR 0004) : rien n'empêche ni ne signale une édition à la main bien formée du plan ; la revue la voit.
- Un plan d'EPIC sans la colonne est un plan à corriger, pas un ancien format à lire.

