# Mises à jour

Cette page réunit les versions qui demandent une action à la mise à jour, la plus récente en haut ; une version sans rupture n’y figure pas.

## Mise à jour vers 0.57

La spec ne porte plus aucun réglage de conduite : le TDD et la [supervision](../fondations/supervision) se déclarent au plan, tranche par tranche. Il n’y a ni migration ni lecture de l’ancien format. Rupture :

- **clés `tdd` et `supervision` de la spec** : atelier ne les connaît plus, et refuse toute clé inconnue dans l’en-tête d’un chantier non clos, `EPIC` compris. `atelier check-spec` et `atelier sign` la refusent, `atelier status` la signale ;
- **plan obligatoire** pour tous les types, `FIX`, `TEC` et `SPIKE` compris : sans plan accepté, ni code ni test ne s’écrivent. Chaque tranche, y compris la tranche unique, déclare son `TDD` et sa `Supervision` ;
- **travaux en cours** : `atelier list --ready` ne compte plus un chantier signé tant que son plan n’est pas accepté, `FIX`, `TEC` et `SPIKE` compris ;
- **preuves ponctuelles** : lues dans le plan seul ;
- **`SPIKE` sans TDD** : il suit le cycle des autres types, et sa revue est exigée. L’arrêt `spike-without-tdd` de l’autopilot et l’argument de tranche de `/atelier:build` sont retirés ;
- **`atelier set-tdd`** : la commande ne change que la tranche en cours, après acceptation du plan, et s’inscrit dans `decisions.md`, plus dans les amendements de la spec ;
- **sorties JSON** : les scripts qui les lisent sont à adapter.

| Sortie | Changement |
|---|---|
| `workItem.supervision` de `atelier status --json` | niveau en vigueur, `null` avant l’acceptation du plan |
| `workItem.supervisionProblem` | problème du niveau en vigueur seul |
| `workItem.supervisionDefaultProblem`, `workItem.needsPlan` | clés ajoutées |
| `atelier decisions --json` | clé `toPresent` ajoutée |
| `atelier agent-settings planner` | clé `supervision` (`level`, `source`) ajoutée |

Dans la section « Process » du `CLAUDE.md` de chaque projet, remplacer la ligne « Pas de modification de code tant que… » par celle de `atelier template process` : elle exige désormais aussi un plan accepté.

Un chantier clos n’est pas contrôlé : il n’y a rien à y corriger. Les autres chantiers sont à reprendre sur leur branche, [compagnons](../projet/compagnon) compris.

**Brouillon** : retirer les deux clés de l’en-tête.

**Chantier signé** :

1. Retirer les deux clés par un amendement (`/atelier:amend`) : une entrée datée dans « Amendements », puis le retrait des lignes, que la garde accepte alors de l’agent, et le commit sur accord de l’utilisateur. Comme tout amendement, il périme une revue déjà enregistrée et fait de la tranche en cours une [tranche reprise](../cycle/implementation#valider-puis-commiter).
2. Pour un `EPIC`, il ne reste rien à faire si `plan.md` existe.
3. Lancer `/atelier:plan`, ou compléter le plan à la main : ajouter `— Supervision : full` (ou `light`, `minimal`) à **chaque** tranche, finies comprises, à côté de son `TDD`. Sans `plan.md`, l’écrire avec au moins une tranche dans la section « Tranches » et y déplacer les preuves ponctuelles que nommait la spec. Une tranche dont les tests sont figés se déclare `TDD : oui`.
4. Lancer `atelier check-plan` : il nomme chaque tranche à corriger, puis écrit dans la spec le TDD et le niveau de la tranche en cours qui manquent (pendant la revue du chantier, le niveau le plus strict du plan). Commiter la spec avec le plan.

Un écart qu’affiche `check-plan` entre une valeur en vigueur et le plan s’aligne par [`atelier set-tdd` ou `atelier set-supervision`](../cycle/debrayage#changer-la-conduite-en-cours-de-route).

## Mise à jour vers 0.55

`atelier list --ready` ne range plus les brouillons parmi les chantiers [prêts ou bloqués](./commandes), et les travaux en cours ne comptent plus que les chantiers commencés. Rupture :

- **brouillons à part** : ils se lisent dans un groupe « Brouillons », et dans la clé `drafts` du JSON ;
- **travaux en cours** : un FEAT ou un REF signé sans plan n’est plus compté. Une limite `wipLimit` réglée d’après l’ancien compte est à revoir ;
- **livré ailleurs** : dans un projet, un chantier `done` dans la branche de référence n’est plus listé ni compté, même si l’arbre courant le montre encore signé ;
- **modèle de la vue d’ensemble** : les scripts qui lisent `atelier overview --json` ou `atelier list --ready --json` sont à adapter.

| Sortie | Avant | À partir de 0.55 |
|---|---|---|
| `schemaVersion` de `atelier overview --json` | 2 | 3 |
| `ready` et `blocked` | brouillons et FEAT et REF signés sans plan | FEAT et REF signés sans plan |
| `drafts` | absent | brouillons, chacun avec ses `causes` |
| `wip.count` | chantiers signés pas clos | chantiers commencés pas clos |

## Mise à jour vers 0.49

La [langue des documents](./configuration#langue-des-documents) devient réglable, et des formats lus par atelier changent. Il n’y a ni migration ni lecture de l’ancien format. Rupture :

- **`slice: chantier` devient `slice: work-item`** : toute spec qui porte encore `slice: chantier` est illisible. Les chantiers clos sont concernés aussi, car leur en-tête garde cette valeur : leurs suites ne sont plus lues ;
- **titres de section d’une spec** : un titre sans ses accents (« Criteres d’acceptation ») ou dont le dernier mot se prolonge (« Questions » pour « Question ») est refusé. La section est dite absente, et le message cite le titre attendu ;
- **ligne de libellé seul** : une section de spec qui ne contient que des libellés suivis de deux-points est vide, y compris quand l’espace manque avant les deux-points (« Sécurité: ») ;
- **clé `language`** : une clé `language` déjà présente dans `.claude/atelier.json` ou dans l’en-tête d’une spec, avec une autre valeur que `fr` ou `en`, est refusée ;
- **ADR accepté sans titre reconnu** : un ADR dont aucun titre de section n’est celui d’un template d’atelier (« Context and Problem Statement », par exemple), ou qui mêle les deux langues, est signalé par `atelier adr list` et ne peut plus être remplacé ;
- **codes JSON et sources renommés** : aucune commande ne refuse rien ici, mais les scripts qui lisent ces sorties sont à adapter.

| Sortie | Avant | À partir de 0.49 |
|---|---|---|
| Étape de `atelier list --json` et `overview --json` | `chantier-review` | `work-item-review` |
| `workItem.slice` de `atelier status --json` | `chantier` | `work-item` |
| `scope` de `atelier review-ids --json` | `chantier`, `tranche N` | `work-item`, `slice N` |
| `sources` de `atelier agent-settings` | `utilisateur`, `recommandé` | `user`, `recommended` |
| `schemaVersion` de `atelier overview --json` | 1 | 2 |

Un projet existant est à corriger à la main :

- remplacer `slice: chantier` par `slice: work-item` dans l’en-tête de chaque spec concernée, puis commiter. La garde refuse cette édition à l’agent. Les specs des autres branches et des [compagnons](../projet/compagnon) sont à corriger aussi. `atelier list --all` montre « illisible » les chantiers restants ;
- écrire les titres de section des specs comme dans le template. Dans une spec signée, par amendement (`/atelier:amend`) ;
- écrire le contenu après le libellé dans les sections qui n’ont que des libellés ;
- retirer la clé `language` d’une autre valeur, ou lui donner `fr` ou `en` ;
- renommer à la main les titres des ADR non reconnus, avec au moins un des titres d’une langue (`## Contexte`, `## Décision`, `## Alternatives rejetées`, `## Conséquences`, ou `## Context`, `## Decision`, `## Rejected alternatives`, `## Consequences`) et aucun de l’autre, puis commiter. La garde refuse cette édition à l’agent.

## Mise à jour vers 0.48

La supervision [`minimal`](../fondations/supervision) délègue désormais vraiment. Jusque-là, elle se conduisait comme `light` : un chantier déjà signé en `minimal` change de conduite à la mise à jour. Rupture :

- l’IA valide le plan, tranche les décisions, les bloquants et les assertions figées, commite et valide les tranches sans question ;
- l’utilisateur reste sollicité par [ce qui arrête encore](../fondations/supervision#ce-qui-arrete-encore-en-minimal) (amendement, ADR, TDD du chantier, revue facultative d’un `SPIKE` sans TDD), puis valide la revue du chantier sur le [dossier de décisions](../fondations/supervision#le-dossier-de-decisions), et clôt ;
- la commande `atelier decisions` affiche ce dossier.

Avant de mettre à jour, chercher les chantiers ouverts signés en `minimal` (statut `signed`, champ `supervision:` de leur spec), sur chaque branche et dans les [compagnons](../projet/compagnon). Pour garder la conduite précédente sur l’un d’eux, l’amender en `light` (`/atelier:amend`).

## Mise à jour vers 0.45

Le [nom de l’utilisateur](./configuration#nom-de-l-utilisateur) vient désormais d’`ATELIER_USER`, et non plus de `git config user.name`. Rupture :

- sans nom réglé, la signature d’une spec, l’acceptation ou le rejet d’un ADR et la clôture sont refusés ;
- [régler son nom](../projet/installation#regler-son-nom) sur chaque poste (`/atelier:set-user`) et dans chaque environnement cloud (variable `ATELIER_USER`) ;
- les traces déjà commitées restent telles quelles.

## Mise à jour vers 0.43

Les numéros des chantiers et des ADR se réservent désormais dans les [compteurs de la branche `atelier`](../fondations/chantier#la-branche-atelier-et-ses-compteurs). Rupture :

- la première réservation **crée la branche `atelier`** sur le remote, et chaque réservation la pousse sans demander. La protéger contre le force push et la suppression seulement, et l’exclure de la CI ;
- `atelier conventions reserves-id` est retirée ; le push du brouillon ne réserve plus rien ;
- un clone resté sur une version antérieure du plugin numérote d’après l’historique, à côté du registre : mettre à jour tous les clones et environnements cloud en même temps.
