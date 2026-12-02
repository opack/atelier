# Revue : FIX-48 Tranche sans code jugée vide

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors. -->

## Revue 1 : 2026-12-01
- Commit revu : 055c19c
- Base : d1a9a55 (merge-base avec origin/main)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Import de `helpers.mjs` au milieu du fichier de tests | `plugins/atelier/test/slices.test.mjs:62` | corrigé (c9dc7f9, tests rouverts et regelés) |
| RD2. Motif `.atelier/**` écrit en dur à un deuxième endroit | `plugins/atelier/lib/slices.mjs:180` | exception acceptée (Didier, 2026-12-02) : risque quasi nul (`.atelier/` ignoré par git), déjà en dur dans la garde avant ce chantier ; une constante toucherait trois modules sans gain |
| RD3. Version du plugin non montée | `plugins/atelier/.claude-plugin/plugin.json` | corrigé (5aabe30, 0.16.1 après intégration de main en 0.16.0) |

- Bilan de la revue : aucun bloquant ; main intégrée (842abcc) après cette revue.

## Revue 2 : 2026-12-02
- Commit revu : 890abc0
- Base : d32abe0 (merge-base avec origin/main)
- Corrections depuis la revue 1 : 842abcc (fusion de origin/main), c9dc7f9 (RD1), 5aabe30 (RD3), amendement de rel_origin, 890abc0 (review.md)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD4. Deux `import` de `./helpers.mjs` en tête du fichier de tests | `plugins/atelier/test/slices.test.mjs:4-5` | exception acceptée (Didier, 2026-12-02) : fusionner modifierait la ligne figée de FEAT-7, refusée par le gel ; la cause (le gel refuse une ligne d'import qui ne fait que gagner des noms) va en suite du bilan |

- Bilan de la revue : aucun bloquant ; corrections de la revue 1 et résolution de la fusion vérifiées.
