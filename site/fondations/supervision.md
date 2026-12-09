# La supervision

La **supervision** règle la place que vous prenez dans le cycle d’un chantier. Les revues indépendantes restent les mêmes ; ce qui change, c’est qui tranche ce qu’elles remontent. Dans tous les niveaux, chaque sollicitation est une **décision** : options, recommandation, conséquence, jamais un « tu valides ? » qui n’attend qu’un « ok ».

## Les trois niveaux

| Valeur | Affiché | Vous intervenez sur |
|---|---|---|
| `full` (défaut) | supervision complète | tout, comme avant la supervision réglable |
| `light` | supervision légère | la spec, le plan, les décisions, la revue du chantier |
| `minimal` | supervision minimale | la spec et la revue du chantier |

Pour l’instant, `light` et `minimal` ne diffèrent de `full` que par la **relecture des tests** avant leur gel (voir [Tests d’abord](../cycle/tests#qui-relit-les-tests)). Le reste de la table ci-dessous se met en place dans les lots suivants de l’EPIC « Supervision ajustable et autopilot ».

## Qui décide quoi

Ce qui affaiblit une garantie ou change le contrat revient à vous ; ce qui la renforce ou la reformule revient à l’agent.

| Sujet | `full` | `light` | `minimal` |
|---|---|---|---|
| Signature de la spec, acceptation d’un ADR, clôture | vous | vous | vous |
| Amender la spec | vous | vous | vous |
| Validation du plan, dont le TDD de chaque tranche | vous | vous | l’IA ; une tranche sans TDD qui modifie du code est inscrite au dossier de décisions |
| Modifier ou retirer une assertion figée | vous | vous | l’IA, inscrite au dossier de décisions |
| Ajouter un test, reformuler un test sans changer ses assertions | vous | l’IA | l’IA |
| Relecture des tests avant leur gel | vous, seul | relecteur de tests | relecteur de tests |
| Point de l’overfit-checker | vous | comme un point de revue | comme un point de revue |
| Validation du commit d’une tranche | vous | l’IA si aucun point ne vous attend | l’IA |
| Écart au plan en cours de tranche | vous | l’IA, consigné ; vous s’il touche le périmètre ou le TDD d’une tranche | l’IA, inscrit au dossier de décisions |
| Point de revue « à discuter » : correction directe | vous | l’IA | l’IA |
| Point de revue « à discuter » : décision (compromis, périmètre, report, exception, écarté) | vous | vous | l’IA, inscrite au dossier de décisions |
| Point bloquant | vous | vous | l’IA décide comment le corriger ; tout autre traitement est inscrit au dossier de décisions |
| Validation d’une revue de tranche | vous | l’IA si aucun point ne vous attend | l’IA |
| Validation de la revue du chantier | vous | vous | vous, sur le dossier de décisions présenté avant la validation |

::: warning Ce qui est déjà livré
Seule la ligne « Relecture des tests avant leur gel » s’applique aujourd’hui. Les autres lignes décrivent le cadre que les lots suivants mettent en œuvre. La signature, l’amendement, l’acceptation d’un ADR et la clôture restent votre « oui » explicite à tous les niveaux.
:::

## Comment le niveau se résout

Une seule règle, celle de la CLI : le champ `supervision` de la spec, sinon la clé `supervision` de [`.claude/atelier.json`](../reference/configuration#claude-atelier-json), sinon `full`. Le défaut met le plus l’humain dans la boucle : l’allègement se choisit, pour le projet ou pour un chantier.

- Un champ vide vaut « non déclaré ».
- Une valeur hors de `full`, `light`, `minimal` (la casse compte : `Light` est refusé), ou une valeur de configuration qui n’est pas du texte, est une **erreur**, jamais un repli : `atelier check-spec` la signale, `atelier sign` refuse de signer, et `atelier status` répond quand même, avec « supervision invalide » et le problème.
- Une spec au niveau valide le garde même si la configuration est invalide : le niveau s’affiche, en avertissement, et le problème de la configuration reste signalé.
- Un **EPIC** n’a pas de niveau : le champ ne s’y applique pas, ses enfants n’en héritent pas, et il se traite comme en `full`.

Le niveau est écrit dans la spec par `/atelier:new` (le défaut du projet, sans question), annoncé par `/atelier:sign`, puis **figé à la signature** : il ne change plus que par un [amendement](../cycle/amendement). Vous seul écrivez `.claude/atelier.json`. Les skills `new`, `sign` et `write-tests` s’arrêtent sur un niveau invalide plutôt que d’en supposer un.

`atelier status` et le [bandeau d’état](../reference/configuration#bandeau-d-etat) affichent le niveau, et `atelier status --json` l’expose (`workItem.supervision`, `workItem.supervisionProblem`), avec `nextCommand`, la commande d’étape à lancer maintenant. Voir [Commandes](../reference/commandes).

## Le relecteur de tests

En `light` et `minimal`, le sous-agent `test-reviewer` relit les tests avant leur gel **à votre place**. Il ne s’ajoute pas à votre relecture : les tests n’ont jamais qu’une relecture. En `full`, il n’est pas lancé.

- Il cherche l’assertion qui vérifie chaque critère et ses cas limites, jamais la simple présence d’un test.
- Il est lancé **une fois**, en lecture seule, avec les listes que calcule `atelier new-tests --json` : les tests nouveaux et les fichiers à relire en entier, où toute correction d’un test est une décision.
- Il classe chaque point : **correction directe** (ajouter ou renforcer un test), **décision**, **information**. Dans le doute, c’est une décision, et une correction qui touche la spec, un test figé ou une interface publique en est toujours une.
- Il n’a **ni bloquant ni identifiant de point** : un défaut grave qui se corrige en ajoutant un test est une correction directe.

La décision d’architecture est l’ADR 0019, dans `docs/adr/` du dépôt d’atelier.
