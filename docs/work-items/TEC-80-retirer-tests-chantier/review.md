# Revue : TEC-80 Retirer les tests de chantier restants

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors. -->

## Revue 1 : tranche 1 : 2026-12-09
- Commit revu : 350930b
- Base : 8640495 (merge-base avec origin/main)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : aucun point. Périmètre de la tranche 1 complet, rien hors périmètre ; aucun test d’absence ajouté (AC-3) ; chaque étiquette gardée couvre encore un AC cité.

Correspondance pour le bilan (AC-1, AC-2), moitié positive gardée par :
- « sans AC couvert » (criteria, A) : `plan.test.mjs` [FIX-20 AC-11] ;
- lecture de `docs/work-items` sans clé (identifiers-work-items, A) : « sans clé workItemsDir, atelier lit docs/work-items » ;
- `reviewText` null sans `review.md` (review-names, A) : `review-points-reading.test.mjs` ;
- lecture des critères AC-n (criteria, A) : « les critères AC-n se lisent en tête d’élément de liste… » ;
- valeurs de `DEFAULT_CONFIG` (architecture-names, A), `workItem`/`workItemSource` (identifiers, A), `review.md` lu (review-names, A) : les tests réduits eux-mêmes ;
- refus d’un template inconnu (review-names, A) : le test réécrit « un template inconnu échoue ».

Idée du relecteur : nommer le template absent autrement qu’`inconnu` pour la lisibilité du message.

## Revue 1 : tranche 2 : 2026-12-09
- Commit revu : ab4768c
- Base : 350930b (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Plus aucun test ne relie les sections exigées de TEC, REF et SPIKE à leur template | plugins/atelier/test/vocabulary.test.mjs:1 | corrigé (f103ee6), spec amendée (ec1214b) : test de contrat template ↔ sections exigées dans spec.test.mjs, choix Didier |

- Bilan de la revue : catégorie D complète, rien retiré en trop ; ordre des traitements sur les clés ; invariant SD9 sans valeur recopiée ; `escapeRegExp` déplacé à l'identique (AC-5) ; aucun test d'absence (AC-3).

Correspondance pour le bilan (AC-1, AC-2, catégorie D), comportement positif gardé par :
- sections par type et `REQUIRED_SECTIONS` : `spec.test.mjs` « reports every required section of an untouched template as empty », « accepts a complete spec », « requires numbered criteria and flags unfinished text », describe « numbered criteria required for TEC, REF and EPIC », `spec-ellipsis.test.mjs` « sanity: the complete specs used below report nothing », et le test ajouté pour RD1 ;
- `criteria` : le test ajouté « the criteria section of each type is one of the sections of that type » ;
- autres clés de la spec : `amendments` et `amendmentEntries` dans `spec.test.mjs` et `tdd-slice.test.mjs` ; `slices`, `plan` dans `plan.test.mjs` ; `process` dans `docs-process.test.mjs` [FEAT-47 AC-13] (lot 4, à garder) ; `review` dans `review-points-*.test.mjs` ; `followUps` dans `follow-ups-*.test.mjs` ; `supervision` dans `band.test.mjs`, `next-step-supervision.test.mjs` ;
- termes d'un ADR : `adr-new.test.mjs` [FEAT-53 AC-1], `adr-accept.test.mjs` [FEAT-53 AC-5, AC-6, AC-11], `adr-companion.test.mjs` [FEAT-53 AC-19] ;
- `isTreatment` : `review-points-checks.test.mjs` « un traitement commence par un mot-clé, quelle que soit sa casse » [TEC-15 AC-4] ;
- `parseReviewPoints` : `review-points-reading.test.mjs` [TEC-15 AC-12].

Note du relecteur : citer au bilan l'invariant SD9 comme test ajouté par l'AC-1, pas comme sa preuve.

## Revue 2 : tranche 2 : 2026-12-09
- Commit revu : f103ee6
- Base : 350930b (slice_base)
- Corrections depuis la revue 1 : ec1214b, f103ee6

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD2. Le test de contrat reste vert si le message « absente » de checkSpec change | plugins/atelier/test/spec.test.mjs:23 | corrigé (7efc0ad) : assertion positive sur « Section « X » vide. » ; scénario réel retenu par Didier : la traduction des messages (EPIC-14, ADR 0009) |

- Bilan de la revue : RD1 réglé ; le test de contrat échoue bien quand une section exigée manque à un template (vérifié pour les six types).

## Revue 3 : tranche 2 : 2026-12-09
- Commit revu : 7efc0ad
- Base : 350930b (slice_base)
- Corrections depuis la revue 2 : 7efc0ad

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD2 réglé ; le test de contrat exige que chaque section exigée soit trouvée, vide, dans le template de chaque type.

## Revue 1 : tranche 3 : 2026-12-09
- Commit revu : 71fbe59
- Base : 7efc0ad (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : les 9 tests et 3 `describe` du §3 « À renommer seulement » sont renommés par ce qu'ils vérifient, étiquettes inchangées, aucune autre ligne touchée. Le plan annonce « onze » tests : erreur de compte du plan, le bilan reprend la liste de la spec (9 tests, 3 `describe`).

## Revue 1 : tranche 4 : 2026-12-09
- Commit revu : f6acb25
- Base : 3a24160 (slice_base) ; la fusion de `main` d4da241 (TEC-95) n'appartient pas à la tranche, diff relu depuis d4da241

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB1. Test A oublié au recensement : « les fonctions de déduction … n'existent plus » | plugins/atelier/test/pointer.test.mjs:138 | corrigé (f578ea9) |
| RB2. Cinq `describe` nommés par l'histoire oubliés au recensement | list-step, review-companion, adr-companion, next-step-companion, pointer (`.test.mjs`) | corrigé (f578ea9) |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : retrait de `RETIRED_CRITERION_ID` et réduction du test conformes au §3 ; les quatre renommages décrivent leur corps ; le recensement de l'AC-4 était incomplet (RB1, RB2), complété dans `decisions.md`.

## Revue 2 : tranche 4 : 2026-12-09
- Commit revu : cbe1765
- Base : 3a24160 (slice_base) ; diff relu depuis d4da241
- Corrections depuis la revue 1 : f578ea9

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD3. Deux `describe` renommés citent un sujet absent de leurs tests (commit des documents, lignes de portée) | plugins/atelier/test/review-companion.test.mjs:134, plugins/atelier/test/adr-companion.test.mjs:165 | corrigé (e9cc787) |

- Bilan de la revue : RB1 et RB2 réglés ; recensement complet hors exception du §3.

## Revue 3 : tranche 4 : 2026-12-09
- Commit revu : f1ea074
- Base : 3a24160 (slice_base) ; diff relu depuis d4da241
- Corrections depuis la revue 2 : e9cc787

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD3 réglé, chaque mot des deux noms correspond à un test de son bloc.

## Revue 1 : chantier : 2026-12-09
- Commit revu : 4e8d903
- Base : 8eda450 (merge-base avec main)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : AC-1 à AC-5 tenus sur tout le diff (seuls des fichiers de test et les documents du chantier changent) ; aucun test de fonctionnement perdu ; aucun fichier de test au-delà de 400 lignes ; site inchangé, rien à y refléter ; `npm test` vert (1336 tests). Version du plugin non montée, conformément au §4 de la spec (aucun fichier exécuté par le plugin ne change).
