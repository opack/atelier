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
| RD1. La doc de `atelier status --band` décrit encore un tableau | `site/reference/commandes.md:31` | corrigé (9716bd7), reporté de la tranche 3 |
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

## Revue 1 : tranche 3 : 2026-12-04
- Commit revu : 83698c9
- Base : be6a5e4 (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD8. L'extrait `pluginConfigs` documenté ne vaut pas pour les cas qu'il vise | `site/reference/configuration.md:94-104` | corrigé (93f2914) : clé du plugin installé constatée (`atelier@atelier`) et documentée |
| RD9. L'essai consigné omet trois vérifications | `decisions.md:83-92` | corrigé (c87d44b) : client des 5 tours, titre de session non vérifié, cas réflexion non identifié |
| RD10. « La ligne d'état en gras » est inexact | `site/reference/configuration.md:79` | corrigé (93f2914) |
| RD11. Deux effets visibles du pied non documentés | `site/reference/configuration.md:88-92` | corrigé (93f2914) |

- RD1 (revue 1 de la tranche 1), reporté à cette tranche, jugé réglé par la revue : traitement reporté sur sa ligne.

## Revue 2 : tranche 3 : 2026-12-04
- Commit revu : 0dd5877
- Base : be6a5e4 (slice_base)
- Corrections depuis la revue 1 : 93f2914 (RD8, RD10, RD11), c87d44b (RD8, RD9)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD12. Recopier l'extrait tel quel peut écraser les options déjà réglées du plugin installé | `site/reference/configuration.md:94-102` | corrigé (52c1c3f) |

- Idée retenue : « la ligne d'état en gras » dans le compte rendu de l'essai, précisé (81c02ad).

## Revue 3 : tranche 3 : 2026-12-04
- Commit revu : a93484a
- Base : be6a5e4 (slice_base)
- Corrections depuis la revue 2 : 52c1c3f (RD12), 81c02ad (idée de la revue 2)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD13. La phrase de RD12 ne couvre que le cas d'une entrée `atelier@atelier` déjà présente | `site/reference/configuration.md:106` | corrigé (1d60a24) |

## Revue 4 : tranche 3 : 2026-12-04
- Commit revu : 69b3e01
- Base : be6a5e4 (slice_base)
- Corrections depuis la revue 3 : 1d60a24 (RD13)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : correction vérifiée, aucun nouveau point.

## Revue 1 : chantier : 2026-12-04
- Commit revu : 812854c
- Base : 3550d81 (merge-base avec main)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : contrat `{ lines, footer }` cohérent entre CLI, mod, types et documentation ; tous les AC couverts (AC-13 et AC-14 par l'essai, à reprendre dans le bilan) ; écarts consignés. Avant la clôture : relier RD7 à un FIX réel ou à une suite du bilan.
