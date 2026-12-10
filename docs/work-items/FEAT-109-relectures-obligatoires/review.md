# Revue : FEAT-109 Rendre les relectures obligatoires

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors. -->

## Revue 1 : tranche 1 : 2026-12-10
- Commit revu : b95f1bf
- Base : 802bfb0 (merge-base avec main)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Message « aucun chantier actif » maison dans record-review, sans indication (/atelier:use, /atelier:new) | plugins/atelier/lib/cli/review-traces.mjs:30 | corrigé (c9cdbe2) : noActiveWorkItemMessage(candidates, branch) |
| RD2. Description du commit suggéré en français (« relecture … ») | plugins/atelier/lib/cli/review-traces.mjs:48 | corrigé (c9cdbe2) : « review … » |
| RD3. Recherche d'un ADR proposé recopiée de adr accept, règles divergentes (doublon de numéro accepté), « ADR » en dur | plugins/atelier/lib/cli/review-traces.mjs:21, plugins/atelier/lib/review-traces.mjs:43 | corrigé (c9cdbe2) : proposedAdrNames partagée avec adr accept, un seul fichier exigé, VOCABULARY.adr.term |

- Bilan de la revue : aucun bloquant ; trois points à discuter corrigés avec l'accord de Didier.

Idées du relecteur (sans traitement) : updateSpec relance un git ; message « déjà signée » pour une spec close ou abandonnée ; spec-critic --adr accepté sur un chantier clos ; reviewTraces à décrire sur le site (tranche 10).

## Revue 2 : tranche 1 : 2026-12-10
- Commit revu : 19a2ad6
- Base : 802bfb0 (merge-base avec main)
- Corrections depuis la revue 1 : c9cdbe2

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD4. Refus `--adr` sur un numéro en double : message trompeur (« n'est pas proposé ») et cas non testé, causé par RD3 | plugins/atelier/lib/review-traces.mjs:44 | corrigé (7917c9a) : message « n'est pas proposé, ou l'est plusieurs fois », sans test (option la moins chère, choix de Didier : rouvrir le gel coûte plus que ce cas rare qui échoue bruyamment) |

- Bilan de la revue : RD1 à RD3 vérifiés corrigés ; RD4 corrigé par le message seul.

## Revue 3 : tranche 1 : 2026-12-10
- Commit revu : be21a90
- Base : 802bfb0 (merge-base avec main)
- Corrections depuis la revue 2 : 7917c9a

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD4 vérifié corrigé, aucun point.

Idée du relecteur (sans traitement) : le commentaire de recordReviewRefusal pourrait préciser « un seul fichier » pour adrExists.
