# Types de chantier

Six types sont définis, pas plus. Le type choisit le template de spec et les questions posées. Les étapes sont les mêmes pour tous (spec, signature, plan, tranches, revue, clôture), sauf pour l’`EPIC`, qui se découpe en chantiers. Le [TDD et la supervision](../cycle/conception#tdd-et-supervision-par-tranche) se décident au plan, tranche par tranche.

## FEAT : fonctionnalité

Une fonctionnalité à créer ou à améliorer, avec un impact utilisateur.

- **Spec** : contexte, description, critères d’acceptation, non-fonctionnel (sécurité, performance, accessibilité, données personnelles).
- **TDD** : souvent oui.

## FIX : correction

Un bug à corriger, signalé par Sentry, un utilisateur ou une issue.

- **Déroulé** : la [voie rapide](../cycle/correction), avec une spec courte.
- **Spec** courte : problème, reproduction, cause probable avec sa preuve, solution, critère de non-régression.
- **TDD** : souvent oui, avec un test qui reproduit le bug.

## REF : refactor

Une restructuration du code, sans changement de comportement.

- **Spec** : périmètre, pourquoi maintenant, état cible, preuve de non-régression, stratégie, critère de fin (au moins un critère numéroté `AC-x`).
- **TDD** : si le TDD est retenu, les tests sont des **tests de caractérisation**, qui figent le comportement actuel et doivent passer avant le refactor.

::: warning Règle d’or
Si le comportement change, ce n’est pas un REF : c’est un FEAT ou un FIX.
:::

## TEC : chantier technique

Sans impact utilisateur direct : CI, outillage, dépendances, configuration (ESLint…), sécurité, infra, migration de données.

- **Spec** : quoi, pourquoi, vérification, avec au moins un critère numéroté `AC-x` ; il peut se vérifier hors test, par un moyen observable (revue, CI, déploiement, mesure). Pour une petite maintenance, ces trois lignes suffisent.
- **TDD** : souvent non.

Une petite maintenance est un `TEC` avec une spec de trois lignes, jamais un chantier sans spec : on veut toujours savoir pourquoi la règle ESLint a changé.

```markdown
## 1. Quoi
Interdire `console.log` dans `src/` (règle ESLint `no-console`).

## 2. Pourquoi
Des traces de debug sont parties en production deux fois ce trimestre.

## 5. Vérification
- AC-1 : Étant donné un `console.log` dans `src/`, quand la CI lance le lint, alors elle échoue.
```

## SPIKE : exploration

Une exploration bornée dans le temps pour répondre à une question.

- **Spec** : la question, pourquoi, le budget de temps, ce qui compte comme réponse.
- **Code jetable, retiré avant la clôture** : le code n’est jamais fusionné, le chantier l’est. Un `SPIKE` se fusionne toujours, mais n’apporte que ses documents (spec, bilan, `decisions.md`, ADR) : son code et ses tests sont retirés de la branche avant le bilan (voir [la clôture](../cycle/cloture#cloture-d-un-spike)). Le livrable est une réponse dans le bilan, puis selon le cas une décision, l’abandon, ou un chantier à ouvrir, écrit en suite `Fn` dans « Suites ».
- **TDD** : souvent non, le code étant jetable.
- **Revue** : obligatoire, comme pour les autres types. Elle vérifie que le code exploré soutient la réponse, avant son retrait, qui ne la périme pas.
- **Branche** : un `SPIKE` se clôt sur sa propre branche, celle que déclare son `branch:`, qu’aucun autre chantier ne partage.

## EPIC : ensemble de chantiers

Une vision plus large qu’un chantier, que plusieurs chantiers rattachés réalisent : « Module gestion client » se concrétise par « Création client », « Contact client »… L’EPIC n’implémente rien : il pose le cadre commun et suit l’avancement.

- **Étapes** : spec, signature, plan (le découpage), chantiers enfants, clôture.
- **Spec** : vision, pourquoi, critères d’acceptation globaux (au moins un `AC-x`), cadre fonctionnel et technique commun, hors périmètre.
- **Plan** : les lots prévus, avec leur type, leur ordre et leurs dépendances pressenties. Écrit une fois puis laissé tel quel : les écarts vont dans `decisions.md`, la confrontation prévu / réalisé dans le bilan. Deux exceptions, que seule la CLI écrit : la colonne « Chantier » du tableau « Lots » et les lots ajoutés en fin de tableau (voir ci-dessous).
- **Lien lot ↔ chantier** : le tableau « Lots » a une colonne « Chantier », juste après « Ordre », qui dit quels chantiers réalisent chaque lot. Elle porte des identifiants séparés par « , » (`FEAT-88, FEAT-100`), ou rien. Tout enfant d’un EPIC planifié doit y figurer, dans un seul lot ; plusieurs chantiers peuvent réaliser le même lot. Après le premier commit du plan, seule la commande [`atelier epic-lot`](../reference/commandes) y écrit, et seulement deux choses : un identifiant dans la colonne, et une ligne de lot ajoutée en fin de tableau pour un enfant qu’aucun lot ne décrit. Le reste du plan n’est jamais réécrit. Retirer un identifiant de la colonne ou le déplacer d’un lot à l’autre, hors reprise, n’a pas de commande : cela se fait à la main, en exception tracée dans le `decisions.md` de l’EPIC. Le rattachement reste déclaré chez l’enfant (`rel_parent`) : la colonne ne fait que le situer dans un lot.
- **Conduite** : le plan ne porte ni TDD ni supervision, un `EPIC` n’ayant pas de tranche. Aucun code sur sa branche, ni revue (sauf la revue d’ensemble d’un [EPIC à branche d’intégration](#epic-a-branche-d-integration)).
- **Clôture** : quand tous ses enfants sont clos et qu’au moins l’un d’eux est `done`. Sinon la vision n’a pas été réalisée : l’EPIC est abandonné.

Un enfant ne s’inscrit dans un lot que si l’objectif du lot et le sien concordent (même intention, même formulée autrement), jamais dans « le moins mauvais » : sinon, un lot est ajouté au plan. La skill propose, l’utilisateur décide ; la CLI ne juge pas. La proposition a lieu à l’ouverture de l’enfant (`/atelier:new`), à la conception du plan de l’EPIC pour les enfants déjà ouverts (`/atelier:plan`), et à la signature ou à l’amendement d’un chantier qui se rattache après coup.

Un chantier s’y rattache par `rel_parent` (voir [les relations entre chantiers](./chantier#relations-entre-chantiers)). Un EPIC peut lui-même appartenir à un EPIC ; au-delà de deux niveaux, le découpage est sans doute trop fin.

Quand une demande couvre plusieurs livrables indépendants, `/atelier:new` propose d’ouvrir un EPIC ; `/atelier:plan` signale un FEAT ou un REF dont le découpage dépasse un chantier. À l’inverse, un EPIC pour un seul livrable est un FEAT.

### EPIC à branche d’intégration

Par défaut (`by_lot`), chaque enfant d’un EPIC part de la [base](./chantier#la-base-d-un-chantier) de l’EPIC et y est fusionné dès qu’il est clos. Quand les lots ne doivent rejoindre cette base qu’ensemble (une fonctionnalité incomplète tant que tous ne sont pas livrés), l’EPIC est livré d’un bloc et le déclare dans l’en-tête de sa spec :

```yaml
epic_delivery: whole
```

Sa branche, celle que déclare son `branch:` (`/atelier:plan` propose `epic/<ID>-<slug>`), devient alors la **branche d’intégration** de ses enfants, du début à la fin de l’EPIC :

- **Ouverture d’un enfant** : `/atelier:new` demande le parent avant de créer la branche ; `atelier base --json --parent <ID>` donne le point de départ, la branche d’intégration à jour. Rien n’est recopié chez l’enfant : il suit l’EPIC si `/atelier:move` le déplace. Il ne déclare pas de `branch_base`.
- **Revue d’un enfant** : sa base est la branche d’intégration. Fusionner la branche d’intégration dans un enfant déjà revu ne périme pas sa revue, sauf résolution de conflits sur du code.
- **Clôture d’un enfant** : sa PR vise la branche d’intégration et se fusionne par un commit de fusion, ni squash ni rebase.
- **La base de l’EPIC avance** : on la fusionne dans la branche d’intégration (`git merge`), jamais de rebase, qui réécrirait les commits revus des enfants.
- **Clôture de l’EPIC** : une revue d’ensemble est obligatoire (cohérence entre lots, critères globaux, résolutions de conflits), puis une seule PR fusionne la branche d’intégration dans la base de l’EPIC. Un point bloquant se corrige par un **enfant correctif** (`FIX` ou `REF` rattaché à l’EPIC), jamais par du code sur la branche de l’EPIC.

Un enfant peut être lui-même un EPIC : un chantier qui ne déclare pas de base prend celle que fixe son EPIC ancêtre le plus proche qui en fixe une. `epic_delivery` se fige à la signature de l’EPIC, et un dépôt réglé pour n’accepter que le squash ne peut pas utiliser `whole`. Un chantier hors de l’EPIC qui dépend d’un enfant clos seulement dans la branche d’intégration attend la clôture de l’EPIC.

## Raisons de se limiter à six types

Chaque type supplémentaire ajoute un template, des questions et des règles à retenir. Six types couvrent la quasi-totalité des cas. Le contenu (marketing, textes) qui n’est pas du code reste hors d’atelier.
