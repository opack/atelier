# 0079. Atelier ne dépend que de git, jamais d'un hébergeur de dépôts ni de ses outils

- Date :
- Chantiers d'origine : FEAT-146
<!-- Champs facultatifs, une ligne chacun, sous Chantiers d'origine :
- Décision prise le : AAAA-MM-JJ (ADR de rattrapage seulement : date de la décision d'origine)
- Remplace : NNNN (numéro d'un ADR, jamais une règle sans ADR : celle-ci se cite dans le Contexte) -->
<!-- Pas de statut écrit : l'emplacement du fichier le dit (proposé dans adr/ du chantier, rejeté dans adr/rejected/,
accepté dans le dossier des ADR, remplacé dans son sous-dossier superseded/). La Date est celle de l'acceptation,
posée par l'acceptation. Moins de 1 500 mots, dans la langue du chantier. -->

## Contexte
<!-- Ce qui impose une décision : la contrainte, la règle antérieure remplacée si elle n'a pas d'ADR. -->
Atelier suit des projets hébergés n'importe où : GitHub, GitLab, Bitbucket, un serveur interne, ou aucun hébergeur. Git est le seul point commun de ces dépôts.

La tentation de s'appuyer sur un hébergeur revient dès qu'une information manque à git, comme l'état d'une PR. L'ADR 0068 l'avait fait pour la livraison d'un chantier. L'ADR 0078 l'a remplacé par une preuve tirée de git, mais ne pose la règle que pour la livraison. L'ADR 0026 interdit les dépendances de code à installer, sans parler des outils externes.

## Décision
<!-- Une décision, un compromis : un « et » qui joint deux décisions qu'on pourrait défaire séparément en fait deux ADR.
Formule la règle voulue en « doit / ne doit jamais ». Ce que le code n'applique pas encore n'en est pas retiré et n'est
pas écrit ici. -->
Atelier (CLI, hooks, skills, agents, templates) ne doit dépendre d'aucun outil, d'aucune API et d'aucune fonctionnalité propres à un hébergeur de dépôts. Ce qu'il lit ou écrit dans un dépôt distant doit passer par git seul.

Une information que git ne donne pas doit être déclarée par l'utilisateur, ou manquer. Elle ne doit jamais être lue chez un hébergeur, même en complément facultatif.

Atelier peut proposer un texte à reporter chez l'hébergeur, comme le titre d'une PR, tant que ce texte vaut partout et que rien ne dépend de son usage. Un exemple propre à un hébergeur est permis dans la documentation s'il est donné comme tel.

La règle porte sur ce qu'atelier fait dans les projets qu'il suit. Elle ne porte pas sur le dépôt d'atelier lui-même : son adresse d'installation, sa CI et les outils avec lesquels on y travaille.

## Alternatives rejetées
<!-- Au moins deux options écartées, dont le statu quo, chacune avec sa raison.
Option : raison. -->
- Le statu quo, décider au cas par cas : l'ADR 0068 a montré qu'une conception peut s'appuyer sur la CLI de GitHub sans que rien ne l'arrête.
- Git d'abord, l'hébergeur en complément quand son outil est présent : le même projet donnerait des réponses différentes selon la machine, et chaque hébergeur ajouterait un outil, une connexion et des erreurs à gérer.
- Un adaptateur par hébergeur : autant de formats, d'authentifications et de versions à suivre, pour des hébergeurs que l'auteur ne peut pas tous essayer.
- Une commande réglable par projet : l'utilisateur devrait traduire lui-même la sortie de son outil, qui resterait à installer.

## Conséquences
<!-- Ce que la règle implique, avec au moins une conséquence négative acceptée.
Aucun contenu de chantier : ni écart du code, ni plan d'action, ni correction ; ces suites vont dans le bilan du chantier. -->
- Atelier se comporte de la même façon chez tout hébergeur, sans compte ni outil de plus que git, y compris dans une session cloud.
- Changer d'hébergeur ne demande rien à atelier, hors l'adresse du remote.
- Coût : ce que seul l'hébergeur sait reste hors de portée. Atelier ne dit pas si une PR est ouverte, refusée ou en relecture, ni si une CI est verte.
- Coût : créer une PR, la fusionner ou protéger une branche reste un geste de l'utilisateur, ou de l'agent à sa demande et hors des règles d'atelier.
- Coût : les hébergeurs n'acceptent pas tous les mêmes demandes git, comme la récupération d'un commit par son hash. Un refus doit se traiter comme une absence de réponse, sans repli propre à l'hébergeur.
