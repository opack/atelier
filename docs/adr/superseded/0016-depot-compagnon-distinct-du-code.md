# 0016. Les documents d'atelier peuvent vivre dans un dépôt compagnon, distinct du code, sans rien écrire chez le client

- Date : 2026-12-07
- Chantiers d'origine : FEAT-52
- Remplacée par : 0039

## Contexte
Jusqu'à FEAT-52, atelier n'avait qu'une racine : le dépôt où Claude est lancé. Configuration, chantiers, ADR, état local et section Process y étaient lus et écrits, et sans `.claude/atelier.json` tous les hooks se taisaient. Sur un dépôt où l'on ne peut pas ajouter de fichiers (mission chez un client), on travaillait sans le cadre ou on polluait le dépôt du client. EPIC-14 a posé le cadre d'un dépôt compagnon ; FEAT-52 le réalise. La façon de retrouver le compagnon relève de l'ADR 0020.

## Décision
- atelier doit distinguer la **racine du code** (la racine git du dépôt où Claude est lancé) et la **racine d'atelier** (où vivent configuration, chantiers et ADR). Elles sont confondues dans un projet atelier et séparées dans un compagnon, sans autre différence de mode : le code, les tests, la branche, les contrôles et les plages de revue doivent se lire dans le dépôt du projet ; tout ce qui concerne les chantiers doit se lire dans le compagnon.
- Le compagnon doit être un dépôt git distinct du projet (ni le projet, ni dans son arbre, ni un dossier qui le contient), d'une seule branche, qui a la forme d'un projet atelier sans code. Un compagnon doit servir un seul dépôt du projet (ses clones, worktrees et forks compris) : plusieurs dépôts sur un même compagnon ne sont pas pris en charge.
- Le compagnon ne doit porter aucun état local : pointeur, débrayage et états des hooks doivent rester dans `.atelier/` de chaque copie de travail du projet, exclu par le fichier d'exclusion de git (`info/exclude`).
- atelier ne doit jamais écrire dans un fichier versionné du dépôt du projet d'un compagnon (le dépôt du client).

## Alternatives rejetées
- Le statu quo, une seule racine : on travaille sans atelier chez le client, ou on y versionne sa configuration et ses chantiers.
- Configuration, chantiers et ADR dans le dépôt du client, ignorés par git : l'historique, les revues et les ADR seraient perdus, ou ils pollueraient le dépôt du client.
- Un compagnon pour plusieurs dépôts du client : le chantier désigné par `branch:` (ADR 0005) pourrait être celui d'un autre dépôt, et la clôture jugerait le code du mauvais dépôt.

## Conséquences
- Chaque lecteur ou écrivain de documents doit viser la bonne racine.
- Le plugin s'active au scope utilisateur, puisque rien dans le dépôt du client ne peut le déclarer.
- Coût : une mission sur plusieurs dépôts demande un compagnon par dépôt.
- Coût : un même compagnon utilisé depuis plusieurs machines diverge, puisque atelier n'y tire jamais rien (ADR 0018).
