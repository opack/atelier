# 0053. Un numéro de chantier ou d'ADR se réserve par un push dès son choix, se vérifie aussitôt après, et se lâche s'il est porté ailleurs

- Date :
- Chantiers d'origine : FEAT-124
- Remplace : 0047
<!-- Champs facultatifs, une ligne chacun, sous Chantiers d'origine :
- Décision prise le : AAAA-MM-JJ (ADR de rattrapage seulement : date de la décision d'origine)
- Remplace : NNNN (numéro d'un ADR, jamais une règle sans ADR : celle-ci se cite dans le Contexte) -->
<!-- Pas de statut écrit : l'emplacement du fichier le dit (proposé dans adr/ du chantier, rejeté dans adr/rejected/,
accepté dans le dossier des ADR, remplacé dans son sous-dossier superseded/). La Date est celle de l'acceptation,
posée par l'acceptation. Moins de 1 500 mots, dans la langue du projet. -->

## Contexte
<!-- Ce qui impose une décision : la contrainte, la règle antérieure remplacée si elle n'a pas d'ADR. -->
Le numéro d'un chantier et celui d'un ADR sont le plus grand numéro visible plus un (ADR 0047 pour les ADR, `atelier next-id` pour les chantiers). Récupérer le remote puis pousser la réservation réduit la fenêtre de collision, sans la fermer : rien ne vérifie, après le push, qu'un autre n'a pas pris le même numéro dans l'intervalle, et une collision ne se découvre qu'à l'acceptation, à la clôture ou à la fusion. Pour les chantiers, la réservation n'a même lieu qu'à la fin du cadrage de la spec, souvent plus d'une heure après le choix du numéro (l'ADR 0047 dit à tort qu'elle a lieu aussitôt).

Une source de numéros centrale et atomique, une ref git dédiée créée à condition qu'elle n'existe pas, a été essayée : une session cloud ne peut pousser que sa propre branche, la ref y est refusée (push et API GitHub, le 2026-12-17). Cet ADR réénonce toute la règle de l'ADR 0047 et y ajoute la vérification, la règle d'abandon et la réservation immédiate des identifiants de chantier.


## Décision
<!-- Une décision, un compromis : un « et » qui joint deux décisions qu'on pourrait défaire séparément en fait deux ADR.
Formule la règle voulue en « doit / ne doit jamais ». Ce que le code n'applique pas encore n'en est pas retiré et n'est
pas écrit ici. -->
- Le numéro d'un nouvel ADR doit être le plus grand numéro trouvé dans le dossier des ADR et dans les dossiers `adr/` des chantiers, sous-dossiers compris, dans l'arbre courant et toutes les branches connues, plus un ; celui d'un nouveau chantier, le plus grand numéro trouvé dans les dossiers de chantier, les sujets de commit et les noms de branche, tous préfixes confondus, plus un.
- Le remote du dépôt qui porte les documents doit être récupéré juste avant de prendre un numéro, et, pour un ADR, une fois au début de son acceptation, avant le premier contrôle de son numéro.
- Le numéro doit être réservé par un commit poussé aussitôt choisi, sans interaction entre le choix et la vérification : pour un chantier, un commit vide, sur une branche dont le nom ou avec un sujet dont la forme porte l'identifiant de façon lisible par la numérotation, avant la création de son dossier ; pour un ADR, l'ADR tel que créé, seul.
- Après ce push, le remote doit être récupéré de nouveau, et une commande de la CLI doit dire si une autre branche porte le même numéro, quel que soit le préfixe. Dans un compagnon, qui n'est pas partagé, il n'y a ni vérification ni abandon.
- Un porteur qui voit un autre porteur de son numéro doit le lâcher, puis en reprendre un après un délai aléatoire tiré par la CLI, trois tentatives au plus avant de rendre la main à l'utilisateur. Un identifiant fourni par l'utilisateur n'est jamais lâché sans lui.
- Un numéro lâché ne doit laisser aucun document : un chantier n'a encore ni dossier ni spec, et un ADR lâché, encore vide, est recréé sous un numéro libre. Hors ce cas, un ADR réservé dont on ne veut plus se rejette et ne se supprime jamais, et un numéro encore visible ne doit jamais être réutilisé ni un trou comblé.
- Ni la récupération, ni le push, ni la vérification ne doivent bloquer la numérotation ni l'acceptation d'un ADR ; leur absence ou leur échec doit être signalé : le numéro n'est alors pas réservé.
- Un ADR doit se citer par son numéro, jamais par son chemin.

## Alternatives rejetées
<!-- Au moins deux options écartées, dont le statu quo, chacune avec sa raison.
Option : raison. -->
- Réserver un chantier par le commit de sa spec, puis renommer dossier et branche quand le numéro est lâché : le champ `branch:` ne change que par `atelier move` (ADR 0050), et un renommage laisse un dossier en double ou pousse sous l'ancien nom.
- Le statu quo de l'ADR 0047 (réservation sans vérification, et pour les chantiers à la fin du cadrage) : la collision reste possible et ne se découvre que tard, quand des documents citent déjà le numéro.
- Une ref git dédiée par numéro (`refs/atelier/...`), créée à condition qu'elle n'existe pas : atomique, mais une session cloud ne peut pas la pousser ; la garder à côté de la règle actuelle ferait deux systèmes de réservation qui peuvent diverger.
- Les numéros d'un outil de tickets : un petit chantier de suite ou une tâche technique n'y est pas toujours.
- Un fichier registre des numéros sur la branche par défaut : un commit sur cette branche à chaque réservation, et des conflits de fusion.
- Départager deux porteurs par la date de leur commit : un porteur qui a déjà vérifié sans rien voir peut perdre ensuite face à un commit plus ancien poussé plus tard, et deux porteurs garderaient le numéro.
- Faire récupérer et pousser par la CLI : l'ADR 0026 réserve à la skill les commandes git qui agissent.


## Conséquences
<!-- Ce que la règle implique, avec au moins une conséquence négative acceptée.
Aucun contenu de chantier : ni écart du code, ni plan d'action, ni correction ; ces suites vont dans le bilan du chantier. -->
- Deux porteurs ne peuvent plus garder le même numéro tant que la récupération, le push et la vérification ont lieu : celui qui garde n'a vu personne, l'autre a poussé après lui et le voit.
- La collision se règle à l'ouverture du chantier ou à la création de l'ADR, quand rien ne cite encore le numéro.
- Coût : une récupération du remote de plus par numéro, et un push plus tôt.
- Coût : un numéro lâché laisse un trou quand son commit reste (branche gardée, en cloud ou en local) ; supprimé avec sa branche de réservation, il redevient libre.
- Coût : face à une session cloud, dont le commit vide lâché reste visible, une collision se termine souvent par un double abandon et une tentative de plus.
- Coût : si deux porteurs poussent avant que l'un vérifie, les deux lâchent et réessaient ; après trois échecs, l'utilisateur tranche.
- Coût : un commit vide de plus par chantier ; en session cloud, celui d'un numéro lâché reste dans l'historique de la branche de session.
- Coût : un clone qui ne récupère pas toutes les branches du remote ne voit pas les autres porteurs ; la garantie n'y vaut pas.
- Coût : sans remote, sur une branche qui ne se pousse pas ou quand la récupération ou le push échoue, rien n'est réservé : la collision redevient possible et se découvre comme avant.
- Coût : si deux ADR en double sont déjà en vigueur, la règle ne prévoit aucune sortie.
- Une branche supprimée sans avoir été fusionnée libère ses numéros, qui peuvent être redonnés.

