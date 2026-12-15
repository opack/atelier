# 0039. Le compagnon tient les documents d'atelier hors du git du projet, à côté du projet ou dans un dossier qu'il ignore

- Date : 2026-12-15
- Chantiers d'origine : FEAT-52, FEAT-111
- Remplace : 0016
<!-- Champs facultatifs, une ligne chacun, sous Chantiers d'origine :
- Décision prise le : AAAA-MM-JJ (ADR de rattrapage seulement : date de la décision d'origine)
- Remplace : NNNN (numéro d'un ADR, jamais une règle sans ADR : celle-ci se cite dans le Contexte) -->
<!-- Pas de statut écrit : l'emplacement du fichier le dit (proposé dans adr/ du chantier, rejeté dans adr/rejected/,
accepté dans le dossier des ADR, remplacé dans son sous-dossier superseded/). La Date est celle de l'acceptation,
posée par l'acceptation. Moins de 1 500 mots, dans la langue du projet. -->

## Contexte
<!-- Ce qui impose une décision : la contrainte, la règle antérieure remplacée si elle n'a pas d'ADR. -->
L'ADR 0016 a créé le dépôt compagnon pour travailler avec atelier sur un dépôt où l'on ne peut pas ajouter de fichiers. Il exigeait un compagnon « ni le projet, ni dans son arbre, ni un dossier qui le contient », sans dire pourquoi l'arbre du projet était exclu : la seule option rejetée qui s'en approchait était des documents ignorés par git **sans** dépôt git à eux, qui perdaient l'historique. Un dépôt git à part, rangé dans un dossier du projet que git ignore, n'a jamais été examiné. Rangé dans la copie principale du projet, il reste avec elle sur le disque, Claude y a accès sans réglage depuis cette copie, et ni le dépôt du client ni ses commits ne le voient. `git clean -fdx` épargne un dépôt git imbriqué (seul `-ffdx` l'efface).

Les interdits qui restent ont chacun leur raison. Un compagnon de l'arbre que git n'ignore pas serait ajouté au dépôt du client par un `git add -A`, comme dépôt imbriqué, avec un simple avertissement de git facile à manquer. Un dossier qui contient des fichiers suivis du projet ferait lire ces fichiers du client comme des documents d'atelier, hors de la garde du code, puisque la racine d'atelier est reconnue la première. Le dossier git du projet est le stockage interne de git, hors de l'arbre de travail : « ignoré par git » n'y a pas de sens.

## Décision
<!-- Une décision, un compromis : un « et » qui joint deux décisions qu'on pourrait défaire séparément en fait deux ADR.
Formule la règle voulue en « doit / ne doit jamais ». Ce que le code n'applique pas encore n'en est pas retiré et n'est
pas écrit ici. -->
- Un compagnon doit être un dépôt git distinct de celui du projet, d'une seule branche, qui a la forme d'un projet atelier sans code et porte la configuration d'atelier, les chantiers et les ADR.
- atelier ne doit jamais refuser un emplacement de compagnon au seul motif qu'il est dans l'arbre du projet : à côté du projet, ailleurs sur le disque ou dans un dossier du projet que git ignore sont également valables. Il ne doit jamais accepter comme compagnon le projet lui-même, un dossier qui contient le projet, le dossier d'état local `.atelier/` lui-même, un chemin sous le dossier git du projet, un dossier qui contient des fichiers suivis par le projet, ni un emplacement dans l'arbre d'un worktree lié, qui disparaîtrait avec lui.
- Un compagnon rangé dans le projet doit être ignoré par git dans ce projet ; atelier ne doit poser cette exclusion que dans le fichier d'exclusion de git (`info/exclude`), jamais dans un fichier versionné.
- atelier doit distinguer la **racine du code** (la racine git du dépôt où Claude est lancé) et la **racine d'atelier** (où vivent configuration, chantiers et ADR). Elles sont confondues dans un projet atelier et séparées avec un compagnon, sans autre différence de mode : le code, les tests, la branche, les contrôles et les plages de revue doivent se lire dans le projet ; tout ce qui concerne les chantiers doit se lire dans la racine d'atelier. Quand la racine d'atelier est sous celle du code, elle doit être reconnue la première : un fichier du compagnon ne doit jamais être traité comme du code ni comme un chemin libre.
- Un compagnon doit servir un seul dépôt du projet (ses clones, worktrees et forks compris).
- Le compagnon ne doit porter aucun état local : pointeur, débrayage et états des hooks doivent rester dans `.atelier/` de chaque copie de travail du projet, exclu par le fichier d'exclusion de git.
- atelier ne doit jamais écrire dans un fichier versionné du dépôt du projet d'un compagnon.

## Alternatives rejetées
<!-- Au moins deux options écartées, dont le statu quo, chacune avec sa raison.
Option : raison. -->
- Le statu quo (ADR 0016), un compagnon toujours hors de l'arbre du projet : un dossier de plus à créer, cloner et déplacer avec chaque copie, et un accès de Claude à régler par copie, sans raison qui l'impose.
- Supprimer le compagnon au profit de documents ignorés dans le projet, sans dépôt git à eux : l'historique, les revues et les ADR seraient perdus.
- Le compagnon dans `.atelier/` lui-même : l'état local deviendrait un fichier du compagnon, écrit par l'agent et commité ; le déplacer romprait les projets atelier.
- Un compagnon qui contient le projet : tout le code du client serait sous la racine d'atelier, et la séparation des deux racines n'aurait plus de sens.
- Un compagnon pour plusieurs dépôts du client : le chantier désigné par `branch:` (ADR 0005) pourrait être celui d'un autre dépôt, et la clôture jugerait le code du mauvais dépôt.

## Conséquences
<!-- Ce que la règle implique, avec au moins une conséquence négative acceptée.
Aucun contenu de chantier : ni écart du code, ni plan d'action, ni correction ; ces suites vont dans le bilan du chantier. -->
- Chaque lecteur ou écrivain de documents vise la bonne racine.
- Le plugin s'active au scope utilisateur, puisque rien dans le dépôt du client ne peut le déclarer.
- Depuis un worktree ou un autre clone, un compagnon rangé dans la copie principale est hors de l'arbre : l'accès de Claude s'y règle comme pour un compagnon à côté du projet.
- Coût : un compagnon rangé dans une copie de travail disparaît avec elle ; ce qui n'est pas poussé est perdu.
- Coût : le registre garde des chemins absolus (ADR 0020) : déplacer ou renommer le projet rend introuvable un compagnon rangé dedans, jusqu'à son réenregistrement.
- Coût : une recherche lancée depuis la racine du projet ne voit pas un compagnon ignoré ; les documents d'atelier se lisent par leur chemin.
- Coût : les outils du client qui ne lisent pas les exclusions de git (formateurs et linters, y compris ceux que lancent les contrôles d'atelier, empaquetage, `COPY . .` d'un build Docker, archives) voient un compagnon rangé dans le projet, et peuvent l'emporter dans un artefact du client.
- Coût : une mission sur plusieurs dépôts demande un compagnon par dépôt ; un même compagnon utilisé depuis plusieurs machines diverge, puisque atelier n'y tire jamais rien (ADR 0018).
