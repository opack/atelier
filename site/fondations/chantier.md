# Le chantier

Le **chantier** est l’unité de travail d’atelier : une modification du logiciel, de l’intention au bilan.

> Chaque chantier a un identifiant, un dossier, une branche et une PR.

## L’identifiant

Format `<TYPE>-<numéro>` : `FEAT-412`, `FIX-431`, `TEC-437`.

- Le compteur est unique par projet, tous types confondus. `FIX-431` peut suivre `FEAT-430`.
- Sans identifiant fourni, `/atelier:new` le réserve avec `atelier reserve <TYPE> '<titre>'` dans les [compteurs de la branche `atelier`](#la-branche-atelier-et-ses-compteurs), avant de créer la branche et le dossier. Un identifiant fourni sert seulement à [reprendre un numéro réservé](#reprendre-un-identifiant-reserve).
- Un numéro réservé reste pris, même si le chantier est abandonné ou renuméroté.

## La branche `atelier` et ses compteurs

Les numéros des chantiers et des [ADR](../projet/pret-pour-ia#les-adr) se réservent dans un registre : une branche longue `atelier`, sur le remote de la branche par défaut du dépôt qui porte les chantiers (le [compagnon](../projet/compagnon) s’il y en a un, jamais le dépôt du code), quelle que soit la branche courante. Elle ne se récupère qu’en ref de suivi, jamais en branche locale, et contient exactement deux fichiers :

| Fichier | Contenu |
|---|---|
| `last-work-item-id` | dernier numéro de chantier donné, commun à tous les types |
| `last-adr-id` | dernier numéro d’ADR donné |

Chacun est un entier décimal sans zéro en tête, suivi d’un saut de ligne (`125\n`). Une branche `atelier` qui n’a pas exactement ces fichiers à ce format n’est pas un registre : la CLI nomme l’élément fautif et ne pousse rien.

Chaque numéro donné y a son commit, au sujet `reserve <ID> · <titre>` (`reserve FEAT-130 · Export CSV`, `reserve ADR 0056 · Format des exports`) : l’historique de la branche dit qui a pris quel numéro, quand et pour quoi. Un commit d’une autre forme est ignoré, et le titre gravé ne suit pas un changement ultérieur.

`atelier reserve <TYPE> '<titre>'` récupère la branche, pousse le commit sans force et sans les hooks du dépôt, et recommence (cinq fois au plus) si un autre a réservé entre-temps. La réservation dure 30 secondes au plus et ne demande rien : elle ne pousse que des commits de registre.

### L’amorçage

Quand la branche n’existe pas encore sur le remote, la première réservation récupère toutes ses branches, puis crée `atelier` par un commit sans parent qui pose chaque compteur au plus grand numéro déjà utilisé : dossiers de chantier de toutes les branches, noms de branche et sujets de commit pour les chantiers, fichiers d’ADR pour les ADR. La commande annonce la création. Une fois amorcé, le registre est la seule source des numéros.

### Protéger la branche

Chez l’hébergeur, protéger `atelier` contre le force push et la suppression, et rien d’autre : une règle qui exige une PR ou des statuts de CI ferait refuser chaque réservation. atelier ne la force ni ne la supprime jamais.

Exclure aussi la branche de la CI : un workflow déclenché par tout push tournerait à chaque réservation. Avec GitHub Actions, ajouter `branches-ignore: [atelier]` sous `on.push` (inutile quand une liste `branches` qui ne la couvre pas filtre déjà le workflow).

### Travailler hors ligne

Quand la réservation est impossible (registre illisible, plusieurs remotes sans choix, récupération ou push en échec), rien ne bloque : la commande donne le numéro suivant de ce qu’elle voit, le dit **non réservé** et sort avec le code 3. Elle le note **en attente**, avec son titre, dans un fichier du dossier git commun du dépôt (`atelier-pending-ids`, une ligne `<ID>` tabulation `<titre>`), partagé par les worktrees et jamais commité.

Le **rattrapage** a lieu à chaque réservation réussie depuis ce clone, ou seul par `atelier reserve --sync` :

- un numéro au-dessus du compteur est réservé ;
- un numéro déjà réservé pour le même identifiant et le même titre est tenu pour rattrapé ;
- un numéro pris pour un autre identifiant, ou pour le même sous un autre titre, est une **collision** : la commande nomme la réservation (auteur, date) et le chantier ou l’ADR à renuméroter, et sort avec le code 5 ;
- un numéro sous le compteur sans aucune réservation est signalé à part, avec le même code.

La renumérotation reste à la main. Une fois le chantier renuméroté ou abandonné, `atelier reserve --drop <ID>` retire le numéro (`--drop ADR 0056` pour un ADR). Sans aucun remote, il n’y a ni registre ni rattrapage : la numérotation suit l’historique local, et rien n’est noté.

### Reprendre un identifiant réservé

Session interrompue avant la création du dossier, chantier perdu à recréer : `atelier reserve --check <ID> '<titre>'` dit si l’identifiant peut être repris, sans rien changer au registre. `/atelier:new` l’accepte s’il est réservé et qu’aucun dossier ne le porte, après avoir montré la réservation à l’utilisateur et demandé sa confirmation. Hors ligne, il continue avec un avertissement et note l’identifiant en attente.

## Emplacements de l’identifiant

| Emplacement | Format (branche, commits, PR : valeurs par défaut) | Exemple |
|---|---|---|
| Dossier | `docs/work-items/<ID>-<slug>/` | `docs/work-items/FIX-431-reconnexion/` |
| Branche | `<type>/<ID>-<slug>` | `fix/FIX-431-reconnexion` |
| Commits | `<prefix>(<scope>): [<ID>] <description>` | `fix(sync): [FIX-431] disable network in background` |
| PR | `[<ID>] <titre>` | `[FIX-431] Reconnexion après mise en veille` |
| Tests | Le nom finit par l’étiquette du critère (hors compagnon) | `reconnecte après 30 s en arrière-plan [FIX-431 AC-1]` |

Les formats de branche et de commit sont ceux d’atelier quand le projet n’en déclare pas : un projet qui a ses propres règles (`feature/JIRA-123-…`, `JIRA-123: …`) les déclare dans `.claude/atelier.json`, ou n’en déclare aucune (voir [conventions déclarées](../reference/configuration#conventions-de-branche-et-de-commit)). atelier construit alors noms et sujets selon elles, et `atelier check-commits` vérifie les commits du chantier avant la revue et la clôture.

Le type de chantier est indépendant du préfixe de commit : un chantier `TEC` peut produire des commits `fix(ci)` ou `feat(envelopes)`.

Pour parcourir les chantiers du projet sans fouiller `docs/work-items/`, `/atelier:list` les liste (arbre courant et autres branches) avec leur statut et leur étape, et `/atelier:open <ID>` ouvre le dossier d’un chantier de l’arbre courant. Pour une vue d’ensemble (tous les chantiers, prêts et bloqués, suites ouvertes des bilans, incohérences, historique des 90 derniers jours par défaut, graphe des relations), `/atelier:overview` écrit une page locale et l’ouvre dans le navigateur.

## La base d’un chantier

La **base** d’un chantier est la branche dont il part, contre laquelle il est revu, que vise sa PR et où sa livraison est jugée. Sans réglage, c’est la [branche par défaut](../reference/limites#le-remote-et-la-branche-par-defaut) de git. Trois réglages facultatifs la changent :

| Réglage | Lieu | Valeur | Rôle |
|---|---|---|---|
| `branchBase` | `.claude/atelier.json` | nom de branche, sans remote | base du projet |
| `branch_base` | en-tête de spec, tout type | nom de branche, sans remote | base de ce chantier, quand elle diffère |
| `epic_delivery` | en-tête de spec, `EPIC` seulement | `whole` ou `by_lot` (vide : `by_lot`) | façon de livrer l’EPIC ; avec `whole`, sa branche est la [base de ses enfants](./types#epic-a-branche-d-integration) |

Un chantier qui ne déclare rien prend la base que fixe son EPIC ancêtre le plus proche, à défaut celle du projet. La référence donne [l’ordre exact](../reference/configuration#branche-de-base), les [branches protégées](../reference/configuration#branches-protegees) et les cas de [base indisponible](../reference/configuration#base-indisponible). La commande `atelier base --json` donne la base d’un chantier : les skills la lisent là. Une base déclarée et introuvable n’est jamais remplacée par une autre.

`/atelier:new` ne pose pas de question sur la base : l’utilisateur la demande quand elle diffère (« à partir de release/1.x »), et la spec porte alors `branch_base`.

Une base déclarée est une **branche protégée**, comme la branche par défaut : atelier n’y rattache aucun nouveau chantier et n’y pousse pas.

### Usages

- **Projet qui travaille sur `dev`** : déclarer `"branchBase": "dev"`. Sans cette clé, un clone sans `<remote>/HEAD`, comme un clone cloud, prend `main`. Pour un chantier ouvert sur `dev` avant la déclaration, voir les [limites](../reference/limites#la-branche-de-base).
- **Correctif urgent depuis `main`** (hotfix) : demander cette base à l’ouverture (`/atelier:new FIX … à partir de main`). La branche part de `main`, la spec porte `branch_base: main` et la PR vise `main`. Le report vers `dev` se fait hors d’atelier ; l’historique et les suites du correctif n’apparaissent dans la vue d’ensemble qu’après ce report.
- **Une branche par version** (`release/1.x`) : chaque correctif déclare `branch_base: release/1.x`, et sa revue ne porte que sur son propre travail. Pour une série, un `EPIC` livré lot par lot qui déclare `branch_base` la donne à ses enfants. Reporter aussi `branchBase` dans la configuration de la branche de version : sans cette clé, les listes lancées depuis elle sont faussées ([Garanties et limites](../reference/limites#la-branche-de-base)). atelier ne suit pas le report d’un correctif d’une version à l’autre.
- **Branches d’environnement** (`staging`, `preprod`) : elles relèvent du déploiement. Elles ne sont ni `branchBase` ni `branch_base`, et atelier ne suit pas les promotions.

## Le chantier actif

Le chantier actif est celui que l’utilisateur a rattaché à la branche avec `/atelier:use <ID>` (ou que `/atelier:new` y a rattaché). Chaque chantier a une **branche officielle** : celle que déclare sa version officielle (le `branch:` de sa spec sur cette branche). atelier ne lit ni le nom de la branche ni les commits pour le trouver : la convention de branche, quelle qu’elle soit, est sans effet sur la reconnaissance du chantier.

`atelier use` écrit à deux endroits :

- le **pointeur** `.atelier/pointer.json`, qui associe la branche à l’identifiant. Il est propre à la copie de travail et jamais versionné : chaque clone, chaque worktree a le sien ;
- le champ `branch:` de l’en-tête de la spec, versionné, qui dit sur quelle branche le chantier se mène. `atelier use` ne le remplit que s’il est vide (chantier neuf) et demande alors de commiter la spec ; `/atelier:use` s’en charge (description `use branch`) et pousse, sauf sur une branche protégée, où le commit reste local.

`/atelier:use <ID>` sur un chantier dont `branch:` est rempli bascule sur sa branche officielle (`git switch` ; si la branche locale est en retard sur son remote, un avertissement le dit, sans mise à jour) au lieu de réécrire `branch:`. Il refuse quand la branche officielle est introuvable, ambiguë, ou que la branche locale et sa distante ont divergé (les fusionner d’abord), ou quand l’arbre n’est pas propre. `/atelier:use <ID> --here` mène le chantier sur la branche courante sans changer `branch:` : un fork, utile par exemple dans une session cloud dont la branche `claude/…` est imposée. S’il ne contient pas la version officielle mais en est un ancêtre, `HEAD` est d’abord mis à niveau (`merge --ff-only`). Le fork ne vit que dans le pointeur de cette copie de travail ; `atelier status` et le bandeau le signalent (`--json` : `workItem.fork`). Pour changer la branche officielle (décision d’équipe, par exemple un renommage ou une branche disparue), `/atelier:move <ID> [branche]` est la seule commande : elle demande la raison, la consigne dans `decisions.md`, commite la spec et `decisions.md`, puis pousse.

Résolution, dans cet ordre :

1. l’entrée du pointeur pour la branche courante, si le dossier du chantier existe dans l’arbre courant avec sa `spec.md` et s’il n’est pas clos ;
2. sinon, en **repli**, le seul chantier ouvert de l’arbre courant dont `branch:` porte la branche courante (un pointeur absent, effacé ou périmé se retrouve ainsi après un clone ou sur un autre poste) ; s’il y en a plusieurs, aucun n’est choisi et `atelier status` les liste : `/atelier:use <ID>` tranche. Un EPIC sans branche d’intégration n’est jamais candidat du repli ;
3. si ni le pointeur ni le repli ne donnent de chantier, un chantier clos (`done`, `abandoned`) désigné par le pointeur reste le chantier actif : le code est alors bloqué avec le motif « clos », plutôt qu’un « aucun chantier » ;
4. sinon, aucun chantier actif : `Aucun chantier actif sur cette branche. Ouvre un chantier avec /atelier:new, ou rattache un chantier existant avec /atelier:use <ID>.`

En HEAD détachée, il n’y a pas de branche à laquelle rattacher : aucun chantier actif, et `atelier use` refuse. Revenir sur une branche.

`atelier status` indique « (par `branch:`) » quand le chantier vient du repli plutôt que du pointeur, et signale un fork quand le `branch:` de l’arbre courant n’est pas la branche courante. Un EPIC sans branche d’intégration et un chantier clos ne sont jamais présentés comme un fork.

Un chantier sans `branch:` n’est reconnu par aucune branche. Au démarrage d’une session, atelier liste les chantiers ouverts sans `branch:` (seulement quand aucun chantier n’est actif ; un EPIC sans branche d’intégration est ignoré) et propose `/atelier:use <ID>` ; une fois la spec commitée, tous les postes retrouvent le chantier par le repli.

Le code est bloqué :

- sur une branche sans chantier actif (`main` tant qu’aucun chantier n’y est rattaché, HEAD détachée, toute branche sans chantier rattaché) ; atelier ne rattache aucun nouveau chantier à une [branche protégée](#la-base-d-un-chantier) ;
- tant que la spec est en brouillon ;
- tant que le plan n’est pas accepté par `atelier check-plan` ;
- une fois le chantier clos (`done` ou `abandoned`) : une nouvelle modification, c’est un nouveau chantier.

## L’état du chantier

L’état vit dans l’en-tête de `spec.md`, pas dans un outil :

```yaml
---
id: FEAT-27
type: FEAT
title: Total des enveloppes
status: signed        # draft | signed | done | abandoned
signed_by: opack
signed_at: 2026-11-18
slice_tdd: yes        # TDD de la tranche en cours, repris du plan
slice_supervision: light  # niveau en vigueur, repris du plan
tests_commit: 8cfa4be # posé au gel des tests, si TDD
---
```

Les champs `status`, `signed_by`, `signed_at`, `done_at`, `tests_commit`, `slice_tdd` et `slice_supervision` ne changent que par la commande `atelier` : l’agent ne peut pas les modifier avec ses outils d’édition. La spec ne porte aucun réglage de conduite : le TDD et la supervision se décident au [plan](../cycle/conception#tdd-et-supervision-par-tranche), et ces deux champs disent ce qui s’applique. Une clé d’en-tête qu’atelier ne connaît pas est signalée pour tout chantier non clos, et empêche la signature (voir [Mises à jour](../reference/mises-a-jour)).

Dans un [compagnon](../projet/compagnon#livraison-chez-le-client), la clé `delivered_at` enregistre en plus la livraison chez le client, avec la même protection ; le statut reste `done`.

## Relations entre chantiers

Un chantier en suppose un autre, naît d’un SPIKE ou d’une régression, ou contribue à un EPIC. Ces liens se déclarent dans l’en-tête de la spec, chez l’enfant seulement :

| Champ | Sens | Effet |
|---|---|---|
| `rel_parent` | Le chantier appartient à cet EPIC (un seul) | Affiché ; compte pour la clôture de l’EPIC |
| `rel_depends_on` | Le chantier ne peut être clos qu’après ceux-ci | Affiché avec leur statut ; vérifié à la clôture |
| `rel_origin` | Le chantier découle de celui-ci (SPIKE, régression, suite d’un bilan) | Trace ; une référence `<ID>/Fn` [reprend la suite](#etat-d-une-suite), puis la ferme quand ce chantier est `done` |
| `rel_replaces` | Le chantier reprend un chantier abandonné | Trace ; dans le plan d’un EPIC, inscrit dans le lot du chantier remplacé, le remplaçant y prend sa place (voir [`atelier epic-lot`](../reference/commandes)) |

```yaml
rel_parent: EPIC-40
rel_depends_on: FEAT-41, TEC-42
```

- **Découverts partout, jugés ici.** atelier trouve les chantiers dans toutes les branches (locales et distantes connues), mais un chantier ne compte comme clos que si son statut clos est dans la branche courante, c’est-à-dire fusionné. On ne clôt pas un chantier dont le prérequis n’est pas dans la branche, et on ne clôt pas un EPIC pendant qu’un enfant avance ailleurs.
- **Vérifiés avant signature** : un `rel_parent` ou un `rel_depends_on` doit exister dans l’une des branches ; un seul parent, qui est un EPIC non clos ; ni auto-référence ni cycle. Une référence `<ID>/Fn` (`rel_origin`) doit viser une suite existante du bilan de `<ID>` dans la branche courante ; `rel_origin` et `rel_replaces` acceptent les identifiants historiques (`BUG-421`).
- **Une dépendance abandonnée bloque** la clôture comme une dépendance ouverte : on retire la relation par amendement, ou on dépend du chantier qui la remplace.
- **Rattachement après coup** : ajouter `rel_parent` à une spec signée passe par un amendement. Un chantier déjà clos ne se rattache pas : l’EPIC le cite dans son contexte.
- **Lot de l’EPIC** : un enfant d’un EPIC planifié est inscrit dans la colonne « Chantier » du plan de l’EPIC ; atelier avertit, sans bloquer, quand il ne l’est pas (voir [EPIC : ensemble de chantiers](./types#epic-ensemble-de-chantiers)).
- `atelier status` affiche les relations du chantier courant et, pour un EPIC, ses enfants calculés.
- `rel_parent` compte aussi pour la [base du chantier](#la-base-d-un-chantier).

Supprimer le plugin ne fait rien perdre : tout est lisible dans git.

### État d’une suite

Une suite (`<ID>/Fn`) prend l’état du chantier qui la reprend, dans `atelier follow-ups` comme dans la vue d’ensemble :

| État de la suite | Condition |
|---|---|
| ouverte | aucun chantier ne la reprend, ou seulement des chantiers abandonnés |
| brouillon, signé, bloqué, prêt, en cours, clos, livré | un chantier la reprend ; à plusieurs, le plus avancé, dans cet ordre |
| fermée (absente des listes) | ligne de fermeture, ou chantier `done` dans l’arbre où la commande juge les suites |

« Clos » ou « livré » se lit quand le chantier est terminé ailleurs : la suite se ferme à la fusion ou à la mise à jour de la branche. Une suite reprise, même par un brouillon, ne se ferme pas à la main.
