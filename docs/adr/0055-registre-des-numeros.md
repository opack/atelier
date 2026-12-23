# 0055. Les numéros de chantier et d’ADR se réservent dans une branche registre, par la CLI

- Date : 2026-12-22
- Chantiers d'origine : FEAT-125
- Remplace : 0047
<!-- Champs facultatifs, une ligne chacun, sous Chantiers d'origine :
- Décision prise le : AAAA-MM-JJ (ADR de rattrapage seulement : date de la décision d'origine)
- Remplace : NNNN (numéro d'un ADR, jamais une règle sans ADR : celle-ci se cite dans le Contexte) -->
<!-- Pas de statut écrit : l'emplacement du fichier le dit (proposé dans adr/ du chantier, rejeté dans adr/rejected/,
accepté dans le dossier des ADR, remplacé dans son sous-dossier superseded/). La Date est celle de l'acceptation,
posée par l'acceptation. Moins de 1 500 mots, dans la langue du projet. -->

## Contexte
<!-- Ce qui impose une décision : la contrainte, la règle antérieure remplacée si elle n'a pas d'ADR. -->
Le numéro d'un chantier et celui d'un ADR valent le plus grand numéro visible plus un : dans l'arbre courant, les branches et les sujets de commit récupérés. Deux sessions ou deux clones qui numérotent dans le même intervalle obtiennent le même numéro : c'est arrivé à l'ADR 0032, pris à la fois par FEAT-107 et FEAT-89. L'ADR 0047 réduit la fenêtre pour les ADR (récupération du remote, puis push de l'ADR vide dès sa création), sans la fermer : rien ne vérifie l'intervalle entre la récupération et le push. Pour les chantiers, l'identifiant n'est poussé qu'avec le brouillon de la spec, à la fin du cadrage. Ces numéros ne se corrigent pas après coup, puisque journaux, plans, specs et ADR les citent (ADR 0014).

Il faut une source où réserver un numéro soit atomique. Un push git sans force sur une branche l'est : il est refusé si la branche a avancé depuis la lecture. Une session cloud peut pousser toute branche sous `refs/heads/`, mais aucune ref hors de cet espace.

## Décision
<!-- Une décision, un compromis : un « et » qui joint deux décisions qu'on pourrait défaire séparément en fait deux ADR.
Formule la règle voulue en « doit / ne doit jamais ». Ce que le code n'applique pas encore n'en est pas retiré et n'est
pas écrit ici. -->
- Les numéros de chantier (compteur commun à tous les types) et les numéros d'ADR doivent être réservés dans un registre : une branche longue `atelier`, sur le remote de la branche par défaut du dépôt qui porte les chantiers (le compagnon s'il y en a un, jamais le dépôt du code), quelle que soit la branche courante, qui ne contient qu'un fichier par compteur. Une branche `atelier` qui n'a pas exactement cette forme ne doit être ni lue comme un registre ni poussée.
- Réserver doit se faire par un commit qui part de la pointe distante de la branche, ne change que le compteur concerné, porte dans son sujet le numéro réservé et le titre, et se pousse sans force ; seul un push refusé parce que la branche a avancé doit faire recommencer depuis une nouvelle lecture, dans un nombre de tentatives et une durée bornés.
- La réservation doit être faite d'un bout à l'autre par une commande de la CLI (récupération, commit construit sans toucher à l'index, à l'arbre de travail ni à `HEAD`, push, nouvelles tentatives), sans demander, qui rend le numéro réservé.
- Une fois la branche créée, elle doit être la seule source des numéros tant qu'elle est lisible ; sa création doit poser chaque compteur au plus grand numéro trouvé par les sources antérieures, lues dans l'arbre courant, les branches connues et toutes les branches du remote (dossiers de chantier, sujets de commit et noms de branche pour les chantiers ; dossier des ADR et dossiers `adr/` des chantiers, sous-dossiers compris, pour les ADR).
- Sans registre lisible, le numéro donné doit dépasser la ref de suivi du registre si elle existe, sinon le plus grand numéro de ces sources antérieures, ainsi que les numéros en attente du clone.
- Atelier ne doit jamais forcer ni supprimer cette branche.
- Quand un remote existe, un numéro donné sans réservation doit être noté dans le clone et rattrapé à la poussée réussie suivante sur le registre ; une collision doit être signalée, avec le commit qui a pris le numéro quand il existe ; le rattrapage ne doit jamais renuméroter ni écrire à la place de l'utilisateur.
- Un identifiant de chantier fourni par l'utilisateur ne doit être accepté que s'il reprend une réservation sans chantier, après confirmation explicite de l'utilisateur, ou, sans registre lisible, avec un avertissement qui dit qu'il n'est pas vérifié ; il ne doit jamais faire avancer le compteur au-delà du prochain numéro visible.
- L'absence de remote ou l'échec de la réservation ne doivent jamais bloquer l'ouverture d'un chantier ni la création d'un ADR ; l'échec de la réservation, ou l'absence de remote choisi quand le dépôt en a, doit être signalé : le numéro n'est alors pas réservé.
- Le remote du dépôt qui porte les ADR doit être récupéré une fois au début de l'acceptation d'un ADR, avant le premier contrôle de son numéro ; ni son absence ni l'échec de la récupération ne doivent bloquer l'acceptation : ils doivent être signalés.
- Un numéro ne doit jamais être réutilisé, ni un trou comblé : un ADR réservé dont on ne veut plus se rejette, il ne se supprime jamais. Un ADR doit se citer par son numéro, jamais par son chemin.

## Alternatives rejetées
<!-- Au moins deux options écartées, dont le statu quo, chacune avec sa raison.
Option : raison. -->
- Le statu quo de l'ADR 0047 (récupération, puis push de l'ADR vide ; brouillon de spec poussé à la fin du cadrage pour un chantier) : la fenêtre de collision reste ouverte, longue pour les chantiers, et la collision se découvre tard.
- Réserver par un commit vide sur la branche du chantier, vérifier, puis lâcher le numéro s'il est porté ailleurs (ADR 0053 et 0054, protocole de FEAT-124, abandonné) : il dépend de la vie des branches de chantier (suppression des branches de réservation, commits vides qui restent sur une branche gardée, doubles abandons) et laisse des commits vides dans l'historique.
- Une ref git dédiée par numéro, hors `refs/heads/` : une session cloud ne peut pas la pousser.
- Un fichier registre dans la branche par défaut : chaque chantier le modifierait, source de conflits de fusion, et une session cloud ne pousse pas sur la branche par défaut.
- Un identifiant provisoire local (`FEAT-x1`), renommé une fois en ligne par une commande de synchronisation : l'identifiant est cité partout (dossier, spec, branche et son champ `branch:`, pointeur, sujets de commit, journal, ADR, relations), et chaque séance hors ligne finirait par un renommage.
- Un filet qui rattrape les numéros donnés sans réservation par les noms de branche et les dossiers visibles : il ne voit ni un autre clone dont la branche n'est pas poussée, ni une branche dont le nom ne porte pas l'identifiant, ni le compagnon, et une collision manquée se corrige à la main.
- Laisser la skill enchaîner récupération, commit et push avec des valeurs de la CLI, comme le veut la raison de l'ADR 0026 (les commandes git qui agissent suivent un accord que la skill recueille) : la réservation y fait exception, parce que son push ne porte que des commits de registre, jamais du contenu de l'utilisateur, et qu'une boucle de tentatives par allers-retours entre la skill et la CLI serait plus longue et plus fragile.
- Les numéros d'un outil de tickets : un petit chantier de suite ou une tâche technique n'y est pas toujours.

## Conséquences
<!-- Ce que la règle implique, avec au moins une conséquence négative acceptée.
Aucun contenu de chantier : ni écart du code, ni plan d'action, ni correction ; ces suites vont dans le bilan du chantier. -->
- Tant que la branche n'est ni réécrite ni supprimée, deux réservations réussies ne donnent jamais le même numéro ; quand elle réussit, la réservation précède tout document qui cite le numéro.
- Le registre se lit dans l'historique de la branche : qui a pris quel numéro, quand, pour quel titre.
- Coût : un push par réservation, qui porte aussi les rattrapages, une branche de plus sur le remote, et une commande de numérotation qui dépend du réseau ; une CI déclenchée par tout push doit exclure la branche.
- Coût : la protection de la branche contre la réécriture et la suppression relève de l'hébergeur, et elle ne doit rien exiger d'autre (ni PR ni statut de CI) ; sans elle, quiconque peut pousser sur le remote peut la réécrire.
- Coût : un numéro réservé puis abandonné reste un trou.
- Coût : sans remote, sans remote choisi, ou quand la récupération ou le push échoue, rien n'est réservé : si un autre prend le même numéro avant le rattrapage, la collision est signalée au rattrapage, et se corrige à la main ; un clone qui ne se reconnecte jamais ne la signale pas, et elle se découvre à l'acceptation ou à la fusion.
- Coût : une branche `atelier` supprimée puis recréée repart du plus grand numéro visible ; les numéros réservés et jamais utilisés depuis peuvent être redonnés.
