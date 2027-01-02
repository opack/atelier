# 0062. Un réglage de l'utilisateur vit dans les options du plugin, un réglage du projet dans .claude/atelier.json, et le plan d'un chantier peut remplacer les modèles et efforts de l'utilisateur

- Date : 2026-12-28
- Chantiers d'origine : FEAT-134
- Remplace : 0032
<!-- Champs facultatifs, une ligne chacun, sous Chantiers d'origine :
- Décision prise le : AAAA-MM-JJ (ADR de rattrapage seulement : date de la décision d'origine)
- Remplace : NNNN (numéro d'un ADR, jamais une règle sans ADR : celle-ci se cite dans le Contexte) -->
<!-- Pas de statut écrit : l'emplacement du fichier le dit (proposé dans adr/ du chantier, rejeté dans adr/rejected/,
accepté dans le dossier des ADR, remplacé dans son sous-dossier superseded/). La Date est celle de l'acceptation,
posée par l'acceptation. Moins de 1 500 mots, dans la langue du projet. -->

## Contexte
Atelier a deux lieux de réglage : `.claude/atelier.json` de la racine d'atelier (le dépôt, ou son compagnon), commité et partagé, et les options du plugin (`userConfig` de `plugin.json`), que chaque utilisateur règle pour lui-même. L'ADR 0032 range le coût des sessions parmi les préférences de l'utilisateur : les modèles et efforts des sous-agents ne vivent donc que dans les options, valables pour tous ses projets.

Or la difficulté varie d'une tranche à l'autre d'un même chantier. Elle se voit à la conception, et l'autopilote enchaîne ensuite les étapes sans que personne ne choisisse un modèle. Il manque un lieu pour un choix propre à une tranche. Le plan du chantier s'y prête, mais il est commité : un choix qui y est inscrit s'impose à quiconque reprend le chantier, ce que l'ADR 0032 interdit.

Claude Code ne transmet les options du plugin qu'aux hooks et au contenu des skills, jamais aux commandes que l'agent lance par l'outil Bash. Cet ADR réénonce toute la règle de l'ADR 0032 et n'y ajoute que le choix inscrit au plan. Les renvois à l'ADR 0032 dans les ADR en vigueur, dont le 0065, valent pour celui-ci.

## Décision
- Un réglage engage le projet s'il change ce que le dépôt reçoit (documents, commits, PR) ou ce qu'un contrôle accepte ou refuse : il doit vivre dans `.claude/atelier.json`. Tout autre réglage est une préférence de l'utilisateur (affichage, confort, coût de ses sessions) : il doit être déclaré comme option du plugin, sauf les deux exceptions ci-dessous, et ne doit jamais être lu dans `.claude/atelier.json`.
- Un même réglage ne doit jamais exister à ces deux endroits. Un réglage de l'utilisateur peut en revanche avoir pour défaut un réglage distinct du projet (la langue de l'utilisateur, qui vaut par défaut celle du projet : ADR 0056).
- Exception : le plan d'un chantier peut remplacer le modèle et l'effort des sous-agents que lancent les étapes d'une tranche ou la revue du chantier (pas celui par lequel l'enchaîneur mène une étape), pour cette tranche ou cette revue seulement. Ce choix doit être validé avec le plan, par qui valide le plan au niveau de supervision du chantier (ADR 0064) ; validé par l'IA, il doit être consigné dans le journal des décisions. Une fois le plan validé, l'IA ne doit jamais changer un choix sans l'accord de l'utilisateur, à aucun niveau, et n'a pas à s'arrêter pour le proposer. Cette règle complète la table de l'ADR 0064 d'un sujet qu'elle ne nomme pas : changer un modèle ou un effort du plan validé revient à l'humain à tous les niveaux, parce que cela engage un coût ; ce n'est pas un écart au plan au sens de cette table. Le choix du plan l'emporte sur l'option du plugin et cède à l'argument de la commande. La commande qui l'applique doit l'annoncer comme venant du plan, et dire quand il écarte une option réglée. Aucune autre préférence de l'utilisateur ne doit se lire dans un document de chantier.
- Exception : un réglage de l'utilisateur que la CLI doit lire à chaque appel, y compris dans les commandes que l'agent lance lui-même, doit vivre dans une variable d'environnement des réglages de l'utilisateur (`env` de son `~/.claude/settings.json`). La langue de l'utilisateur en est le cas connu (`ATELIER_LANG`, cadre d'EPIC-14).

La règle porte sur les réglages ; l'état d'atelier (registre des compagnons, ADR 0020 ; état local `.atelier/`) n'en relève pas.

## Alternatives rejetées
- Statu quo, modèles et efforts dans les seules options du plugin : l'utilisateur doit penser à passer un argument au bon moment, et ne le peut pas du tout sous l'autopilote.
- L'option du plugin l'emporte sur le plan : un choix fait pour une tranche précise céderait à une préférence générale, et resterait sans effet chez qui a réglé ses options.
- L'accord de l'utilisateur exigé pour chaque choix, même quand l'IA valide le plan : il ajouterait un arrêt au niveau qui n'en veut aucun à la conception, ou priverait ce niveau des choix par tranche.
- Un choix local, hors du dépôt (`.atelier/`) : il n'engagerait personne d'autre, mais se perdrait d'un poste ou d'une session cloud à l'autre, et ne se relirait pas avec le plan.
- Un défaut de projet dans `.claude/atelier.json` : il imposerait le coût d'un développeur à tous les chantiers, sans tenir compte de la difficulté des tranches.
- Un même réglage aux deux endroits, l'utilisateur l'emportant sur le projet : deux sources pour une même valeur, et des comportements différents d'un poste à l'autre pour un réglage de process.
- Toute préférence en variable d'environnement : lisible partout, mais sans l'interface de `/plugin configure`, sans type ni liste de valeurs, et posable aussi dans un `.claude/settings.json` commité ; réservée aux réglages que la CLI lit à chaque appel.

## Conséquences
- Le choix se fait une fois, à la conception, et les étapes suivent, autopilote compris.
- Coût accepté : qui reprend le chantier d'un autre subit ses choix de modèle, donc leur coût. Il en est averti, et peut y déroger par un argument là où la commande en accepte un, sinon en changeant le plan.
- Coût accepté : quand la supervision confie la validation du plan à l'IA, elle peut retenir seule un modèle plus coûteux ; le journal le montre, et l'utilisateur peut changer le plan.
- Coût accepté : un modèle nommé au plan peut ne pas être disponible pour qui reprend le chantier ; l'étape s'arrête alors jusqu'au changement du plan, ou à un argument là où la commande en accepte un.
- Chaque développeur règle son affichage et ses défauts sans toucher au dépôt, et ils le suivent dans tous ses projets.
- Hors du plan d'un chantier, atelier n'offre aucun moyen de fixer un réglage d'utilisateur pour un projet ; ce que Claude Code permet à ce niveau ne relève pas d'atelier.
- Une option du plugin reste hors de portée d'une commande lancée seule dans un terminal, sauf à la passer en argument.
