# 0032. Un réglage propre à l'utilisateur vit dans les options du plugin, un réglage du projet dans .claude/atelier.json

- Date : 2026-12-15
- Chantiers d'origine : FEAT-107
- Remplacée par : 0062
<!-- Champs facultatifs, une ligne chacun, sous Chantiers d'origine :
- Décision prise le : AAAA-MM-JJ (ADR de rattrapage seulement : date de la décision d'origine)
- Remplace : NNNN (numéro d'un ADR, jamais une règle sans ADR : celle-ci se cite dans le Contexte) -->
<!-- Pas de statut écrit : l'emplacement du fichier le dit (proposé dans adr/ du chantier, rejeté dans adr/rejected/,
accepté dans le dossier des ADR, remplacé dans son sous-dossier superseded/). La Date est celle de l'acceptation,
posée par l'acceptation. Moins de 1 500 mots, dans la langue du projet. -->

## Contexte
Atelier a deux lieux de réglage : `.claude/atelier.json` de la racine d'atelier (le dépôt, ou son compagnon : ADR 0016), commité et partagé par tous ceux qui y travaillent, et les options du plugin (`userConfig` de `plugin.json`), que chaque utilisateur règle pour lui-même. Les modèles et efforts des sous-agents et le pied de réponse (`status_footer`) sont déjà des options du plugin, sans qu'une règle écrite dise pourquoi. FEAT-107 ajoute le format du titre de session, et la question se reposera à chaque nouveau réglage. Le cadre d'EPIC-14 prévoit aussi une langue de l'utilisateur (ADR 0009, FEAT-63), qui gouverne tous les messages de la CLI ; or Claude Code ne transmet les options du plugin qu'aux hooks et au contenu des skills, jamais aux commandes que l'agent lance par l'outil Bash.

## Décision
Un réglage engage le projet s'il change ce que le dépôt reçoit (documents, commits, PR) ou ce qu'un contrôle accepte ou refuse : il doit vivre dans `.claude/atelier.json`. Tout autre réglage est une préférence de l'utilisateur (affichage, confort, coût de ses sessions) : il doit être déclaré comme option du plugin, et ne doit jamais être lu dans `.claude/atelier.json`. Un même réglage ne doit jamais exister aux deux endroits ; un réglage de l'utilisateur peut en revanche avoir pour défaut un réglage distinct du projet (la langue de l'utilisateur, qui vaut par défaut celle du projet : ADR 0009).

Exception : un réglage de l'utilisateur que la CLI doit lire à chaque appel, y compris dans les commandes que l'agent lance lui-même, vit dans une variable d'environnement des réglages de l'utilisateur (`env` de son `~/.claude/settings.json`). La langue de l'utilisateur en est le cas connu (`ATELIER_LANG`, cadre d'EPIC-14).

La règle porte sur les réglages ; l'état d'atelier (registre des compagnons, ADR 0020 ; état local `.atelier/`) n'en relève pas.

## Alternatives rejetées
- Statu quo, au cas par cas : chaque chantier rouvre le débat, et un réglage personnel finit dans le dépôt où il s'impose à toute l'équipe.
- Tout dans `.claude/atelier.json` : une préférence d'affichage d'un développeur deviendrait la règle de tous, et se commiterait.
- Les deux endroits, l'utilisateur l'emportant sur le projet : deux sources pour une même valeur, et des comportements différents d'un poste à l'autre pour un réglage de process.
- Toute préférence en variable d'environnement des réglages de l'utilisateur : lisible partout, mais sans l'interface de `/plugin configure`, sans type ni liste de valeurs, et posable aussi dans un `.claude/settings.json` commité ; réservée aux seuls réglages que la CLI lit à chaque appel.

## Conséquences
- Chaque développeur règle son affichage sans toucher au dépôt, et le réglage le suit dans tous ses projets.
- Atelier n'offre aucun moyen de fixer un réglage d'utilisateur pour un projet ; ce que Claude Code permet au niveau d'un projet ne relève pas d'atelier.
- Les options du plugin ne se lisent que là où Claude Code les fournit (hooks, contenu des skills) : un réglage d'utilisateur reste hors de portée d'une commande lancée seule dans un terminal, sauf à le passer en argument.
- La langue de l'utilisateur ne sera pas une option du plugin : FEAT-63 la lira dans `ATELIER_LANG`, comme le prévoit le cadre d'EPIC-14, et n'aura pas à la passer en argument à chaque appel de la CLI.
