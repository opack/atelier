# Mises à jour

Cette page réunit les versions qui demandent une action à la mise à jour, la plus récente en haut ; une version sans rupture n’y figure pas.

## Mise à jour vers 0.61

La [branche de base](./configuration#branche-de-base) d’un projet, d’un EPIC et d’un chantier devient réglable par `branchBase`, `branch_base` et `epic_delivery`. Un projet sans ces réglages garde la même base. Il n’y a ni migration ni lecture de l’ancien format. Rupture :

- **`integration_branch` est retirée** : `epic_delivery` la remplace (tableau ci-dessous) ;
- **clé d’en-tête inconnue** : elle [rend la spec illisible](./configuration#en-tete-de-spec-md), chantier clos compris, clés personnelles comprises. `tdd` et `supervision`, retirées en [0.59](#mise-a-jour-vers-0-59), en font partie ;
- **EPIC livré d’un bloc** : la base de ses enfants est le `branch:` de l’EPIC, et non plus un nom calculé d’après son dossier. Un EPIC ouvert dont ce champ est vide se rattache par `/atelier:use <ID>` ;
- **[branches protégées](./configuration#branches-protegees)** : plus aucun nouveau chantier ne se rattache à l’une d’elles et atelier n’y pousse jamais. Un chantier ouvert sur `dev` avant `branchBase: "dev"` se [déplace](./limites#la-branche-de-base) ;
- **revue** : seule la fusion de la base du chantier la laisse à jour. La fusion de la branche par défaut, quand elle n’est pas la base, compte comme du code du chantier ;
- **codes JSON** : les scripts qui lisent ces sorties sont à adapter.

| En-tête d’un `EPIC` avant | À partir de 0.61 |
|---|---|
| `integration_branch: yes` | `epic_delivery: whole` |
| `integration_branch: no` ou vide | `epic_delivery: by_lot`, ou la ligne retirée |

::: warning
`integration_branch: yes` se remplace à la main par `epic_delivery: whole` et ne se retire jamais seule : l’EPIC passerait en `by_lot` et ses enfants changeraient de base.
:::

| Sortie | Avant | À partir de 0.61 |
|---|---|---|
| `schemaVersion` de `atelier overview --json` | 6 | 7 |
| `delivered` et `awaitingDelivery` de `overview --json`, dans un projet | jugés dans la branche par défaut | jugés dans la branche où le chantier est livré |
| `delivery.cause` de `overview --json`, en compagnon | sans `base-not-found` | `base-not-found` ajoutée |
| `unreadable.key` de `overview --json`, `list --json` et `workItem.unreadable` de `status --json` | `language` ou `slice` | toute clé d’en-tête, `epic_delivery` comprise |
| `problems.warnings` de `overview --json`, `warnings` de `list --problems --json` | sans code pour une base d’EPIC | `epic-base-unavailable` ajouté |
| raison d’un avertissement `base-fallback` (`list --ready --json`, `overview --json`) | dont `epic-directory-not-found` | ce code disparaît |
| `schemaVersion` de `atelier branches --json` | 1 | 2 |
| `reason` de `atelier branches --json` | `default-branch` | `protected-branch` ; `base-not-found` ajouté |
| `referenceBranch` de `atelier branches --json` et, dans un projet, de `overview --json` | branche par défaut | base du projet |
| `atelier base --json` | champ `defaultBranch` | champ retiré ; [motifs](./configuration#base-indisponible) ajoutés dans `base.error.reason` ; option `--branch-base` |
| `error.reason` de `atelier new-tests --json` | motifs de la branche d’intégration | aussi `base-invalid`, `base-missing`, `spec-unreadable`, `ambiguous`, `epic-branch-empty` |
| `from` d’une fusion, `atelier review-measures --json` | `default-branch` | `base-branch` ; la commande exige `.claude/atelier.json` |
| `push.reason` de `atelier remote --json` | `default-branch` | `protected-branch` |
| `atelier remote --json` | sans `project.protected` | `project.protected` ajouté |
| `baseBranch` de `atelier status --json` | branche d’intégration, sinon branche par défaut | base du chantier, quelle que soit la règle qui la donne |

### Section « Process »

L’autorisation de pousser la branche d’un chantier exclut désormais toute branche protégée. Dans chaque projet, relancer `/atelier:init`, puis retirer à la main l’ancienne ligne restée à côté de la nouvelle.

### Conversion des specs

Toutes les specs de chaque projet sont concernées, closes, [compagnons](../projet/compagnon) et autres branches compris.

1. Après la mise à jour, lancer `git fetch` dans le dépôt des chantiers, puis `atelier list --all` : les specs à convertir y sont « illisibles ».
2. **Brouillon** : corriger l’en-tête.
3. **Chantier signé ou clos** : ajouter une entrée datée dans « Amendements » (`## Amendments` dans une spec en anglais), puis corriger l’en-tête. Comme tout amendement, la correction demande l’accord de l’utilisateur avant le commit et périme une revue enregistrée.

Par `/atelier:amend`, l’agent retire seulement une clé inconnue. Un renommage, dont `integration_branch` vers `epic_delivery`, revient à l’utilisateur, à la main. Pour de nombreuses specs, un script ponctuel, non commité, peut faire la conversion : relire le diff complet avant le commit.

```markdown
## Amendements
- AAAA-MM-JJ : mise au format 0.61. `tdd: yes` et `supervision: light` retirés de l’en-tête, clés inconnues.
- AAAA-MM-JJ : mise au format 0.61. `integration_branch: yes` remplacé par `epic_delivery: whole`.
```

### Branches ouvertes avant la mise à jour

Avant de reprendre une telle branche, y fusionner d’abord la branche par défaut, qui apporte les specs converties. Avec `origin` et `main` :

```bash
git fetch origin
git merge origin/main
```

Pour l’enfant d’un EPIC livré d’un bloc, fusionner la branche par défaut dans la branche de l’EPIC, puis celle-ci dans l’enfant : la branche par défaut n’est pas sa base.

## Mise à jour vers 0.60

Les tranches du plan changent de [forme](../cycle/conception#la-forme-dans-plan-md), et le plan peut régler le [modèle et l’effort](../cycle/conception#modele-et-effort-dans-le-plan) des sous-agents. L’ancienne forme n’est ni lue ni convertie. Rupture :

- **chantiers signés** : un plan accepté à l’ancienne forme est [illisible](./configuration#plan-illisible), et le chantier n’avance plus tant qu’il n’est pas repris. Un plan pas encore accepté laisse le chantier à l’étape `/atelier:plan`, qui le réécrit ;
- **chantiers clos** : l’étape et le texte affichés sont les mêmes qu’avant, mais `atelier decisions` y refuse l’ancienne forme. Le nombre de tranches des sorties JSON peut changer ;
- **chantiers abandonnés** : la tranche en cours ne s’affiche plus ;
- **codes JSON** : les scripts qui lisent ces sorties sont à adapter. `schemaVersion` de `atelier overview --json` ne change pas.

| Sortie | Avant | À partir de 0.60 |
|---|---|---|
| Étape de `atelier list --json` et `overview --json` | pas de code pour un plan | `plan-unreadable` |
| `workItem.unreadable` de `atelier status --json` | `{ file, key, value }` | ou `{ file, problems }` pour un plan |
| `sources` de `atelier agent-settings` | `argument`, `user`, `recommended` | et `plan` |
| `atelier agent-settings planner` | sans `planChoices` | avec `planChoices` |

Les plans ouverts se reprennent à la main :

1. après la mise à jour, dans chaque projet ([compagnons](../projet/compagnon) compris), lancer `git fetch` dans le dépôt des chantiers (le compagnon, le cas échéant), puis repérer les chantiers « plan illisible » par `atelier list`, qui lit toutes les branches connues. Un chantier pas encore repris pour la [0.59](#mise-a-jour-vers-0-59) écrit directement la nouvelle forme ;
2. sur chacun (`/atelier:use <ID>`), réécrire la section « Tranches » en gardant les numéros. Le segment « Supervision » devient une ligne « Supervision », sa raison allant en « Détail ». La raison d’une tranche sans TDD passe en « Détail » de la ligne « TDD », « sans livrable de code » devient « Livrable : sans code », et les liens test ↔ critère d’un compagnon se placent sous le tableau de leur tranche ;
3. vérifier par `atelier check-plan`, puis commiter par `atelier commit-docs`.

Avant :

```markdown
## Tranches
1. Export CSV — AC couverts : AC-3, AC-4 — TDD : oui — Supervision : full (format délicat)
   - Colonnes reprises de l’écran de liste.
2. Journal de l’essai — TDD : non (rien à tester) — Supervision : light — sans livrable de code
```

Après :

```markdown
## Tranches

### 1. Export CSV

| Champ       | Valeur     | Détail         |
|-------------|------------|----------------|
| AC couverts | AC-3, AC-4 |                |
| TDD         | oui        |                |
| Supervision | full       | format délicat |

- Colonnes reprises de l’écran de liste.

### 2. Journal de l’essai

| Champ       | Valeur    | Détail        |
|-------------|-----------|---------------|
| TDD         | non       | rien à tester |
| Supervision | light     |               |
| Livrable    | sans code |               |
```

## Mise à jour vers 0.59

La spec ne porte plus aucun réglage de conduite : le TDD et la [supervision](../fondations/supervision) se déclarent au plan, tranche par tranche. Il n’y a ni migration ni lecture de l’ancien format. Rupture :

- **clés `tdd` et `supervision` de la spec** : atelier ne les connaît plus, et refuse toute clé inconnue dans l’en-tête d’un chantier non clos, `EPIC` compris. `atelier check-spec` et `atelier sign` la refusent, `atelier status` la signale ;
- **plan obligatoire** pour tous les types, `FIX`, `TEC` et `SPIKE` compris : sans plan accepté, ni code ni test ne s’écrivent. Chaque tranche, y compris la tranche unique, déclare son `TDD` et sa `Supervision` ;
- **travaux en cours** : `atelier list --ready` ne compte plus un chantier signé tant que son plan n’est pas accepté, `FIX`, `TEC` et `SPIKE` compris. Une limite `wipLimit` réglée d’après l’ancien compte est à revoir ;
- **preuves ponctuelles** : lues dans le plan seul ;
- **`SPIKE` sans TDD** : il suit le cycle des autres types, et sa revue est exigée. L’arrêt `spike-without-tdd` de l’autopilot et l’argument de tranche de `/atelier:build` sont retirés ;
- **`atelier set-tdd`** : la commande ne change que la tranche en cours, après acceptation du plan, et s’inscrit dans `decisions.md`, plus dans les amendements de la spec ;
- **sorties JSON** : les scripts qui les lisent sont à adapter.

| Sortie | Changement |
|---|---|
| `workItem.supervision` de `atelier status --json` | niveau en vigueur, `null` avant l’acceptation du plan |
| `workItem.supervisionProblem` | problème du niveau en vigueur seul |
| `workItem.supervisionDefaultProblem`, `workItem.needsPlan` | clés ajoutées |
| `schemaVersion` de `atelier overview --json` | 5 → 6 |
| `step`, `state`, `ready`, `blocked` et `wip.count` de `atelier overview --json`, `atelier list --json` et `atelier list --ready --json` | un chantier signé dont le plan n’est pas accepté est à l’étape `plan`, prêt ou bloqué, et ne compte plus dans les travaux en cours |
| `atelier decisions --json` | clé `toPresent` ajoutée |
| `atelier agent-settings planner` | clé `supervision` (`level`, `source`) ajoutée |

Dans la section « Process » du `CLAUDE.md` de chaque projet, remplacer la ligne « Pas de modification de code tant que… » par celle de `atelier template process` : elle exige désormais aussi un plan accepté.

En 0.59, un chantier clos n’est pas contrôlé ; la [0.61](#mise-a-jour-vers-0-61) change cela. Les autres chantiers sont à reprendre sur leur branche, [compagnons](../projet/compagnon) compris.

**Brouillon** : retirer les deux clés de l’en-tête.

**Chantier signé** :

1. Retirer les deux clés par un amendement (`/atelier:amend`) : une entrée datée dans « Amendements », puis le retrait des lignes, que la garde accepte alors de l’agent, et le commit sur accord de l’utilisateur. Comme tout amendement, il périme une revue déjà enregistrée et fait de la tranche en cours une [tranche reprise](../cycle/implementation#valider-puis-commiter).
2. Pour un `EPIC`, il ne reste rien à faire si `plan.md` existe.
3. Lancer `/atelier:plan`, ou compléter le plan à la main : ajouter `— Supervision : full` (ou `light`, `minimal`) à **chaque** tranche, finies comprises, à côté de son `TDD`. Sans `plan.md`, l’écrire avec au moins une tranche dans la section « Tranches » et y déplacer les preuves ponctuelles que nommait la spec. Une tranche dont les tests sont figés se déclare `TDD : oui`.
4. Lancer `atelier check-plan` : il nomme chaque tranche à corriger, puis écrit dans la spec le TDD et le niveau de la tranche en cours qui manquent (pendant la revue du chantier, le niveau le plus strict du plan). Commiter la spec avec le plan.

Un écart qu’affiche `check-plan` entre une valeur en vigueur et le plan s’aligne par [`atelier set-tdd` ou `atelier set-supervision`](../cycle/debrayage#changer-la-conduite-en-cours-de-route).

## Mise à jour vers 0.58

Un compagnon suit la [livraison chez le client](../projet/compagnon#livraison-chez-le-client). Rupture :

- **git 2.39 ou plus récent** est requis, en projet comme en compagnon (voir [La version de git](./limites#la-version-de-git)) ;
- **anciens chantiers déjà livrés** : en compagnon, un chantier clos dont git ne prouve pas la livraison s’affiche « Clos » et attend sa livraison. Les enregistrer en une fois par `/atelier:delivered <ID> <ID>…` ;
- **modèle de la vue d’ensemble** : les scripts qui lisent `atelier overview --json` sont à adapter ;
- **causes de blocage** : `atelier list --ready` et la page disent « close » au lieu de « livrée » ; les codes JSON sont inchangés.

| Sortie de `atelier overview --json` | Avant | À partir de 0.58 |
|---|---|---|
| `schemaVersion` | 4 | 5 |
| `delivery` d’un chantier | absente | livraison en compagnon, sinon `null` |
| `state` en compagnon | jamais `delivered` | `delivered` quand la livraison est établie |
| `awaitingDelivery` en compagnon | toujours `false` | `true` pour un chantier `done` pas encore livré |

## Mise à jour vers 0.57

L’état d’une [suite](../fondations/chantier#etat-d-une-suite) devient celui du chantier qui la reprend. Rupture :

- **`in-progress` change de sens** : il ne désigne plus toute suite citée, mais celle dont le chantier le plus avancé est en cours. Une suite reprise par un brouillon est `draft` ;
- **JSON des suites** : les scripts qui lisent `atelier follow-ups --json` (sans numéro de version) ou `atelier overview --json` sont à adapter ;
- **fermeture à la main** : `atelier close-follow-up` accepte désormais une suite que seuls des chantiers abandonnés reprenaient, et son refus donne l’état du chantier ;
- **commits sans chantier** : dans la vue d’ensemble, ils ne sont plus comptés mais listés, chacun avec son type, et `history.unattachedCommits` remplace `history.unattachedCount` ; la réservation du numéro d’un chantier connu rejoint les commits de ce chantier, comme un commit au sujet `[<ID>] …`, même hors de `commitFormat`.

| Sortie | Avant | À partir de 0.57 |
|---|---|---|
| `schemaVersion` de `atelier overview --json` | 3 | 4 |
| `state` d’une suite, dans les deux JSON | `open` ou `in-progress` | `open`, `draft`, `signed`, `blocked`, `ready`, `in-progress`, `done` ou `delivered` |
| `by`, dans les deux JSON | `id`, `branches` | `id`, `state`, `branches` |
| Commits sans chantier, dans `history` de `atelier overview --json` | `unattachedCount` (leur nombre) | `unattachedCommits` (leur liste, le plus récent d’abord, chacun avec `kind`) |
| Réservation du numéro d’un chantier connu, dans `history` | comptée dans `unattachedCount` | dans les `commits` de ce chantier |

La page de la vue d’ensemble change aussi, sans rien à adapter :

- **filtres** : des pastilles à choix multiple remplacent les listes « État », « Type » et « Relation » ;
- **chantiers clos** : le bouton « Montrer les clos » disparaît. Une pastille « Ouverts », choisie à l’ouverture, les écarte ; les pastilles « Clos », « Livré » et « Abandonné » les montrent, seules ou avec « Ouverts », et aucune pastille choisie montre tout. Un cadre réunit « Ouverts » et les états qu’elle couvre. La recherche et les champs ne les montrent plus d’office ;
- **travaux en cours** : la ligne « Travaux en cours (hors EPIC) » ne figure que si le projet déclare une limite `wipLimit` ;
- **suites** : le chantier qui reprend une suite a sa colonne, « Traitée par » ;
- **champs** : un champ « EPIC » remplace la liste « EPIC » ; les champs s’ouvrent par un bouton de filtre dans l’en-tête de leur colonne, y compris « Causes », « Traitée par », les colonnes « Chantier » et « Chantier lié » des relations et « Auteur » ; dans « Relations », le champ du dessus s’appelle « Chantier ou chantier lié » ;
- **historique** : la période passe de 30 à 90 jours, réglable par [`historyDays`](./configuration#claude-atelier-json), et se lit dans l’en-tête de la colonne ;
- **chantiers** : une colonne « Documents » mène à la revue et au bilan, des favoris se choisissent par une étoile, dans une colonne triable, et la provenance d’une branche se lit au survol ;
- **pastilles** : le nombre se lit dans un badge à part ; chaque relation a sa couleur, dans les pastilles, les lignes et les traits du graphe ;
- **remise à zéro** : le lien « Effacer les filtres » remplace « Réinitialiser » et ne touche plus aux champs ni aux tris des en-têtes, qu’efface « Effacer les tris » ; une croix vide chaque champ ;
- **tris** : les boutons d’un identifiant se lisent « ID » puis « N° » ; « Causes » se trie de même, par le premier chantier cité ; « Type » et « Auteur » se trient dans « Sans chantier » ; sous le tri par favoris, une étoile replace aussitôt sa ligne ;
- **présentation** : les en-têtes des tableaux ont un fond, ceux des colonnes sont centrés, comme les liens « Revue » et « Bilan », « À propos » est un tableau, et chaque cause d’un chantier est à la ligne, sans puces ;
- **incohérences** : deux sous-onglets, « Chantiers à l’arrêt », qui ne montre plus les chantiers signés qui avancent, et « Sans chantier ».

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
