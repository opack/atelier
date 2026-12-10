# Revue : FEAT-89 Incohérences des chantiers dans atelier list

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors. -->

## Revue 1 : tranche 1 : 2026-12-10
- Commit revu : 8c9bbb4
- Base : 802bfb0

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Le test du compagnon laisse passer « aucun doublon du tout » et cite AC-5 au lieu d'AC-20 | `plugins/atelier/test/problems-duplicates.test.mjs` | corrigé (039fabd), reporté de la tranche 1 : test d'un index de compagnon à doublon de numéro (signalé) et doublon de branche (non signalé), étiqueté AC-20, accord Didier |
| RD2. Règle « version qui porte le chantier » écrite deux fois | `plugins/atelier/lib/problems.mjs`, `plugins/atelier/lib/list-versions.mjs` | corrigé (bdf77b3) : `carriesCurrentBranch` et `carryingBranches` partagés |
| RD3. Commentaire de `buildWorkItemIndex` différent de celui de FEAT-88 : conflit assuré | `plugins/atelier/lib/relations.mjs` | corrigé (bdf77b3) : formulation de FEAT-88 reprise mot pour mot |
| RD4. Titre de `decisions.md` resté en marqueurs du template | `docs/work-items/FEAT-89-incoherences-list-problems/decisions.md` | corrigé (5a55001) |
| RD5. Commit f582848 au sujet `[EPIC-73]` sur la branche de FEAT-89 | commit f582848 | exception acceptée (Didier, 2026-12-10) : décision du decisions.md d'EPIC-73 qui motive le périmètre de FEAT-89, `commit-docs` n'accepte que les documents du chantier nommé ; commit poussé, non réécrit |

- Bilan de la revue : aucun bloquant, cinq points à discuter traités ; revue 2 à lancer.
- Idées (sans suite) : `new Set(found)` inutile (`problems.mjs`) ; trier les listes dans la fonction pure en tranche 2 pour stabiliser le contrat publié.

## Revue 2 : tranche 1 : 2026-12-10
- Commit revu : 5a55001
- Base : 802bfb0
- Corrections depuis la revue 1 : bdf77b3, 5a55001

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD2 à RD4 vérifiés corrigés, sans régression (1426 tests verts, tests figés intacts) ; RD1 reste reporté à la tranche 3.

## Revue 1 : tranche 2 : 2026-12-10
- Commit revu : b50e6e8
- Base : f98579c

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD6. La ligne de renvoi de `list` calcule toute la section `problems` au lieu des seuls doublons | `plugins/atelier/lib/cli/list.mjs` | corrigé (7122c96) : `duplicatesPointer` reçoit `duplicateProblems(…)`, accord Didier |
| RD7. Ordre des doublons non défini par le contrat (ordre de l'index, pas `byNumber`) | `plugins/atelier/lib/problems.mjs` | corrigé (b8788a7), reporté de la tranche 2 : tri par numéro puis identifiant dans `duplicateProblems` et test d'ordre (039fabd), accord Didier |
| RD8. Accord fautif « portée par plusieurs branches » | `plugins/atelier/lib/problems.mjs` | corrigé (7122c96) : « porté », accord Didier |

- Bilan de la revue : aucun bloquant ; RD6 et RD8 corrigés, RD7 reporté à la tranche 3 ; revue 2 à lancer.
- Idée (sans suite) : `branchDuplicates` recalcule les versions déjà connues de `overviewModel`.

## Revue 2 : tranche 2 : 2026-12-10
- Commit revu : 7122c96
- Base : f98579c
- Corrections depuis la revue 1 : 7122c96

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD6 et RD8 vérifiés corrigés, sans régression (1441 tests verts, tests figés intacts) ; RD7 reste reporté à la tranche 3.

## Revue 1 : tranche 3 : 2026-12-10
- Commit revu : 4746605
- Base : 20c61a3 (diff de la tranche : ded1a23..4746605, la fusion de main exclue hors résolution de conflits)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD9. La page affiche la valeur de `wipLimit` et `epicPriority` par `json()` (chaîne sans guillemets : « wipLimit 14 ignoré »), la CLI et `staleDays` par `JSON.stringify` | `plugins/atelier/lib/overview-page.mjs` | reporté (tranche 5) : test que la page affiche `wipLimit "14"`, puis `json()` aligné sur la CLI ; le choix `JSON.stringify` de `staleDays` est gardé (AC-12), accord Didier |
| RD10. Map `byId` indexée par numéro dans `numberDuplicates` | `plugins/atelier/lib/problems.mjs` | corrigé (ada2c40) : `workItemsByNumber`, accord Didier |
| RD11. Apostrophe droite dans le titre « À l'arrêt » | `plugins/atelier/lib/problems.mjs` | corrigé (ada2c40) : apostrophe typographique, accord Didier |
| RD12. Arguments de `for-each-ref` recopiés deux fois alors que `parseRefs` dépend de leur format | `plugins/atelier/lib/cli/relations.mjs` | corrigé (ada2c40) : constante `REF_LIST_ARGUMENTS`, accord Didier |

- Bilan de la revue : aucun bloquant ; RD1 et RD7 (repris) vérifiés réglés ; RD10 à RD12 corrigés, RD9 reporté à la tranche 5 ; revue 2 à lancer.
- Informations :
  - `ageInDays` (`overview-script.mjs`) exportée sans usage, prévue pour la tranche 5.
  - « branche introuvable » écrit sous le titre et sur la ligne du chantier (exigé par un test figé).
  - Tranche 5 : rendre `problems.warnings` dans la page par `warningText` et `e()`.
  - ADR 0034 proposé à faire accepter par `/atelier:adr` avant la clôture.

## Revue 2 : tranche 3 : 2026-12-10
- Commit revu : 540e008
- Base : 20c61a3
- Corrections depuis la revue 1 : ada2c40

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD10 à RD12 vérifiés corrigés, sans régression (1626 tests verts, tests figés intacts) ; RD9 reste reporté à la tranche 5.
- Informations :
  - `REF_LIST_ARGUMENTS` est déclarée après sa première utilisation dans `lib/cli/relations.mjs` (sans effet à l'exécution).
