# Revue : TEC-75 Mesurer et accélérer la suite de tests

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors. -->

## Revue 1 : tranche 1 : 2026-12-07
- Commit revu : 5a432f3
- Base : 0b9dadc (merge-base avec `origin/main`)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Commit d'une décision d'EPIC-55 sous l'identifiant du parent (6f186a5) | `docs/work-items/EPIC-55-garder-tests-du-plugin/decisions.md` | exception acceptée (Opack) : décision du parent exigée par SD7, l'identifiant `EPIC-55` dit vrai sur son objet ; réécrire 5 commits poussés coûterait plus |
| RD2. Sortie par fichier de la mesure de départ non consignée | `docs/work-items/TEC-75-mesurer-accelerer-suite/decisions.md` | corrigé (ce26587) : `measure-baseline.json` |
| RD3. Constats chiffrés non tirés des données, un pourcentage faux | `docs/work-items/TEC-75-mesurer-accelerer-suite/decisions.md` | corrigé (ce26587) : 63 %, calculs des estimations écrits (borne haute), écart à 269 s présenté comme hypothèse |
| RD4. La mesure retire au chantier sa justification : seuil de l'AC-5, `maintenance.auto`, sort de la tranche 2 | `docs/work-items/TEC-75-mesurer-accelerer-suite/spec.md` | |
| RD5. Le mode par fichier ne donne pas les conditions de mesure | `scripts/measure-tests.mjs` | corrigé (c375cd4) |
| RD6. Petites fragilités du script (`--suite` non numérique, nettoyage, guillemets) | `scripts/measure-tests.mjs` | corrigé (c375cd4) |

- Bilan de la revue : aucun bloquant ; comptes, médiane et lecture de la sortie vérifiés par le relecteur ; RD4 à trancher par `/atelier:amend` avant la tranche 2.

## Revue 2 : tranche 1 : 2026-12-07
- Commit revu : 818727a
- Base : 0b9dadc (merge-base avec `origin/main`)
- Corrections depuis la revue 1 : ce26587, c375cd4, 818727a

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD4 (repris). La mesure retire au chantier sa justification : seuil de l'AC-5, `maintenance.auto`, sort de la tranche 2 | `docs/work-items/TEC-75-mesurer-accelerer-suite/spec.md` | |
| RD7. L'estimation « borne haute » n'en est pas une, un chiffre de l'exemple est faux | `docs/work-items/TEC-75-mesurer-accelerer-suite/decisions.md` | corrigé (1c43cc0) : 18 `init`, 633 copies au plus, ordre de grandeur non mesuré |
| RD8. Mesure non refaite après la correction du script, sans justification écrite | `docs/work-items/TEC-75-mesurer-accelerer-suite/decisions.md` | corrigé (1c43cc0) : entrée de `decisions.md`, comptage et chronométrage inchangés par c375cd4 |

- Bilan de la revue : RD2, RD3, RD5, RD6 vérifiés réglés ; mesure de départ valable. Idée retenue au passage (1c43cc0) : la maintenance suit chaque commit ou fusion.

## Revue 3 : tranche 1 : 2026-12-07
- Commit revu : 80a4809
- Base : 0b9dadc (merge-base avec `origin/main`)
- Corrections depuis la revue 2 : 1c43cc0, 80a4809

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD4 (repris). La mesure retire au chantier sa justification : seuil de l'AC-5, `maintenance.auto`, sort de la tranche 2 | `docs/work-items/TEC-75-mesurer-accelerer-suite/spec.md` | spec amendée (4fdd71d) : référence 123 s, `maintenance.auto false` en premier levier, modèles sous condition, AC-3 par fichier, seuils de l'AC-5 |

- Bilan de la revue : RD7 et RD8 vérifiés réglés ; reste RD4, à trancher par `/atelier:amend`.
