# 0032. Un réglage propre à l'utilisateur vit dans les options du plugin, un réglage du projet dans .claude/atelier.json

- Date :
- Chantiers d'origine : FEAT-107
<!-- Champs facultatifs, une ligne chacun, sous Chantiers d'origine :
- Décision prise le : AAAA-MM-JJ (ADR de rattrapage seulement : date de la décision d'origine)
- Remplace : NNNN (numéro d'un ADR, jamais une règle sans ADR : celle-ci se cite dans le Contexte) -->
<!-- Pas de statut écrit : l'emplacement du fichier le dit (proposé dans adr/ du chantier, rejeté dans adr/rejected/,
accepté dans le dossier des ADR, remplacé dans son sous-dossier superseded/). La Date est celle de l'acceptation,
posée par l'acceptation. Moins de 1 500 mots, dans la langue du projet. -->

## Contexte
Atelier a deux lieux de réglage : `.claude/atelier.json`, commité dans le dépôt et partagé par tous ceux qui y travaillent, et les options du plugin (`userConfig` de `plugin.json`), propres à chaque utilisateur et valables dans tous ses projets. Les modèles et efforts des sous-agents et le pied de réponse (`status_footer`) sont déjà des options du plugin, sans qu'une règle écrite dise pourquoi. FEAT-107 ajoute le format du titre de session, et la question se reposera à chaque nouveau réglage.

## Décision
Un réglage qui exprime une préférence de l'utilisateur (affichage, confort, coût de ses sessions) doit vivre dans les options du plugin. Un réglage qui engage le projet (process, conventions, documents, contrôles) doit vivre dans `.claude/atelier.json`. Un même réglage ne doit jamais exister aux deux endroits.

## Alternatives rejetées
- Statu quo, au cas par cas : chaque chantier rouvre le débat, et un réglage personnel finit dans le dépôt où il s'impose à toute l'équipe.
- Tout dans `.claude/atelier.json` : une préférence d'affichage d'un développeur deviendrait la règle de tous, et se commiterait.
- Les deux endroits, l'utilisateur l'emportant sur le projet : deux sources pour une même valeur, et des comportements différents d'un poste à l'autre pour un réglage de process.

## Conséquences
- Chaque développeur règle son affichage sans toucher au dépôt, et le réglage le suit dans tous ses projets.
- Un réglage d'utilisateur ne peut pas être fixé pour toute une équipe par le dépôt : un projet qui voudrait imposer un format de titre ne le peut pas.
- Les options du plugin ne se lisent que là où Claude Code les fournit (hooks, contenu des skills) : un réglage d'utilisateur reste hors de portée d'une commande lancée seule dans un terminal, sauf à le passer en argument.
