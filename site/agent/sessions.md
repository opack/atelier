# Sessions et worktrees

## Une session par chantier

Une conversation qui dure dérive : le contexte se remplit, les premières consignes s’estompent. Garder des sessions courtes :

- **une session par chantier**, voire par tranche ;
- après une longue conception, consigner (spec, plan, journal) puis repartir d’un contexte propre.

Les documents du chantier portent la mémoire, pas la conversation. Au démarrage d’une session, atelier rappelle d’ailleurs le chantier actif et la prochaine étape.

## Les worktrees

Un worktree git est un second dossier de travail sur le même dépôt, avec sa propre branche.

Utiles pour :

- deux chantiers indépendants en parallèle (une fonctionnalité et un correctif urgent) ;
- comparer deux approches et garder la meilleure ;
- laisser un agent travailler en autonomie sur une branche isolée pendant que l’utilisateur travaille ailleurs.

Inutiles pour :

- un travail séquentiel ;
- des chantiers qui touchent les mêmes fichiers (conflits assurés).

Pilotage :

- un worktree par chantier, avec une seule branche et une seule session ;
- **deux en parallèle au maximum** : la capacité de relecture de l’utilisateur est le goulot, pas celle de l’agent ;
- supprimer le worktree à la fusion.

Coûts cachés : dépendances à installer dans chaque worktree, ports et émulateurs qui se télescopent.
