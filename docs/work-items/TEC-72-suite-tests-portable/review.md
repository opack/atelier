# Revue : TEC-72 Suite de tests portable

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors. -->

## Revue 1 : tranche 1 : 2026-12-06
- Commit revu : 579a2a2
- Base : 301acef (merge-base avec main)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : aucun point ; AC-3 couvert par `helpers.test.mjs` ; la preuve du TEMP en nom court reste à constater par la CI `windows-latest` (tranche 3).

## Revue 1 : tranche 2 : 2026-12-06
- Commit revu : f52fc54
- Base : 579a2a2 (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Des variables `GIT_*` gardées (`GIT_DEFAULT_HASH`, `GIT_DEFAULT_REF_FORMAT`, `GIT_CEILING_DIRECTORIES`, `GIT_AUTHOR_*`, `GIT_COMMITTER_*`) peuvent encore changer le résultat des tests | `scripts/git-test-env.mjs:6-11` | corrigé (66d2d9a) : limite documentée dans `decisions.md`, aucun cas réel, échec bruyant ; décidé par Opack |
| RD2. L'identifiant du chantier dans les préfixes des dossiers temporaires (`atelier-tec72-…`) d'un fichier de tests de domaine | `plugins/atelier/test/git-test-env.test.mjs:74` | exception acceptée (Opack) : cosmétique, ne justifie pas de rouvrir des tests figés ; à reprendre si le fichier est rouvert pour une autre raison |

- Bilan de la revue : AC-1 et AC-2 couverts ; `npm test` vert (1076 tests) avec le préchargement ; tests inchangés depuis `fc2de5d`.
