# Revue : TEC-78 Retirer l'ancien modèle d'avant les tranches

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors. -->

## Revue 1 : 2026-12-08
- Commit revu : 02fd215
- Base : a0080ad

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Le commentaire d'`isRefreeze` annonce encore le format pré-0.2.0 | `plugins/atelier/lib/tdd.mjs:91` | corrigé (b763a1a) |
| RD2. Décisions de l'implémentation non consignées (clés `amendmentEntries`, cas FEAT-25 gardé) | `docs/work-items/TEC-78-retirer-ancien-modele/decisions.md` | corrigé (dbb2014) |
| RD3. `['single', 'sliced'].includes(model)` ne filtre plus que `none` | `plugins/atelier/lib/tdd.mjs:249` | corrigé (b763a1a) |
| RD4. Trois des quatre formes des entrées de `set-tdd` sans test | `plugins/atelier/test/tdd-slice.test.mjs:124` | reporté (suite F1 du bilan) : vérifiées à la main en revue 1, identiques avant et après ; la spec interdit de toucher ces tests ici |

- Bilan de la revue : aucun bloquant ; AC-1 à AC-6 tenus ; liste des tests retirés et renommés validée pour le bilan. Didier retient RD1 à RD3 corrigés, RD4 en suite (2026-12-08).

## Revue 2 : 2026-12-08
- Commit revu : dbb2014
- Base : a0080ad
- Corrections depuis la revue 1 : b763a1a, dbb2014

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD1 à RD3 réglés sans rien casser ; aucun nouveau point.
