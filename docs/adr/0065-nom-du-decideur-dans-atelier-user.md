# 0065. Le nom de l'humain qui décide vient d'ATELIER_USER, jamais de git

- Date : 2026-12-23
- Chantiers d'origine : FIX-104
<!-- Champs facultatifs, une ligne chacun, sous Chantiers d'origine :
- Décision prise le : AAAA-MM-JJ (ADR de rattrapage seulement : date de la décision d'origine)
- Remplace : NNNN (numéro d'un ADR, jamais une règle sans ADR : celle-ci se cite dans le Contexte) -->
<!-- Pas de statut écrit : l'emplacement du fichier le dit (proposé dans adr/ du chantier, rejeté dans adr/rejected/,
accepté dans le dossier des ADR, remplacé dans son sous-dossier superseded/). La Date est celle de l'acceptation,
posée par l'acceptation. Moins de 1 500 mots, dans la langue du projet. -->

## Contexte
<!-- Ce qui impose une décision : la contrainte, la règle antérieure remplacée si elle n'a pas d'ADR. -->
Atelier écrit le nom de la personne qui a signé une spec ou accepté un ADR (ADR 0003 et 0013). Ce nom venait de `git config user.name`, qui désigne l'auteur des commits : dans une session cloud, c'est l'agent.

L'ADR 0032 dit où vit un réglage : dans `.claude/atelier.json` s'il change ce que le dépôt reçoit ou ce qu'un contrôle accepte ou refuse, sinon chez l'utilisateur. Le nom de celui qui décide n'est pas un réglage au sens de cet ADR, même s'il finit dans les documents : ni le projet ni l'utilisateur n'y choisit un comportement d'atelier. C'est un fait sur celui qui agit, comme la date du jour. L'ADR 0032 reste donc entier et ne dit pas où lire ce nom ; il faut le décider ici.

## Décision
<!-- Une décision, un compromis : un « et » qui joint deux décisions qu'on pourrait défaire séparément en fait deux ADR.
Formule la règle voulue en « doit / ne doit jamais ». Ce que le code n'applique pas encore n'en est pas retiré et n'est
pas écrit ici. -->
Le nom de l'humain qui prend une décision, partout où atelier l'écrit, doit être la valeur d'`ATELIER_USER` : celle de `env` dans les réglages de l'utilisateur (`settings.json` de son dossier Claude), que la CLI relit à chaque appel, sinon celle de l'environnement du processus. Il ne doit jamais être déduit de git, ni d'un autre indice. Il ne doit être réglé que sur la demande de l'utilisateur, qui le donne ; l'agent ne doit jamais le choisir ni le proposer. Quand il est absent ou vide, une commande qui l'écrit, ou qui enregistre ou contrôle une décision dont la trace le porte, doit refuser, sans rien écrire.

## Alternatives rejetées
<!-- Au moins deux options écartées, dont le statu quo, chacune avec sa raison.
Option : raison. -->
- Le statu quo, `git config user.name` : faux en cloud, et corrigé à la main.
- `ATELIER_USER`, avec repli sur `user.name` en local : aucun réglage à faire sur un poste, mais deux règles selon l'endroit, et un repli qui dépend de la détection du cloud.
- Une option du plugin, passée en argument par les skills : ne vaut pas pour une commande lancée seule, et chaque skill devrait la transmettre.
- La seule variable d'environnement du processus : un nom réglé pendant une session pourrait n'y valoir qu'après l'avoir relancée.
- `.claude/atelier.json` : partagé par toute l'équipe, il donnerait le même nom à tous.
- Un fichier propre à atelier dans le dossier Claude de l'utilisateur (`~/.claude/atelier/`) : un deuxième lieu à connaître, alors que la variable reste nécessaire en cloud, où ce dossier disparaît avec le conteneur.
- Demander le nom à chaque décision : une question de plus à chaque signature, et des graphies différentes.

## Conséquences
<!-- Ce que la règle implique, avec au moins une conséquence négative acceptée.
Aucun contenu de chantier : ni écart du code, ni plan d'action, ni correction ; ces suites vont dans le bilan du chantier. -->
- La même personne porte le même nom dans tous ses projets, en local et en cloud, à condition de le saisir à l'identique sur chaque poste et environnement cloud ; un nom réglé vaut aussitôt, sans relancer la session.
- Coût : chaque personne règle son nom une fois par poste et par environnement cloud ; d'ici là, elle ne peut ni signer ni accepter un ADR.
- Coût : atelier lit et écrit lui-même un fichier de réglages de Claude Code, et dépend de son emplacement et de sa forme ; pour ce nom, il n'y écrit que cette variable, à la demande de l'utilisateur.
- Limite : dans un environnement cloud partagé par plusieurs personnes, la variable donne le même nom à toutes.
- Limite : la variable déclare un nom, elle ne prouve pas une identité ; l'agent a la possibilité technique de la poser lui-même (ADR 0004).
