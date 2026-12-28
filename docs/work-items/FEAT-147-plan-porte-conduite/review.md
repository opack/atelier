# Revue : FEAT-147 Le plan porte la conduite du chantier : plan obligatoire, TDD et supervision par tranche

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche, et revue d'un chantier à tranche unique : `## Revue 1 : chantier : …`) ou « ensemble » (revue d'ensemble d'un EPIC à branche d'intégration) ; `atelier set-reviewed` exige une section de la portée en cours et refuse un titre `## Revue …` sans portée lisible. Commit revu : le `head` d'`atelier status --json`. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Un traitement que l'IA décide en supervision minimal porte `Claude` en tête de parenthèse : `écarté (Claude, pourquoi)`, `exception acceptée (Claude, pourquoi)`, `reporté (Claude, tranche N, pourquoi)` (la tranche juste après `Claude` ; hors report à une tranche, aucune « tranche N » dans le motif). Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors.
Informations : remarques du relecteur sans rien à trancher, sans identifiant ; elles s'écrivent en texte libre sous les tableaux, jamais dans un tableau.
Validation : à la validation d'une portée, sa dernière revue reçoit `- Validée par : IA (<raison>)` ou `- Validée par : utilisateur (<raison>)`, la raison étant le `validationReason` d'`atelier review-ids --json`. -->

## Revue 1 : tranche 1 : 2026-12-28
- Commit revu : 6292c9761f7cc492ecac1c153ff9d65b91cbd3b4
- Base : 40d6529323686db6e39d248957c7e1b94d579f13 (origin/main)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Le template de plan limite la raison d'une tranche sans TDD au niveau `minimal`, contre l'ADR 0071 | `plugins/atelier/templates/plan.md:16`, `plugins/atelier/templates/en/plan.md:16` | corrigé (b4d8c7f) |

- Informations :
  - `atelier status` ne donne le niveau de la tranche qu'à partir de la tranche 3, qui couvre aussi AC-5 et AC-6.
  - L'écart affiché par `check-plan` cite `atelier set-supervision`, livrée en tranche 4, et peut proposer `atelier set-tdd no`, refusée quand les tests sont figés (ADR 0072).
  - `check-plan` ne lit pas le statut de la spec : il écrirait `slice_supervision` dans une spec non signée. À surveiller en tranche 2, où ce champ vaudra « plan accepté ».
  - Depuis OD2, le texte qui suit la parenthèse d'un niveau n'est pas contrôlé : « full (raison) ou light » est lu `full`.
- Bilan de la revue : aucun bloquant ; RD1 corrigé, sans seconde revue (choix de l'utilisateur, deux lignes de texte).
- Validée par : utilisateur (supervision full : validée par l’utilisateur)

## Revue 1 : tranche 2 : 2026-12-28
- Commit revu : 78c8b4806c90d82f9fb3c1e213e087d8d06a462a
- Base : b4d8c7f7e8c37eee601970c640b2611c861012a2

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD2. `readStatus` rend un objet à une seule clé depuis OD4 | `plugins/atelier/lib/cli/next-step.mjs:140`, `plugins/atelier/lib/cli/autopilot.mjs:43` | corrigé (51dfb68) |

- Informations :
  - `workItem.needsPlan` vaut aussi `true` pour un brouillon et pour un chantier clos sans niveau écrit ; un futur lecteur devra regarder le statut d'abord, comme le bandeau.
  - Un `slice_tdd` illisible est lu comme absent (phase `none`) ; seule la CLI écrit ce champ, et `check-plan` affiche l'écart.
  - Le type `BandWorkItem` ne sert que de documentation.
  - `lib/tdd.mjs` cite encore l'ADR 0063 et des skills décrivent un `SPIKE` hors du cycle : tranches 7 et 8.
- Bilan de la revue : aucun bloquant ; RD2 corrigé, sans seconde revue (choix de l'utilisateur, 7 lignes couvertes par des tests).
- Validée par : utilisateur (supervision full : validée par l’utilisateur)
