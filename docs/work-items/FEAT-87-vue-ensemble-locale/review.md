# Revue : FEAT-87 Vue d'ensemble locale et son contrat JSON

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors. -->

## Revue 1 : tranche 1 : 2026-12-09
- Commit revu : aaebc5a
- Base : 50ed6a8

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB1. `closed` jugé dans l'arbre courant (ADR 0001), alors que l'ADR 0025 juge l'avancement propre par la version montrée par `atelier list` | `plugins/atelier/lib/overview.mjs` | spec amendée (3118967, et clé `awaitingDelivery` demandée par Didier), test ajouté (9c09e46, d609b17), corrigé (8e2cba3) |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Règle du parent (version montrée, sinon premier de l'union) recopiée trois fois | `plugins/atelier/lib/ready.mjs`, `plugins/atelier/lib/overview.mjs` | corrigé (8e2cba3) : `parentsOf` dans `lib/relations.mjs` |
| RD2. Import `parseRelations` inutilisé | `plugins/atelier/lib/overview.mjs` | corrigé (8e2cba3) |
| RD3. Pas de test des cas d'OD4 (relations dédoublonnées et triées) sur un index en mémoire | `plugins/atelier/test/overview-command.test.mjs` | corrigé (22701f7), reporté de la tranche 1 |
| RD4. Export `PLAN_OF_FOUR` inutilisé | `plugins/atelier/test/helpers-overview.mjs` | corrigé (9c09e46) |

- Bilan de la revue : un bloquant (règle de clôture contraire à l'ADR 0025) et quatre points à discuter, traités ; revue 2 à lancer.

## Revue 2 : tranche 1 : 2026-12-09
- Commit revu : 6fca976
- Base : 50ed6a8
- Corrections depuis la revue 1 : 3118967, 9c09e46, d609b17, 8e2cba3

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD5. Les tests d'`awaitingDelivery` ne distinguent pas la branche de référence de l'emplacement ; cas `done` sur la branche courante non fusionnée, `abandoned` et sans branche de référence non testés | `plugins/atelier/test/overview-command.test.mjs` | corrigé (22701f7), reporté de la tranche 1 : avec RD3, sur un index en mémoire |

- Bilan de la revue : aucun bloquant ; RB1 et RD1-RD4 réglés ; RD5 reporté en tranche 3 avec RD3.

## Revue 1 : tranche 2 : 2026-12-09
- Commit revu : ab08951
- Base : 567ccc6

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD6. Parade « test d'architecture » du risque Échappement absente : seuls certains chemins de données sont piégés (ni `id`, `type`, branches d'une cause, parent d'un repli) | `plugins/atelier/test/` | corrigé (22701f7), reporté de la tranche 2 : modèle aux chaînes toutes piégées, avant le SVG |
| RD7. Codes cherchés dans `TEXTS` par simple indexation (prototype lu) ; recherche morte dans `unknownUnavailable` | `plugins/atelier/lib/overview-page.mjs` | corrigé (6882058), reporté de la tranche 2 : utilitaire `textOf` sur `Object.hasOwn` |
| RD8. `escapeRegExp` recopié dans le helper de test alors qu'il existe dans `lib/common.mjs` | `plugins/atelier/test/helpers-overview-page.mjs` | exception acceptée (Didier, 2026-12-09) : une ligne dans un fichier figé, une réouverture des tests coûterait plus que la duplication |

- Bilan de la revue : aucun bloquant ; échappement relu ligne à ligne, correct ; RD6 et RD7 reportés en tranche 3, RD8 accepté.

## Revue 1 : tranche 3 : 2026-12-09
- Commit revu : 9d7c2bc
- Base : ab08951

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD9. La liste texte des relations, qui fait foi, ne dit pas qu'une cible est introuvable, alors que le graphe le dit | `plugins/atelier/lib/overview-page.mjs` | corrigé (ab8ec8d) : « (introuvable) » après la cible, même critère que le graphe ; test au lot 4 avec OD13 |

- Bilan de la revue : aucun bloquant ; traitements de RD3, RD5, RD6 et RD7 vérifiés ; un trait par relation montrée vérifié à la main sur ce dépôt (OD13 reporté au lot 4) ; RD9 à corriger (choix de Didier).

## Revue 2 : tranche 3 : 2026-12-09
- Commit revu : e9ebdf6
- Base : ab08951
- Corrections depuis la revue 1 : ab8ec8d

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD9 corrigé, cohérent avec le graphe et échappé ; aucun point nouveau.

## Revue 1 : tranche 4 : 2026-12-09
- Commit revu : 99a8805
- Base : 75bbd9a

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD10. La page par défaut est écrite dans `.atelier/` sans `ensureAtelierDirectory` : en compagnon sans exclusion posée, elle apparaît non suivie dans le dépôt du client | `plugins/atelier/lib/cli/overview.mjs` | corrigé (a6b4370) : `ensureAtelierDirectory` avant la page par défaut ; test ajouté (a4ed64b), compagnon sans exclusion préalable |

- Bilan de la revue : AC-9 à AC-12 conformes, AC-14 (skill, site) vérifié, version 0.26.0, aucun test figé modifié.

## Revue 2 : tranche 4 : 2026-12-09
- Commit revu : 074bd9a
- Base : 75bbd9a
- Corrections depuis la revue 1 : a4ed64b, a6b4370

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD10 réglé par l'utilitaire commun, test probant ; aucun point nouveau.

## Revue 1 : chantier : 2026-12-09
- Commit revu : 685fbdd
- Base : 8eda450

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD11. Ordre des sections de la page (chantiers, relations, prêts et bloqués) différent de la spec, du site et de la skill (chantiers, prêts et bloqués, relations) | `plugins/atelier/lib/overview-page.mjs` | test ajouté (e9681d2), corrigé (9d7bd79) |
| RD12. `plan.md` décrit encore des choix défaits par RB1 et RD1 (`isClosedHere`, parent par `lib/ready.mjs`, `steps`, ADR 0002) et omet trois fichiers touchés | `docs/work-items/FEAT-87-vue-ensemble-locale/plan.md` | corrigé (8d4e24c) |

- Bilan de la revue : AC-1 à AC-13 couverts par des tests qui passent, AC-14 conforme ; ADR 0021, 0025, 0026 respectés ; deux points à discuter corrigés, revue 2 à lancer.

## Revue 2 : chantier : 2026-12-09
- Commit revu : d2e3174
- Base : 8eda450
- Corrections depuis la revue 1 : 8d4e24c, e9681d2, 9d7bd79

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD11 et RD12 réglés, aucune régression (site, skill, tests) ; aucun point nouveau.
