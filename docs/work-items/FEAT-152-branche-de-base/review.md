# Revue : FEAT-152 Choisir la branche de base d'un projet, d'un EPIC et d'un chantier

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche, et revue d'un chantier à tranche unique : `## Revue 1 : chantier : …`) ou « ensemble » (revue d'ensemble d'un EPIC à branche d'intégration) ; `atelier set-reviewed` exige une section de la portée en cours et refuse un titre `## Revue …` sans portée lisible. Commit revu : le `head` d'`atelier status --json`. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Un traitement que l'IA décide en supervision minimal porte `Claude` en tête de parenthèse : `écarté (Claude, pourquoi)`, `exception acceptée (Claude, pourquoi)`, `reporté (Claude, tranche N, pourquoi)` (la tranche juste après `Claude` ; hors report à une tranche, aucune « tranche N » dans le motif). Le motif est court : quand le choix a son entrée dans `decisions.md`, le raisonnement y reste et la cellule y renvoie en une ligne. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors.
Informations : remarques du relecteur sans rien à trancher, sans identifiant ; elles s'écrivent en texte libre sous les tableaux, jamais dans un tableau.
Validation : à la validation d'une portée, sa dernière revue reçoit `- Validée par : IA (<raison>)` ou `- Validée par : utilisateur (<raison>)`, la raison étant le `validationReason` d'`atelier review-ids --json`. -->

## Revue 1 : tranche 1 : 2026-12-30
- Commit revu : 202ce4f78173c77b188256869181df5b756a01d8
- Base : origin/main (base de fusion 43cfdd2)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB1. Une valeur inconnue d'`epic_delivery` est lue en silence comme `by_lot` | `plugins/atelier/lib/header.mjs`, `lib/integration.mjs`, `lib/check-merge.mjs` | corrigé (176394c), tests e175ef2 ; choix dans `decisions.md` |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. `INTEGRATION_FIELD` ne dit plus ce qu'il désigne | `plugins/atelier/lib/integration.mjs` | corrigé (176394c) |
| RD2. Dans `checkMergeRefusal`, `unreadable` contient un message de refus | `plugins/atelier/lib/check-merge.mjs` | corrigé (176394c) |
| RD3. Une ligne d'en-tête mal formée (`clé : valeur`, ligne indentée) échappe au contrôle des clés | `plugins/atelier/lib/common.mjs`, `parseFrontMatter` | reporté (suite au bilan, `FIX` à ouvrir, décidé par l'utilisateur : défaut antérieur au chantier, dans un lecteur que toute la CLI utilise) |

- Informations :
  - Le site garde l'ancien format, comme prévu, jusqu'à la tranche 8 : `site/fondations/types.md`, `site/fondations/chantier.md`, `site/agent/autopilot.md`, `site/reference/configuration.md` (règles 5 et 9 de la garde, causes d'un chantier illisible).
  - Des commentaires de `lib/`, `types/` et `test/` citent encore les ADR 0028, 0029, 0041, 0045 et 0050, remplacés sur cette branche ; le plan ne prévoit pas leur mise à jour.
  - `KNOWN_KEYS` recopie les champs de `COMMAND_SPEC_FIELDS` ; un test signale un oubli.
  - `lotWarningFor` et `citedFollowUps` lisent encore le plan ou le bilan d'un chantier à clé inconnue ; au pire, un avertissement superflu ou une suite citée à tort.
  - Quand plusieurs specs sont fautives, le message de `check-merge` reste au singulier.
  - `integration.test.mjs` et `integration-close.test.mjs` importent `./helpers.mjs` sur plusieurs lignes ; tests figés.
- Bilan de la revue : AC-10 (`epic_delivery`), AC-15, AC-16, AC-23 (lecture) et AC-24 couverts ; un bloquant corrigé, un point reporté.

## Revue 2 : tranche 1 : 2026-12-30
- Commit revu : 6222e1c828c53c57dc3eb99595ffab036e28bfbe
- Base : origin/main (base de fusion 43cfdd2)
- Corrections depuis la revue 1 : e175ef2, 176394c

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - La base des enfants d'un EPIC illisible reste `main` sans avertissement, pour une valeur comme pour une clé inconnue : tranche 2.
  - Un EPIC illisible jamais rattaché par `atelier use` n'est pas retrouvé par son `branch:` : sur sa branche, `status` et `close-check` disent « Aucun chantier actif » sans citer la spec ; `list` la signale. Code inchangé.
  - Une valeur non admise a deux formulations : `headerProblemMessage` et `integrationOptionProblems`, que `status --json` rend dans `specProblems`.
  - `headerProblemMessage` traite toute clé connue autre que `language` et `epic_delivery` comme `slice` : à revoir si `branch_base` reçoit un contrôle de valeur (tranche 2 ou 4).
- Bilan de la revue : RB1, RD1 et RD2 réglés, aucun point nouveau.
- Validée par : utilisateur (supervision light, mais 2 point(s) attendent l’utilisateur)
