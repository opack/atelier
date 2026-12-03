# Revue : FEAT-65 Statut du chantier en fin de réponse

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors. -->

## Revue 1 : tranche 1 : 2026-12-03
- Commit revu : 69cd45a
- Base : 3550d81 (merge-base avec main)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. La doc de `atelier status --band` décrit encore un tableau | `site/reference/commandes.md:31` | reporté (tranche 3) : `commandes.md` ajouté à la tranche 3 de `plan.md`, avec la doc du chantier |
| RD2. Deux cas FEAT-65 ajoutés dans un test de FEAT-44 | `plugins/atelier/test/band-mod.test.mjs:217-218` | exception acceptée (Opack) : les cas sont justes (l'ancien format est une sortie illisible au sens de FEAT-44 AC-10) ; rouvrir les tests figés pour une étiquette n'apporte rien |
| RD3. Garde inutile dans `bandFooter` | `plugins/atelier/lib/band.mjs:70` | corrigé (c5477b9) |

- Bilan de la revue : aucun bloquant ; trois points mineurs, tous traités.

## Revue 2 : tranche 1 : 2026-12-03
- Commit revu : 8193f59
- Base : 3550d81 (merge-base avec main)
- Corrections depuis la revue 1 : c5477b9 (RD3), 8193f59 (`plan.md` pour RD1)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : corrections vérifiées, aucun nouveau point.

## Revue 1 : tranche 2 : 2026-12-03
- Commit revu : 42ad257
- Base : 3745393 (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD4. Description de l'option `status_footer` trompeuse | `plugins/atelier/.claude-plugin/plugin.json:22` | corrigé (ced9edc) |
| RD5. L'en-tête de `band.mjs` ne mentionne pas le pied | `plugins/atelier/hooks/band.mjs:1` | corrigé (ced9edc) |
| RD6. Deux suppositions sur le moteur réel absentes de l'essai | `plugins/atelier/hooks/band.mjs:73-85`, `plan.md` | corrigé (ba11b85) : vérifications ajoutées à l'essai de la tranche 3 |
| RD7. `testPaths` recopie les valeurs par défaut d'atelier | `.claude/atelier.json:3-13` | reporté (FIX à ouvrir : `test/**` valable à toute profondeur ou `testPaths` additif) |

## Revue 2 : tranche 2 : 2026-12-03
- Commit revu : f94821e
- Base : 3745393 (slice_base)
- Corrections depuis la revue 1 : ced9edc (RD4, RD5), ba11b85 (RD6)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : corrections vérifiées, aucun nouveau point. RD7 reste à relier à un FIX réel (ou une suite `Fn` du bilan) avant la clôture.
