# La supervision

## Quand intervient l’utilisateur

La **supervision** règle la place de l’utilisateur dans le cycle d’un chantier, en trois niveaux, du plus strict au plus souple : `full` (supervision complète), `light` (supervision légère) et `minimal` (supervision minimale).

| Moment | `full` | `light` | `minimal` |
|---|---|---|---|
| [Spec](../cycle/signature) | signe | signe | signe |
| [Plan](../cycle/conception) | valide | valide | accepte ou refuse un écart de niveau |
| [Tests](../cycle/tests) | relit les tests et tranche les points | tranche les décisions | — |
| [Implémentation](../cycle/implementation) d’une tranche | valide chaque commit | valide si un point l’attend | — |
| [Revue](../cycle/revue) d’une tranche | traite les points et valide | tranche les bloquants et les décisions | — |
| Revue du chantier | valide | valide | valide, sur le [dossier de décisions](#le-dossier-de-decisions) |
| [ADR](../projet/pret-pour-ia#les-adr), [amendement](../cycle/amendement), changement de niveau | décide | décide | décide |
| [Clôture](../cycle/cloture) | décide | décide | décide |

La revue du chantier suit le niveau le plus strict du plan : une seule tranche en `full` la met en `full`. Les revues indépendantes sont les mêmes à tous les niveaux ; ce qui change, c’est qui tranche ce qu’elles remontent. Chaque sollicitation est une décision, avec ses options, une recommandation et la conséquence de chacune.

## Choisir le niveau

| Intention | Niveau |
|---|---|
| Ne revenir que pour la validation finale | `minimal` |
| Être disponible pour les décisions | `light` |
| Garder le contrôle | `full` (valeur par défaut) |

Le niveau se donne à la conception (`/atelier:plan minimal`) ou, pour tout le projet, par la clé `supervision` de [`.claude/atelier.json`](../reference/configuration#claude-atelier-json), que seul l’utilisateur écrit. Il est indépendant de l’[autopilot](../agent/autopilot#un-axe-independant-de-la-supervision), qui lance les commandes d’étape sans jamais répondre à la place de l’utilisateur.

## Où vit le niveau

La spec ne porte aucun niveau. Il prend trois formes :

- le **niveau souhaité** : l’argument de `/atelier:plan`, sinon le défaut du projet, sinon `full`. Il règle la [conception](../cycle/conception#niveau-souhaite) et n’est écrit nulle part ;
- le **niveau déclaré** : chaque tranche du plan porte le sien (`Supervision : light`), avec sa raison entre parenthèses quand il s’écarte du niveau souhaité, ce qui demande l’accord de l’utilisateur ;
- le **niveau en vigueur** : écrit dans la spec (`slice_supervision`) par les commandes seules, à l’acceptation du plan (`atelier check-plan`) puis à la validation de chaque revue de tranche (`atelier set-reviewed`).

Une tranche suit son niveau en vigueur, de l’écriture des tests à la validation de sa revue. La revue du chantier prend le plus strict des niveaux déclarés au plan. Dans un chantier à tranche unique, la revue unique suit le niveau de sa tranche, et l’utilisateur la valide. En cours de route, [`atelier set-supervision`](../cycle/debrayage#supervision-en-vigueur) change le niveau de la tranche en cours ou de la revue du chantier ; seul l’utilisateur en décide, l’IA peut le proposer.

- Au plan, dans la configuration, dans l’en-tête de la spec et pour `atelier set-supervision`, une valeur hors de `full`, `light`, `minimal` (la casse compte) est une erreur, jamais un repli. En vigueur, elle arrête les commandes d’étape jusqu’à son remplacement par `atelier set-supervision`. Dans l’argument de `/atelier:plan`, un mot inconnu est ignoré avec un avertissement.
- Un défaut du projet invalide ne change rien à un niveau en vigueur valide. Il reste signalé par `atelier status`, empêche de résoudre un niveau souhaité sans argument, et n’arrête l’[autopilot](../agent/autopilot) que si le plan reste à faire.
- Un `EPIC` n’a pas de niveau : ses enfants n’en héritent pas, et il se conduit comme en `full`.

`atelier status`, le démarrage de session et le [bandeau d’état](../reference/configuration#bandeau-d-etat) affichent le niveau en vigueur, ou « supervision invalide » ; aucun niveau avant l’acceptation du plan.

## Qui décide quoi

Ce qui affaiblit une garantie ou change le contrat revient à l’utilisateur ; ce qui la renforce ou la reformule, à l’agent. En `minimal`, l’IA décide aussi du reste, sauf là où la table garde l’utilisateur.

| Sujet | `full` | `light` | `minimal` |
|---|---|---|---|
| Signature de la spec, acceptation d’un ADR, clôture | l’utilisateur | l’utilisateur | l’utilisateur |
| Amender la spec | l’utilisateur | l’utilisateur | l’utilisateur |
| Niveau d’une tranche qui s’écarte du niveau souhaité, ou changement de niveau en cours de route | l’utilisateur | l’utilisateur | l’utilisateur ; l’IA peut le proposer |
| Validation du plan, dont le TDD de chaque tranche et les preuves ponctuelles | l’utilisateur | l’utilisateur | l’IA ; une tranche sans TDD qui modifie du code et chaque preuve nommée sont inscrites au dossier |
| Modifier ou retirer une assertion figée, hors retrait d’une preuve ponctuelle nommée | l’utilisateur | l’utilisateur | l’IA, inscrite au dossier |
| Ajouter un test, reformuler un test sans changer ses assertions | l’utilisateur | l’IA | l’IA |
| Relecture des tests avant leur gel | relecteur de tests, puis l’utilisateur, corrections directes comprises | relecteur de tests ; ses points comme ceux d’une revue | comme en `light` |
| Point de l’overfit-checker | l’utilisateur | comme un point de revue | comme un point de revue |
| Validation du commit d’une tranche | l’utilisateur | l’IA si aucun point n’attend l’utilisateur | l’IA |
| Écart au plan en cours de tranche | l’utilisateur | l’IA, consigné ; l’utilisateur s’il touche le périmètre, le TDD ou une preuve ponctuelle | l’IA, inscrit au dossier |
| Point de revue « à discuter » : correction directe | l’utilisateur | l’IA | l’IA |
| Point de revue « à discuter » : décision (compromis, périmètre, report, exception, écarté) | l’utilisateur | l’utilisateur | l’IA, inscrite au dossier |
| Point bloquant | l’utilisateur | l’utilisateur | l’IA décide comment le corriger ; tout autre traitement est inscrit au dossier |
| Validation d’une revue de tranche | l’utilisateur | l’IA si aucun point n’attend l’utilisateur | l’IA |
| Validation de la revue du chantier, ou de la revue unique | l’utilisateur | l’utilisateur | l’utilisateur, sur le dossier de décisions présenté avant la validation |

Le retrait d’une [preuve ponctuelle](../cycle/tests#preuve-ponctuelle) nommée au plan, dans la tranche qui la retire ou sur un point `RB`, échappe aux lignes sur l’assertion figée et sur le point bloquant : valider le plan qui la nomme vaut décision de la retirer. En `full`, l’utilisateur donne en plus son accord à la réouverture des tests (sans TDD, à la validation du commit) ; en `light` et `minimal`, l’agent l’annonce seulement.

## Ce qui arrête encore en `minimal`

Avant la revue du chantier, seuls ces cas sollicitent l’utilisateur :

- amender la spec ;
- accepter ou rejeter un ADR proposé, que l’IA rédige sans s’arrêter ;
- un écart au niveau souhaité, ou un changement de niveau ;
- un [écart au plan](#l-ecart-au-plan) qui touche une tranche plus stricte.

Un blocage qui n’est pas une décision (supervision invalide, base introuvable, contrôle impossible à lancer) arrête aussi, comme à tous les niveaux. Viennent ensuite la validation de la revue du chantier, puis la clôture.

L’IA tranche tout le reste, parmi les mêmes options que celles proposées à l’utilisateur aux autres niveaux, et l’annonce. Elle le transmet à ses sous-agents comme « décision de Claude (supervision minimale) », jamais comme une décision de l’utilisateur. La délégation repose sur des consignes aux commandes, pas sur une barrière ([Garanties et limites](../reference/limites#la-supervision-minimal-et-le-dossier-de-decisions)).

## L’écart au plan

Modifier ou retirer l’entrée d’une autre tranche (découpage, périmètre, critères, TDD) suit le plus strict du niveau de la tranche en cours et de celui de la tranche touchée : une tranche `minimal` ne permet pas à l’IA de réécrire seule une tranche `full`. À une [reconception](../cycle/conception#reconception), le niveau souhaité tient lieu de niveau en cours. Les règles de l’écart en cours de tranche sont dans [Implémentation](../cycle/implementation#l-ecart-au-plan).

## Le dossier de décisions

Le **dossier de décisions** réunit ce que l’IA a tranché à la place de l’utilisateur. `atelier decisions` ([Commandes](../reference/commandes#ligne-de-commande-atelier)) le calcule à la demande à partir de `review.md`, de `decisions.md`, de la spec, du plan et de git, sans écrire aucun fichier, dans la [langue du chantier](../reference/configuration#langue-des-documents).

La [revue du chantier](../cycle/revue#dossier-de-decisions-en-minimal) le présente avant sa validation quand elle est en `minimal` et, à tout niveau, dès qu’il contient une décision attribuée à Claude ou une entrée illisible (`toPresent` d’`atelier decisions --json`). L’utilisateur valide, ou **conteste** une entrée, qui devient un nouveau point de revue.

Les entrées sortent dans cet ordre :

1. les **bloquants** (`RB` de la revue, `OB` de l’overfit-checker) réglés autrement que par une correction, avec ce qui peut cacher des points (tableau au titre illisible, commentaire ou bloc de code non refermé) ;
2. les **assertions figées modifiées ou retirées**, hors tests seulement ajoutés ou déplacés à l’identique et preuves ponctuelles nommées ;
3. les **tranches sans TDD qui modifient du code**, avec la raison du plan ;
4. les **autres décisions** : points de revue traités autrement que par `corrigé` ou `test ajouté`, entrées `(Claude)` de `decisions.md`.

Chaque entrée porte sa référence, sa raison et le commit qui l’a consignée. Une entrée que la commande ne sait pas lire ou attribuer figure avec son **défaut signalé**, jamais omise (traitement ou réouverture sans marqueur, décision non commitée, raison absente…). Une entrée dépourvue du seul marqueur `(Claude)` est tenue pour une décision de l’utilisateur. La dernière ligne compte les entrées de `decisions.md` sans marqueur écrites depuis la signature ; dans un clone superficiel, un avertissement en tête demande `git fetch --unshallow`.

### Le marqueur `(Claude)`

Une entrée de `decisions.md` écrite par l’IA sans l’accord de l’utilisateur le porte dans son titre : `## AAAA-MM-JJ (Claude) : …`. En `full` et `light`, la validation du commit d’une tranche par l’utilisateur le retire des décisions de cette tranche. Il signale aussi une réouverture des tests faite par l’IA seule (`atelier reopen-tests --ai`), un changement de TDD (`atelier set-tdd --ai`) et, dans `review.md`, un traitement décidé en `minimal` ([Revue](../cycle/revue#_3-traiter-chaque-point)). Il reste après la validation : il dit qui a décidé.

## Validation par l’IA

`atelier review-ids --json` ([Commandes](../reference/commandes)) dit qui valide la revue de la portée en cours (`validation` : `ai`, `user` ou vide), pourquoi (`validationReason`) et ce qui attend l’utilisateur (`waiting`). L’IA ne le juge jamais à la lecture de `review.md`.

En `light`, un point de la portée attend l’utilisateur quand :

- c’est un bloquant (`RB`), quel que soit son traitement : sa correction n’a été relue par personne quand elle vient de la dernière revue ;
- sa dernière occurrence n’est ni `corrigé` ni `test ajouté`, ou n’a pas de traitement ;
- il est `reporté (tranche N)` et aucune revue de la portée ne l’a repris.

En `minimal`, seuls font attendre un point sans traitement reconnu et un report non repris. L’IA règle sans question ce que liste `waiting`, puis relance la commande. Un report non repris vise, pour une revue de tranche, la tranche en cours ou une tranche passée ; pour toute autre revue, n’importe quelle tranche.

Une section de `review.md` illisible comme revue donne `user`, avec la raison : ses points ne sont jamais ignorés. Sans revue de la portée consignée, personne ne valide. La revue du chantier, la revue unique et la revue d’ensemble d’un `EPIC` restent à l’utilisateur à tous les niveaux.

Le commit d’une tranche suit ses propres règles : voir [Valider, puis commiter](../cycle/implementation#valider-puis-commiter).

## Le relecteur de tests

Le sous-agent `test-reviewer` relit les tests avant leur gel à tous les niveaux. En `light` et `minimal`, il relit à la place de l’utilisateur ; en `full`, avant lui. Sa conduite est décrite dans [Relecture des tests](../cycle/tests#relecture-des-tests).

## Des relectures exigées par la CLI

Chaque relecture que prescrit le process est exigée par la commande qui clôt l’étape, à tous les niveaux et même débrayé : sans trace d’au moins un passage du relecteur pour l’étape en cours, la commande refuse et nomme le relecteur à lancer. Aucune option ne permet de passer outre.

| Étape | Relecteur | Trace | Commande qui l’exige |
|---|---|---|---|
| Spec | `spec-critic` | `spec_reviewed_at`, la date du passage sur le brouillon | `atelier sign` |
| Tests | `test-reviewer` | `tests_reviewed_at`, pour la tranche en cours | `atelier freeze-tests` |
| Surapprentissage (tranche en TDD) | `overfit-checker` | `overfit_checked_at`, pour la tranche en cours | `atelier set-reviewed` |
| Code | `reviewer` | la section `## Revue N : <portée> : <date>` de `review.md` | `atelier set-reviewed` |
| ADR | `spec-critic` en mode ADR | le numéro de l’ADR dans `adrs_reviewed` | `atelier adr accept` |

La skill enregistre chaque passage juste après lui (celui d’`overfit-checker`, après le commit de la tranche), par `atelier record-review <spec-critic|test-reviewer|overfit-checker> [--adr NNNN]`, puis commite la spec. La trace ne porte jamais le contenu de la relecture ; seules les commandes l’écrivent. Une réouverture des tests efface les traces des tests et du surapprentissage, comme le passage à la tranche suivante. Quand une trace manque, `atelier status` indique la relecture à faire. La preuve vise l’oubli, pas la fraude ([Les traces de relecture](../reference/limites#les-traces-de-relecture)).

Les décisions d’architecture sont, dans `docs/adr/` du dépôt d’atelier, l’ADR 0071 (conduite décidée au plan), l’ADR 0073 (niveaux et table de décision), l’ADR 0074 (relecteur de tests) et l’ADR 0035 (relectures exigées).
