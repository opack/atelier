# 0039. Le compagnon tient les documents d'atelier hors du git du projet, à n'importe quel emplacement

- Date :
- Chantiers d'origine : FEAT-111
- Remplace : 0016
<!-- Champs facultatifs, une ligne chacun, sous Chantiers d'origine :
- Décision prise le : AAAA-MM-JJ (ADR de rattrapage seulement : date de la décision d'origine)
- Remplace : NNNN (numéro d'un ADR, jamais une règle sans ADR : celle-ci se cite dans le Contexte) -->
<!-- Pas de statut écrit : l'emplacement du fichier le dit (proposé dans adr/ du chantier, rejeté dans adr/rejected/,
accepté dans le dossier des ADR, remplacé dans son sous-dossier superseded/). La Date est celle de l'acceptation,
posée par l'acceptation. Moins de 1 500 mots, dans la langue du projet. -->

## Contexte
<!-- Ce qui impose une décision : la contrainte, la règle antérieure remplacée si elle n'a pas d'ADR. -->
L'ADR 0016 a créé le dépôt compagnon pour travailler avec atelier sur un dépôt où l'on ne peut pas ajouter de fichiers. Il exigeait un compagnon « ni le projet, ni dans son arbre, ni un dossier qui le contient », sans dire pourquoi l'arbre du projet était exclu : la seule option rejetée qui s'en approchait était des documents ignorés par git **sans** dépôt git à eux, qui perdaient l'historique. Un dépôt git à part, rangé dans un dossier du projet que git ignore, n'a jamais été examiné. Il voyage avec la copie de travail, Claude y a accès sans réglage, et ni le dépôt du client ni ses commits ne le voient. `git clean -fdx` épargne un dépôt git imbriqué (seul `-ffdx` l'efface).

## Décision
<!-- Une décision, un compromis : un « et » qui joint deux décisions qu'on pourrait défaire séparément en fait deux ADR.
Formule la règle voulue en « doit / ne doit jamais ». Ce que le code n'applique pas encore n'en est pas retiré et n'est
pas écrit ici. -->
- Un compagnon est un dépôt git distinct de celui du projet, qui porte la configuration d'atelier, les chantiers et les ADR. Son emplacement doit être libre : à côté du projet, ailleurs sur le disque, ou dans un dossier du projet que git ignore. Il ne doit jamais être le projet lui-même ni un dossier qui contient le projet.
- Un compagnon rangé dans le projet doit être ignoré par git dans ce projet, par le fichier d'exclusion de git (`info/exclude`), jamais par un fichier versionné du client.
- atelier doit distinguer la **racine du code** (la racine git du dépôt où Claude est lancé) et la **racine d'atelier** (le compagnon). Le code, les tests, la branche, les contrôles et les plages de revue se lisent dans le projet ; tout ce qui concerne les chantiers se lit dans le compagnon. Un fichier du compagnon doit être traité comme un document d'atelier, jamais comme du code ni comme un chemin libre, même quand il est sous la racine du code.
- Un compagnon doit servir un seul dépôt du projet (ses clones, worktrees et forks compris).
- Le compagnon ne doit porter aucun état local : pointeur, débrayage et états des hooks restent dans `.atelier/` de chaque copie de travail du projet, exclu par le fichier d'exclusion de git.
- atelier ne doit jamais écrire dans un fichier versionné du dépôt du projet d'un compagnon.

## Alternatives rejetées
<!-- Au moins deux options écartées, dont le statu quo, chacune avec sa raison.
Option : raison. -->
- Le statu quo (ADR 0016), un compagnon toujours hors de l'arbre du projet : un dossier de plus à créer, cloner et déplacer avec chaque copie, et un accès de Claude à régler par copie, sans raison qui l'impose.
- Supprimer le compagnon au profit de documents ignorés dans le projet, sans dépôt git à eux : l'historique, les revues et les ADR seraient perdus.
- Un compagnon qui contient le projet : tout le code du client serait sous la racine d'atelier, et la séparation des deux racines n'aurait plus de sens.
- Un compagnon pour plusieurs dépôts du client : le chantier désigné par `branch:` (ADR 0005) pourrait être celui d'un autre dépôt, et la clôture jugerait le code du mauvais dépôt.

## Conséquences
<!-- Ce que la règle implique, avec au moins une conséquence négative acceptée.
Aucun contenu de chantier : ni écart du code, ni plan d'action, ni correction ; ces suites vont dans le bilan du chantier. -->
- Chaque lecteur ou écrivain de documents vise la bonne racine, et la racine d'atelier se reconnaît avant celle du code quand l'une contient l'autre.
- Le plugin s'active au scope utilisateur, puisque rien dans le dépôt du client ne peut le déclarer.
- Coût : un compagnon rangé dans une copie de travail disparaît avec elle ; ce qui n'est pas poussé est perdu.
- Coût : une recherche lancée depuis la racine du projet ne voit pas un compagnon ignoré ; les documents d'atelier se lisent par leur chemin.
- Coût : une mission sur plusieurs dépôts demande un compagnon par dépôt ; un même compagnon utilisé depuis plusieurs machines diverge, puisque atelier n'y tire jamais rien (ADR 0018).
