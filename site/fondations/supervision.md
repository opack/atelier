# La supervision

La **supervision** règle la place de l’utilisateur dans le cycle d’un chantier. Les revues indépendantes restent les mêmes ; ce qui change, c’est qui tranche ce qu’elles remontent. Dans tous les niveaux, chaque sollicitation est une décision : options, recommandation, conséquence, jamais un « tu valides ? » qui n’attend qu’un « ok ».

## Les trois niveaux

| Valeur | Affiché | Interventions de l’utilisateur |
|---|---|---|
| `full` (valeur par défaut) | supervision complète | tout, comme avant la supervision réglable |
| `light` | supervision légère | la spec, le plan, les décisions, la revue du chantier |
| `minimal` | supervision minimale | la spec et la revue du chantier |

`full` et `light` appliquent la table ci-dessous. `minimal` se conduit pour l’instant comme `light` : il ne laisse jamais moins de place à l’utilisateur que `light`, et sa délégation propre (avec le dossier de décisions) arrive dans un lot suivant de l’EPIC « Supervision ajustable et autopilot ».

## Répartition des décisions

Ce qui affaiblit une garantie ou change le contrat revient à l’utilisateur ; ce qui la renforce ou la reformule revient à l’agent.

| Sujet | `full` | `light` | `minimal` |
|---|---|---|---|
| Signature de la spec, acceptation d’un ADR, clôture | l’utilisateur | l’utilisateur | l’utilisateur |
| Amender la spec | l’utilisateur | l’utilisateur | l’utilisateur |
| Validation du plan, dont le TDD de chaque tranche | l’utilisateur | l’utilisateur | l’IA ; une tranche sans TDD qui modifie du code est inscrite au dossier de décisions |
| Modifier ou retirer une assertion figée | l’utilisateur | l’utilisateur | l’IA, inscrite au dossier de décisions |
| Ajouter un test, reformuler un test sans changer ses assertions | l’utilisateur | l’IA | l’IA |
| Relecture des tests avant leur gel | relecteur de tests, puis l’utilisateur, à qui les corrections directes du relecteur sont soumises | relecteur de tests | relecteur de tests |
| Point de l’overfit-checker | l’utilisateur | comme un point de revue | comme un point de revue |
| Validation du commit d’une tranche | l’utilisateur | l’IA si aucun point n’attend l’utilisateur | l’IA |
| Écart au plan en cours de tranche | l’utilisateur | l’IA, consigné ; l’utilisateur s’il touche le périmètre ou le TDD d’une tranche | l’IA, inscrit au dossier de décisions |
| Point de revue « à discuter » : correction directe | l’utilisateur | l’IA | l’IA |
| Point de revue « à discuter » : décision (compromis, périmètre, report, exception, écarté) | l’utilisateur | l’utilisateur | l’IA, inscrite au dossier de décisions |
| Point bloquant | l’utilisateur | l’utilisateur | l’IA décide comment le corriger ; tout autre traitement est inscrit au dossier de décisions |
| Validation d’une revue de tranche | l’utilisateur | l’IA si aucun point n’attend l’utilisateur | l’IA |
| Validation de la revue du chantier | l’utilisateur | l’utilisateur | l’utilisateur, sur le dossier de décisions présenté avant la validation |

Une exception à deux lignes de la table, « Modifier ou retirer une assertion figée » et « Point bloquant » : le retrait d’une preuve ponctuelle nommée au plan (ou à la spec, sans plan), dans la tranche qui la retire ou sur un point `RB` ([tests de chantier](../cycle/tests#tests-du-projet-et-tests-de-chantier)). Valider le plan ou la spec qui la nomme vaut décision de la retirer. En `full`, l’utilisateur donne en plus son accord à la réouverture des tests (sans TDD, à la validation du commit) ; en `light` et `minimal`, l’agent la retire sans question et l’annonce. À l’inverse, nommer une preuve en cours de route revient à l’utilisateur, à tous les niveaux.

::: warning Périmètre déjà livré
Les colonnes `full` et `light` s’appliquent aujourd’hui, à toutes les lignes. La colonne `minimal` décrit le cadre que le lot suivant met en œuvre : en attendant, `minimal` suit la colonne `light`. Le « dossier de décisions » qu’elle cite n’existe pas encore. La signature, l’amendement, l’acceptation d’un ADR et la clôture exigent le « oui » explicite de l’utilisateur à tous les niveaux.
:::

## La supervision et l’autopilot

L’[autopilot](../agent/autopilot) est un axe indépendant de la supervision : il lance les commandes d’étape à la place de l’utilisateur, sans jamais répondre à sa place. Avec lui, `full` laisse l’utilisateur répondre à tout sans taper de commande d’étape ; `light`, seulement aux décisions ; `minimal`, une fois livrée sa délégation propre, le place en product owner (la spec et la revue du chantier). Sans lui, l’utilisateur tape les mêmes commandes et répond aux mêmes questions ; l’autopilot n’en ajoute qu’une, à tous les niveaux : [le choix à faire sur un ADR proposé](../agent/autopilot#la-question-sur-un-adr-propose). La matrice des six cas est dans [L’autopilot](../agent/autopilot#un-axe-independant-de-la-supervision).

## Validation par l’IA en `light`

En `light`, l’IA valide seule une revue de tranche et le commit d’une tranche quand aucun point n’attend l’utilisateur. Ce n’est jamais elle qui en juge à la lecture de `review.md` : pour la revue, c’est la CLI, par `atelier review-ids --json` ([Commandes](../reference/commandes)), qui dit qui valide la revue de la portée en cours (`validation` : `ai`, `user` ou vide) et pourquoi (`validationReason`), et liste ce qui attend l’utilisateur (`waiting`).

Un point de la portée attend l’utilisateur quand :

- c’est un bloquant (`RB`), quel que soit son traitement : sa correction n’a été relue par personne quand elle vient de la dernière revue ;
- sa dernière occurrence n’est ni `corrigé` ni `test ajouté` (`écarté`, `exception acceptée`, `reporté`, `requalifié`, `spec amendée`, `sans objet`), ou n’a pas de traitement ;
- il est `reporté (tranche N)` et aucune revue de la portée ne l’a repris : pour une revue de tranche, vers la tranche en cours ou une tranche passée ; pour toute autre revue, quelle que soit la tranche visée.

Une section de `review.md` qui ne se lit pas comme une revue (titre `## ` non reconnu, portée impossible, tableau mal titré, ligne de point hors tableau) renvoie aussi la validation à l’utilisateur, avec la raison : ses points ne sont jamais ignorés en silence. Sans revue de la portée consignée, personne ne valide : l’IA ne valide jamais une revue absente.

La revue du chantier, la revue unique d’un chantier à tranche unique et la revue d’ensemble d’un EPIC restent à l’utilisateur, à tous les niveaux. Une supervision invalide ne valide rien (validation vide, problème cité), sauf une spec au niveau valide avec une configuration invalide : le niveau de la spec s’applique et le problème de la configuration est cité.

Le premier commit, avant la [passe de refactorisation](../cycle/implementation#la-passe-de-refactorisation), ne pose de question à aucun niveau. La validation de la tranche se fait sans question quand, pendant `/atelier:build`, aucun point de l’overfit-checker n’a été une décision, aucun bloquant n’a été levé, aucune autre décision n’a été soumise à l’utilisateur et `implementer` ne s’est pas arrêté sur un test à revoir. Une tranche reprise (spec amendée, ou tests rouverts par une décision de l’utilisateur, depuis le début de la tranche, selon `atelier status --json`) revient aussi à l’utilisateur. Le détail est dans [Implémentation](../cycle/implementation#valider-puis-commiter).

## Règles communes à tous les niveaux

- **Classement des points.** Le reviewer et l’overfit-checker gardent leurs bloquants (`RB`, `OB`) et classent chaque point à discuter en correction directe, décision ou information, avec les règles du relecteur de tests ci-dessous et celles du [code supprimable](../cycle/revue#code-supprimable). L’agent peut relever une correction directe en décision, jamais l’abaisser. Une information n’a ni identifiant ni traitement : elle s’écrit en texte libre sous la revue, jamais dans ses tableaux. Voir [La revue](../cycle/revue#classement-des-points).
- **Arrêts.** Une correction qui demande d’amender la spec, ou de modifier ou retirer une assertion figée, arrête le travail et sollicite l’utilisateur. Ajouter un test, ou le reformuler sans changer ses assertions, n’est pas demandé à l’utilisateur en `light`. Seule exception à l’arrêt sur une assertion figée : le retrait d’une preuve ponctuelle nommée au plan (ou à la spec, sans plan), dans la tranche qui la retire ou sur un point `RB`.
- **Relances bornées.** Une relance porte sur le diff des corrections et ne remonte que des bloquants et des décisions. Après deux revues d’une même portée, l’agent n’en lance pas une troisième de lui-même : il présente à l’utilisateur ce qui reste, avec l’option de relancer.
- **`plan.md` tenu à jour.** Il décrit ce qui a été fait : un écart au plan le met à jour, avec la raison dans `decisions.md`, commités aussitôt après le commit de code qui s’écarte.
- **Marqueur `(Claude)`.** Une entrée de `decisions.md` écrite par l’IA sans l’accord de l’utilisateur porte `(Claude)` dans son titre : `## AAAA-MM-JJ (Claude) : …`. Une entrée sans ce marqueur porte l’accord de l’utilisateur ; quand celui-ci valide le commit de la tranche, les décisions de cette tranche perdent le marqueur. Le même marqueur signale, dans les amendements de la spec, une réouverture des tests faite par l’IA sans l’utilisateur (`atelier reopen-tests --ai` : test ajouté, ou preuve ponctuelle retirée).
- **Sollicitations.** Toute question de `/atelier:review`, `/atelier:build` et `/atelier:write-tests`, validation comprise, présente les options, une recommandation et la conséquence de chacune.

## Résolution du niveau

Une seule règle, celle de la CLI : le champ `supervision` de la spec, sinon la clé `supervision` de [`.claude/atelier.json`](../reference/configuration#claude-atelier-json), sinon `full`. La valeur par défaut met le plus l’utilisateur dans la boucle : l’allègement se choisit, pour le projet ou pour un chantier.

- Un champ vide vaut « non déclaré ».
- Une valeur hors de `full`, `light`, `minimal` (la casse compte : `Light` est refusé), ou une valeur de configuration qui n’est pas du texte, est une erreur, jamais un repli : `atelier check-spec` la signale, `atelier sign` refuse de signer, et `atelier status` répond quand même, avec « supervision invalide » et le problème.
- Une spec au niveau valide le garde même si la configuration est invalide : le niveau s’affiche, en avertissement, et le problème de la configuration reste signalé.
- Un EPIC n’a pas de niveau : le champ ne s’y applique pas, ses enfants n’en héritent pas, et il se traite comme en `full`.

Le niveau est écrit dans la spec par `/atelier:new` (la valeur par défaut du projet, sans question), annoncé par `/atelier:sign`, puis figé à la signature : il ne change plus que par un [amendement](../cycle/amendement). Seul l’utilisateur écrit `.claude/atelier.json`. Les skills `new`, `sign` et `write-tests` s’arrêtent sur un niveau invalide plutôt que d’en supposer un.

`atelier status` et le [bandeau d’état](../reference/configuration#bandeau-d-etat) affichent le niveau, et `atelier status --json` l’expose (`workItem.supervision`, `workItem.supervisionProblem`), avec `nextCommand`, la commande d’étape à lancer maintenant. Voir [Commandes](../reference/commandes).

## Le relecteur de tests

Le sous-agent `test-reviewer` relit les tests avant leur gel à tous les niveaux. En `light` et `minimal`, il relit à la place de l’utilisateur. En `full`, il ne le remplace pas : il passe d’abord, ses corrections directes sont soumises à l’utilisateur comme des décisions, puis celui-ci relit les tests. Son passage laisse une trace que le gel exige (voir ci-dessous) : en `full`, la relecture de l’utilisateur, elle, ne se prouve pas.

- Il cherche l’assertion qui vérifie chaque critère et ses cas limites, jamais la simple présence d’un test.
- Il est lancé une fois, en lecture seule, avec les listes que calcule `atelier new-tests --json` : les tests nouveaux et les fichiers à relire en entier, où toute correction d’un test est une décision.
- Il classe chaque point : correction directe (ajouter ou renforcer un test, jamais retirer un test redondant), décision, information. Dans le doute, c’est une décision, et une correction qui touche la spec, un test figé ou une interface publique en est toujours une.
- Il n’a ni bloquant ni identifiant de point : un défaut grave qui se corrige en ajoutant un test est une correction directe.

## Des relectures exigées par la CLI

Chaque relecture que prescrit le process est exigée par la commande qui clôt l’étape, à tous les niveaux et même débrayé : sans trace d’au moins un passage du relecteur pour l’étape en cours, la commande refuse et nomme le relecteur à lancer et la commande qui le lance. Aucune option ne permet de passer outre.

| Étape | Relecteur | Trace | Commande qui l’exige |
|---|---|---|---|
| Spec | `spec-critic` | `spec_reviewed_at`, la date du passage sur le brouillon | `atelier sign` |
| Tests | `test-reviewer` | `tests_reviewed_at`, pour la tranche en cours | `atelier freeze-tests` |
| Surapprentissage (tranche en TDD) | `overfit-checker` | `overfit_checked_at`, pour la tranche en cours | `atelier set-reviewed` |
| Code | `reviewer` | la section `## Revue N : <portée> : <date>` de `review.md` | `atelier set-reviewed` |
| ADR | `spec-critic` en mode ADR | le numéro de l’ADR dans `adrs_reviewed` | `atelier adr accept` |

La skill enregistre chaque passage juste après lui (celui d’`overfit-checker`, après le commit de la tranche), par `atelier record-review <spec-critic|test-reviewer|overfit-checker> [--adr NNNN]`, puis commite la spec. La trace ne porte que la date (ou le numéro de l’ADR), jamais le contenu de la relecture ; seules les commandes l’écrivent, la garde d’écriture refuse toute édition de ces champs. Une réouverture des tests efface les traces des tests et du surapprentissage, comme le passage à la tranche suivante. Quand une trace manque, `atelier status` indique la relecture à faire et la skill qui la lance. La preuve vise l’oubli, pas la fraude : une commande d’enregistrement lancée sans que le relecteur soit passé n’est pas détectée.

Les décisions d’architecture sont l’ADR 0036 (qui remplace l’ADR 0019) et l’ADR 0035, dans `docs/adr/` du dépôt d’atelier.
