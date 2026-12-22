# La supervision

La **supervision** règle la place que vous prenez dans le cycle d’un chantier. Les revues indépendantes restent les mêmes ; ce qui change, c’est qui tranche ce qu’elles remontent. Dans tous les niveaux, chaque sollicitation est une **décision** : options, recommandation, conséquence, jamais un « tu valides ? » qui n’attend qu’un « ok ».

## Les trois niveaux

| Valeur | Affiché | Vous intervenez sur |
|---|---|---|
| `full` (valeur par défaut) | supervision complète | tout, comme avant la supervision réglable |
| `light` | supervision légère | la spec, le plan, les décisions, la revue du chantier |
| `minimal` | supervision minimale | la spec et la revue du chantier |

`full` et `light` appliquent la table ci-dessous. `minimal` se conduit pour l’instant comme `light` : il ne vous laisse jamais moins de place que `light`, et sa délégation propre (avec le dossier de décisions) arrive dans un lot suivant de l’EPIC « Supervision ajustable et autopilot ».

## Qui décide quoi

Ce qui affaiblit une garantie ou change le contrat revient à vous ; ce qui la renforce ou la reformule revient à l’agent.

| Sujet | `full` | `light` | `minimal` |
|---|---|---|---|
| Signature de la spec, acceptation d’un ADR, clôture | vous | vous | vous |
| Amender la spec | vous | vous | vous |
| Validation du plan, dont le TDD de chaque tranche | vous | vous | l’IA ; une tranche sans TDD qui modifie du code est inscrite au dossier de décisions |
| Modifier ou retirer une assertion figée | vous | vous | l’IA, inscrite au dossier de décisions |
| Ajouter un test, reformuler un test sans changer ses assertions | vous | l’IA | l’IA |
| Relecture des tests avant leur gel | relecteur de tests, puis vous ; ses corrections directes vous sont soumises | relecteur de tests | relecteur de tests |
| Point de l’overfit-checker | vous | comme un point de revue | comme un point de revue |
| Validation du commit d’une tranche | vous | l’IA si aucun point ne vous attend | l’IA |
| Écart au plan en cours de tranche | vous | l’IA, consigné ; vous s’il touche le périmètre ou le TDD d’une tranche | l’IA, inscrit au dossier de décisions |
| Point de revue « à discuter » : correction directe | vous | l’IA | l’IA |
| Point de revue « à discuter » : décision (compromis, périmètre, report, exception, écarté) | vous | vous | l’IA, inscrite au dossier de décisions |
| Point bloquant | vous | vous | l’IA décide comment le corriger ; tout autre traitement est inscrit au dossier de décisions |
| Validation d’une revue de tranche | vous | l’IA si aucun point ne vous attend | l’IA |
| Validation de la revue du chantier | vous | vous | vous, sur le dossier de décisions présenté avant la validation |

::: warning Ce qui est déjà livré
Les colonnes `full` et `light` s’appliquent aujourd’hui, à toutes les lignes. La colonne `minimal` décrit le cadre que le lot suivant met en œuvre : en attendant, `minimal` suit la colonne `light`. Le « dossier de décisions » qu’elle cite n’existe pas encore. La signature, l’amendement, l’acceptation d’un ADR et la clôture restent votre « oui » explicite à tous les niveaux.
:::

## La supervision et l’autopilot

L’[autopilot](../agent/autopilot) est un axe **indépendant** de la supervision : il lance les commandes d’étape à votre place, jamais il ne répond à la vôtre. Avec lui, `full` vous laisse répondre à tout sans taper de commande d’étape ; `light`, seulement aux décisions ; `minimal`, une fois livrée sa délégation propre, vous place en product owner (la spec et la revue du chantier). Sans lui, vous tapez les mêmes commandes et vous répondez aux mêmes questions ; l’autopilot n’en ajoute qu’une, à tous les niveaux : [que faire d’un ADR proposé](../agent/autopilot#la-question-sur-un-adr-propose). La matrice des six cas est dans [L’autopilot](../agent/autopilot#independant-de-la-supervision).

## Comment l’IA valide en `light`

En `light`, l’IA valide seule une **revue de tranche** et le **commit d’une tranche** quand aucun point ne vous attend. Ce n’est jamais elle qui en juge à la lecture de `review.md` : pour la revue, c’est la CLI, par `atelier review-ids --json` ([Commandes](../reference/commandes)), qui dit qui valide la revue de la portée en cours (`validation` : `ai`, `user` ou vide) et pourquoi (`validationReason`), et liste ce qui vous attend (`waiting`).

Un point de la portée vous attend quand :

- c’est un **bloquant** (`RB`), quel que soit son traitement : sa correction n’a été relue par personne quand elle vient de la dernière revue ;
- sa dernière occurrence n’est ni `corrigé` ni `test ajouté` (`écarté`, `exception acceptée`, `reporté`, `requalifié`, `spec amendée`, `sans objet`), ou n’a pas de traitement ;
- il est `reporté (tranche N)` vers la tranche en cours ou une tranche passée, et aucune revue de la portée ne l’a repris.

Une section de `review.md` qui ne se lit pas comme une revue (titre `## ` non reconnu, portée impossible, tableau mal titré, ligne de point hors tableau) vous renvoie aussi la validation, avec la raison : ses points ne sont jamais ignorés en silence. Sans revue de la portée consignée, personne ne valide : l’IA ne valide jamais une revue absente.

La **revue du chantier**, la revue unique d’un chantier à tranche unique et la revue d’ensemble d’un EPIC restent les vôtres, à tous les niveaux. Une supervision invalide ne valide rien (validation vide, problème cité), sauf une spec au niveau valide avec une configuration invalide : le niveau de la spec s’applique et le problème de la configuration est cité.

Le commit d’une tranche se fait sans question quand, pendant `/atelier:build`, aucun point de l’overfit-checker n’a été une décision, aucun bloquant n’a été levé, aucune autre décision ne vous a été soumise et `implementer` ne s’est pas arrêté sur un test à revoir. Une tranche reprise (spec amendée, ou tests rouverts par votre décision, depuis le début de la tranche, selon `atelier status --json`) vous revient aussi. Le détail est dans [Implémentation](../cycle/implementation#valider-puis-commiter).

## Ce qui vaut à tous les niveaux

- **Classement des points.** Le reviewer et l’overfit-checker gardent leurs bloquants (`RB`, `OB`) et classent chaque point à discuter en **correction directe**, **décision** ou **information**, avec les règles du relecteur de tests ci-dessous. L’agent peut relever une correction directe en décision, jamais l’abaisser. Une information n’a ni identifiant ni traitement : elle s’écrit en texte libre sous la revue, jamais dans ses tableaux. Voir [La revue](../cycle/revue#classement-des-points).
- **Arrêts.** Une correction qui demande d’amender la spec, ou de modifier ou retirer une assertion figée, arrête le travail pour vous. Ajouter un test, ou le reformuler sans changer ses assertions, ne vous est pas demandé en `light`.
- **Relances bornées.** Une relance porte sur le diff des corrections et ne remonte que des bloquants et des décisions. Après deux revues d’une même portée, l’agent n’en lance pas une troisième de lui-même : il vous présente ce qui reste, avec l’option de relancer.
- **`plan.md` tenu à jour.** Il décrit ce qui a été fait : un écart au plan le met à jour, avec la raison dans `decisions.md`, commités aussitôt après le commit de code qui s’écarte.
- **Marqueur `(Claude)`.** Une entrée de `decisions.md` écrite par l’IA sans votre accord porte `(Claude)` dans son titre : `## AAAA-MM-JJ (Claude) : …`. Une entrée sans ce marqueur porte votre accord ; quand vous validez le commit de la tranche, ses décisions perdent le marqueur. Le même marqueur signale, dans les amendements de la spec, une réouverture des tests faite par l’IA sans vous (`atelier reopen-tests --ai`).
- **Sollicitations.** Toute question de `/atelier:review`, `/atelier:build` et `/atelier:write-tests`, validation comprise, présente les options, une recommandation et la conséquence de chacune.

## Comment le niveau se résout

Une seule règle, celle de la CLI : le champ `supervision` de la spec, sinon la clé `supervision` de [`.claude/atelier.json`](../reference/configuration#claude-atelier-json), sinon `full`. La valeur par défaut met le plus l’humain dans la boucle : l’allègement se choisit, pour le projet ou pour un chantier.

- Un champ vide vaut « non déclaré ».
- Une valeur hors de `full`, `light`, `minimal` (la casse compte : `Light` est refusé), ou une valeur de configuration qui n’est pas du texte, est une **erreur**, jamais un repli : `atelier check-spec` la signale, `atelier sign` refuse de signer, et `atelier status` répond quand même, avec « supervision invalide » et le problème.
- Une spec au niveau valide le garde même si la configuration est invalide : le niveau s’affiche, en avertissement, et le problème de la configuration reste signalé.
- Un **EPIC** n’a pas de niveau : le champ ne s’y applique pas, ses enfants n’en héritent pas, et il se traite comme en `full`.

Le niveau est écrit dans la spec par `/atelier:new` (la valeur par défaut du projet, sans question), annoncé par `/atelier:sign`, puis **figé à la signature** : il ne change plus que par un [amendement](../cycle/amendement). Vous seul écrivez `.claude/atelier.json`. Les skills `new`, `sign` et `write-tests` s’arrêtent sur un niveau invalide plutôt que d’en supposer un.

`atelier status` et le [bandeau d’état](../reference/configuration#bandeau-d-etat) affichent le niveau, et `atelier status --json` l’expose (`workItem.supervision`, `workItem.supervisionProblem`), avec `nextCommand`, la commande d’étape à lancer maintenant. Voir [Commandes](../reference/commandes).

## Le relecteur de tests

Le sous-agent `test-reviewer` relit les tests avant leur gel **à tous les niveaux**. En `light` et `minimal`, il relit **à votre place**. En `full`, il ne vous remplace pas : il passe d’abord, ses corrections directes vous sont soumises comme des décisions, puis vous relisez les tests. Son passage laisse une trace que le gel exige (voir ci-dessous) : en `full`, votre relecture, elle, ne se prouve pas.

- Il cherche l’assertion qui vérifie chaque critère et ses cas limites, jamais la simple présence d’un test.
- Il est lancé **une fois**, en lecture seule, avec les listes que calcule `atelier new-tests --json` : les tests nouveaux et les fichiers à relire en entier, où toute correction d’un test est une décision.
- Il classe chaque point : **correction directe** (ajouter ou renforcer un test), **décision**, **information**. Dans le doute, c’est une décision, et une correction qui touche la spec, un test figé ou une interface publique en est toujours une.
- Il n’a **ni bloquant ni identifiant de point** : un défaut grave qui se corrige en ajoutant un test est une correction directe.

## Des relectures exigées par la CLI

Chaque relecture que prescrit le process est **exigée par la commande qui clôt l’étape**, à tous les niveaux et même débrayé : sans trace d’au moins un passage du relecteur pour l’étape en cours, la commande refuse et nomme le relecteur à lancer et la commande qui le lance. Aucune option ne permet de passer outre.

| Étape | Relecteur | Trace | Commande qui l’exige |
|---|---|---|---|
| Spec | `spec-critic` | `spec_reviewed_at`, la date du passage sur le brouillon | `atelier sign` |
| Tests | `test-reviewer` | `tests_reviewed_at`, pour la tranche en cours | `atelier freeze-tests` |
| Surapprentissage (tranche en TDD) | `overfit-checker` | `overfit_checked_at`, pour la tranche en cours | `atelier set-reviewed` |
| Code | `reviewer` | la section `## Revue N : <portée> : <date>` de `review.md` | `atelier set-reviewed` |
| ADR | `spec-critic` en mode ADR | le numéro de l’ADR dans `adrs_reviewed` | `atelier adr accept` |

La skill enregistre chaque passage juste après lui, par `atelier record-review <spec-critic|test-reviewer|overfit-checker> [--adr NNNN]`, puis commite la spec. La trace ne porte que la date (ou le numéro de l’ADR), jamais le contenu de la relecture ; seules les commandes l’écrivent, la garde d’écriture refuse toute édition de ces champs. Une réouverture des tests efface les traces des tests et du surapprentissage, comme le passage à la tranche suivante. Quand une trace manque, `atelier status` indique la relecture à faire et la skill qui la lance. La preuve vise l’oubli, pas la fraude : une commande d’enregistrement lancée sans que le relecteur soit passé n’est pas détectée.

Les décisions d’architecture sont l’ADR 0036 (qui remplace l’ADR 0019) et l’ADR 0035, dans `docs/adr/` du dépôt d’atelier.
