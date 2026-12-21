# Le chantier

Le **chantier** est l’unité de travail d’atelier : une modification du logiciel, de l’intention au bilan.

> Un chantier = un identifiant, un dossier, une branche, une PR.

## L’identifiant

Format `<TYPE>-<numéro>` : `FEAT-412`, `FIX-431`, `TEC-437`.

- Le **compteur est unique par projet**, tous types confondus. `FIX-431` peut suivre `FEAT-430`.
- Sans identifiant fourni, `/atelier:new` récupère d’abord le remote (`git fetch`), puis prend le numéro suivant le plus grand déjà utilisé, y compris dans l’historique git de toutes les branches (les anciens préfixes comme `FEA-26` ou `BUG-421` comptent).
- Le commit du brouillon (`docs(work-items): [<ID>] spec draft` avec la convention par défaut), poussé dès l’ouverture, **réserve le numéro** quand sa branche ou son sujet le porte : les autres le voient après leur propre `git fetch` (sinon, voir [L’identifiant non réservé](../reference/limites#l-identifiant-non-reserve)). Un numéro réservé reste pris, même si le chantier est abandonné ou renuméroté.

## Partout le même identifiant

| Où | Format (branche, commits, PR : valeurs par défaut) | Exemple |
|---|---|---|
| Dossier | `docs/work-items/<ID>-<slug>/` | `docs/work-items/FIX-431-reconnexion/` |
| Branche | `<type>/<ID>-<slug>` | `fix/FIX-431-reconnexion` |
| Commits | `<prefix>(<scope>): [<ID>] <description>` | `fix(sync): [FIX-431] disable network in background` |
| PR | `[<ID>] <titre>` | `[FIX-431] Reconnexion après mise en veille` |
| Tests | Le nom finit par l’étiquette du critère (hors compagnon) | `reconnecte après 30 s en arrière-plan [FIX-431 AC-1]` |

Les formats de branche et de commit sont ceux d’atelier quand le projet n’en déclare pas : un projet qui a ses propres règles (`feature/JIRA-123-…`, `JIRA-123: …`) les déclare dans `.claude/atelier.json`, ou n’en déclare aucune (voir [conventions déclarées](../reference/configuration#conventions-de-branche-et-de-commit)). atelier construit alors noms et sujets selon elles, et `atelier check-commits` vérifie les commits du chantier avant la revue et la clôture.

Le type de chantier est indépendant du préfixe de commit : un chantier `TEC` peut produire des commits `fix(ci)` ou `feat(envelopes)`.

Pour parcourir les chantiers du projet sans fouiller `docs/work-items/`, `/atelier:list` les liste (arbre courant et autres branches) avec leur statut et leur étape, et `/atelier:open <ID>` ouvre le dossier d’un chantier de l’arbre courant. Pour une vue d’ensemble (tous les chantiers, prêts et bloqués, suites ouvertes des bilans, incohérences, graphe des relations), `/atelier:overview` écrit une page locale et l’ouvre dans votre navigateur.

## Le chantier actif

Le chantier actif est celui que vous avez **rattaché à la branche** avec `/atelier:use <ID>` (ou que `/atelier:new` y a rattaché). Chaque chantier a une **branche officielle** : celle que déclare sa version officielle (le `branch:` de sa spec sur cette branche). atelier ne lit ni le nom de la branche ni les commits pour le trouver : la convention de branche, quelle qu’elle soit, est sans effet sur la reconnaissance du chantier.

`atelier use` écrit à deux endroits :

- le **pointeur** `.atelier/pointer.json`, qui associe la branche à l’identifiant. Il est propre à la copie de travail et **jamais versionné** : chaque clone, chaque worktree a le sien ;
- le champ `branch:` de l’en-tête de la spec, versionné, qui dit sur quelle branche le chantier se mène. `atelier use` ne le remplit que s’il est vide (chantier neuf) et vous demande alors de commiter la spec ; `/atelier:use` le fait pour vous (description `use branch`) et pousse, sauf sur la branche par défaut où le commit reste local.

`/atelier:use <ID>` sur un chantier dont `branch:` est rempli **bascule** sur sa branche officielle (`git switch` ; si la branche locale est en retard sur son remote, un avertissement le dit, sans mise à jour) au lieu de réécrire `branch:`. Il refuse quand la branche officielle est introuvable, ambiguë, ou que la branche locale et sa distante ont divergé (fusionnez-les d’abord), ou quand l’arbre n’est pas propre. `/atelier:use <ID> --here` mène le chantier sur la **branche courante** sans changer `branch:` : un fork, utile par exemple dans une session cloud dont la branche `claude/…` est imposée. S’il ne contient pas la version officielle mais en est un ancêtre, `HEAD` est d’abord mis à niveau (`merge --ff-only`). Le fork ne vit que dans le pointeur de cette copie de travail ; `atelier status` et le bandeau le signalent (`--json` : `workItem.fork`). Pour changer la branche officielle (décision d’équipe, par exemple un renommage ou une branche disparue), `/atelier:move <ID> [branche]` est la seule commande : elle demande la raison, la consigne dans `decisions.md`, commite la spec et `decisions.md`, puis pousse.

Résolution, dans cet ordre :

1. l’entrée du pointeur pour la branche courante, si le dossier du chantier existe dans l’arbre courant avec sa `spec.md` et s’il n’est pas clos ;
2. sinon, en **repli**, le seul chantier ouvert de l’arbre courant dont `branch:` porte la branche courante (un pointeur absent, effacé ou périmé se retrouve ainsi après un clone ou sur un autre poste) ; s’il y en a plusieurs, aucun n’est choisi et `atelier status` les liste : `/atelier:use <ID>` tranche. Un EPIC sans branche d’intégration n’est jamais candidat du repli ;
3. si ni le pointeur ni le repli ne donnent de chantier, un chantier **clos** (`done`, `abandoned`) désigné par le pointeur reste le chantier actif : le code est alors bloqué avec le motif « clos », plutôt qu’un « aucun chantier » ;
4. sinon, **aucun chantier actif** : `Aucun chantier actif sur cette branche. Ouvre un chantier avec /atelier:new, ou rattache un chantier existant avec /atelier:use <ID>.`

En **HEAD détachée**, il n’y a pas de branche à laquelle rattacher : aucun chantier actif, et `atelier use` refuse. Revenez sur une branche.

`atelier status` indique « (par `branch:`) » quand le chantier vient du repli plutôt que du pointeur, et signale un fork quand le `branch:` de l’arbre courant n’est pas la branche courante. Un EPIC sans branche d’intégration et un chantier clos ne sont jamais présentés comme un fork.

**Migration.** Un chantier ouvert avant cette version n’a pas de `branch:` : il n’est reconnu par aucune branche. Au démarrage d’une session, atelier liste les chantiers ouverts sans `branch:` (seulement quand aucun chantier n’est actif ; un EPIC sans branche d’intégration est ignoré) et propose `/atelier:use <ID>` ; une fois la spec commitée, tous les postes retrouvent le chantier par le repli.

Le code est bloqué :

- sur une branche sans chantier actif (`main` tant qu’aucun chantier n’y est rattaché, HEAD détachée, toute branche sans chantier rattaché) ; ne pas travailler directement sur la branche principale reste une convention recommandée, pas une règle d’atelier ;
- tant que la spec est en brouillon ;
- une fois le chantier clos (`done` ou `abandoned`) : une nouvelle modification, c’est un nouveau chantier.

## L’état du chantier

L’état vit dans l’en-tête de `spec.md`, pas dans un outil :

```yaml
---
id: FEAT-27
type: FEAT
title: Total des enveloppes
status: signed        # draft | signed | done | abandoned
tdd: yes              # yes | no : décision humaine
signed_by: opack
signed_at: 2026-11-18
tests_commit: 8cfa4be # posé au gel des tests, si TDD
---
```

Les champs `status`, `signed_by`, `signed_at`, `done_at` et `tests_commit` ne changent que par la commande `atelier`, et `tdd` aussi une fois la spec signée : l’agent ne peut pas les modifier avec ses outils d’édition.

## Relations entre chantiers

Un chantier en suppose un autre, naît d’un SPIKE ou d’une régression, ou contribue à un EPIC. Ces liens se déclarent dans l’en-tête de la spec, **chez l’enfant seulement** :

| Champ | Sens | Effet |
|---|---|---|
| `rel_parent` | Le chantier appartient à cet EPIC (un seul) | Affiché ; compte pour la clôture de l’EPIC |
| `rel_depends_on` | Le chantier ne peut être livré qu’après ceux-ci | Affiché avec leur statut ; vérifié à la clôture |
| `rel_origin` | Le chantier découle de celui-ci (SPIKE, régression, suite d’un bilan) | Trace ; une référence `<ID>/Fn` met la suite en cours, puis la ferme quand ce chantier est `done` |
| `rel_replaces` | Le chantier reprend un chantier abandonné | Trace ; dans le plan d’un EPIC, inscrit dans le lot du chantier remplacé, le remplaçant y prend sa place (voir [`atelier epic-lot`](../reference/commandes)) |

```yaml
rel_parent: EPIC-40
rel_depends_on: FEAT-41, TEC-42
```

- **Découverts partout, jugés ici.** atelier trouve les chantiers dans toutes les branches (locales et distantes connues), mais un chantier ne compte comme clos que si son statut clos est **dans la branche courante**, c’est-à-dire fusionné. On ne livre pas un chantier dont le prérequis n’est pas dans la branche, et on ne clôt pas un EPIC pendant qu’un enfant avance ailleurs.
- **Vérifiés avant signature** : un `rel_parent` ou un `rel_depends_on` doit exister dans l’une des branches ; un seul parent, qui est un EPIC non clos ; ni auto-référence ni cycle. Une référence `<ID>/Fn` (`rel_origin`) doit viser une suite existante du bilan de `<ID>` dans la branche courante ; `rel_origin` et `rel_replaces` acceptent les identifiants historiques (`BUG-421`).
- **Une dépendance abandonnée bloque** la clôture comme une dépendance ouverte : on retire la relation par amendement, ou on dépend du chantier qui la remplace.
- **Rattachement après coup** : ajouter `rel_parent` à une spec signée passe par un amendement. Un chantier déjà clos ne se rattache pas : l’EPIC le cite dans son contexte.
- **Lot de l’EPIC** : un enfant d’un EPIC planifié est inscrit dans la colonne « Chantier » du plan de l’EPIC ; atelier avertit, sans bloquer, quand il ne l’est pas (voir [EPIC : ensemble de chantiers](./types#epic-ensemble-de-chantiers)).
- `atelier status` affiche les relations du chantier courant et, pour un EPIC, ses enfants calculés.
- **Base d’un chantier** : la branche dont il part et contre laquelle il est revu. C’est la branche par défaut, sauf pour l’enfant d’un [EPIC à branche d’intégration](./types#epic-a-branche-d-integration) : sa base est la branche d’intégration de l’EPIC ancêtre le plus proche qui déclare `integration_branch: yes`. `atelier status --json` l’expose (`baseBranch`, et l’EPIC qui l’impose dans `baseEpic`).

Supprimer le plugin ne fait rien perdre : tout est lisible dans git.
