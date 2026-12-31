# Mises à jour

Cette page réunit les versions qui demandent une action à la mise à jour, la plus récente en haut ; une version sans rupture n’y figure pas.

## Mise à jour vers 0.57

Les tranches du plan changent de [forme](../cycle/conception#la-forme-dans-plan-md), et le plan peut régler le [modèle et l’effort](../cycle/conception#modele-et-effort-dans-le-plan) des sous-agents. L’ancienne forme n’est ni lue ni convertie. Rupture :

- **chantiers signés** : un plan à l’ancienne forme est [illisible](./configuration#plan-illisible), et le chantier n’avance plus tant qu’il n’est pas repris ;
- **chantiers clos** : l’étape et le texte affichés sont les mêmes qu’avant, mais `atelier decisions` y refuse l’ancienne forme. Le nombre de tranches des sorties JSON peut changer ;
- **chantiers abandonnés** : la tranche en cours ne s’affiche plus ;
- **codes JSON** : les scripts qui lisent ces sorties sont à adapter. `schemaVersion` de `atelier overview --json` ne change pas.

| Sortie | Avant | À partir de 0.57 |
|---|---|---|
| Étape de `atelier list --json` et `overview --json` | pas de code pour un plan | `plan-unreadable` |
| `workItem.unreadable` de `atelier status --json` | `{ file, key, value }` | ou `{ file, problems }` pour un plan |
| `sources` de `atelier agent-settings` | `argument`, `user`, `recommended` | et `plan` |
| `atelier agent-settings planner` | sans `planChoices` | avec `planChoices` |

Les plans ouverts se reprennent à la main :

1. après la mise à jour, dans chaque projet ([compagnons](../projet/compagnon) compris), lancer `git fetch` dans le dépôt des chantiers (le compagnon, le cas échéant), puis repérer les chantiers « plan illisible » par `atelier list`, qui lit toutes les branches connues ;
2. sur chacun (`/atelier:use <ID>`), réécrire la section « Tranches » en gardant les numéros. La raison d’une tranche sans TDD passe en « Détail » de la ligne « TDD », « sans livrable de code » devient « Livrable : sans code », et les liens test ↔ critère d’un compagnon se placent sous le tableau de leur tranche ;
3. vérifier par `atelier check-plan`, puis commiter par `atelier commit-docs`.

Avant :

```markdown
## Tranches
1. Export CSV — AC couverts : AC-3, AC-4 — TDD : oui
   - Colonnes reprises de l’écran de liste.
2. Journal de l’essai — TDD : non (rien à tester) — sans livrable de code
```

Après :

```markdown
## Tranches

### 1. Export CSV

| Champ       | Valeur     | Détail |
|-------------|------------|--------|
| AC couverts | AC-3, AC-4 |        |
| TDD         | oui        |        |

- Colonnes reprises de l’écran de liste.

### 2. Journal de l’essai

| Champ    | Valeur    | Détail        |
|----------|-----------|---------------|
| TDD      | non       | rien à tester |
| Livrable | sans code |               |
```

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
