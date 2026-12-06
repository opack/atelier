# Revue : FEAT-74 Niveau de supervision

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors. -->

## Revue 1 : tranche 1 : 2026-12-06
- Commit revu : d33623e
- Base : 301acef

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Le test « enfant d'EPIC » ne distingue pas l'héritage de son absence (l'EPIC parent ne déclare pas de niveau) | plugins/atelier/test/spec-supervision.test.mjs:145 | reporté (tranche 2) : test où l'EPIC déclare `full` et l'enfant prend le niveau du projet, avec OD2 |
| RD2. Le message de configuration nomme un chemin absolu, hors de la convention `shownSpecPath` ; `lib/spec.mjs` importe `companion.mjs` pour une jointure | plugins/atelier/lib/spec.mjs:152 | reporté (tranche 2) : libellé fourni par la CLI, là où le texte s'affiche |
| RD3. Problèmes de spec et de configuration réunis en une seule puce de `check-spec` / `sign`, avec un conseil trompeur | plugins/atelier/lib/spec.mjs:152 | reporté (tranche 2) : deux puces séparées, avec OD1 |
| RD4. `sign` calcule un libellé de configuration inutilisé | plugins/atelier/lib/cli/spec.mjs:74 | reporté (tranche 2) : avec RD2, même ligne |

- Bilan de la revue : aucun bloquant ; les quatre points touchent les messages et les tests que la tranche 2 reprend, reportés avec OD1 et OD2 (decisions.md).
