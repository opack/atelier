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

## Revue 1 : tranche 2 : 2026-12-10
- Commit revu : 3b989b9
- Base : 07d5743 (slice_base ; diff propre à la tranche en premier parent : 564217c, 3b989b9, la fusion c131dd0 sans conflit)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD5. Fixtures de prochaine étape non migrées pour la tranche 9 (AC-18) : une tranche TDD implémentée sans trace de surapprentissage y va en revue | plugins/atelier/test/next-step-command.test.mjs:50 | corrigé (27dd4dd) : `overfit_checked_at` ajouté aux fixtures, assertions inchangées |
| RD6. Test pur de `setReviewedRefusal` non migré pour les tranches 5 et 6 (cas « propre » sans section de revue ni trace) | plugins/atelier/test/review.test.mjs:54 | corrigé (27dd4dd) : section « chantier » et trace de surapprentissage ajoutées au cas propre |
| RD7. Fixture d'une tranche sans TDD portant `tests_reviewed_at` (état impossible) qui masquerait un mauvais ordre des refus du gel en tranche 4 | plugins/atelier/test/tdd-slice.test.mjs:171 | corrigé (27dd4dd, 650bffb) : trace retirée ; decisions.md impose le refus « sans TDD » avant la garde de trace en tranche 4 |
| RD8. Parcours compagnon `review 2` tributaire de la tranche 1 et de la date du jour | plugins/atelier/test/companion-flow.test.mjs:144 | corrigé (650bffb) : limite documentée, la tranche 4 rouvrira ce test |
| RD9. `writeReviewIn` refait `writeReview` | plugins/atelier/test/review-companion.test.mjs:19 | corrigé (27dd4dd) : `writeReviewIn` supprimé, `writeReview` avec le commit du projet |

- Bilan de la revue : aucun bloquant ; noms, nombre de tests et assertions inchangés (comparaison mécanique des 21 fichiers) ; cinq points à discuter traités avec l'accord de Didier.

Idées du relecteur (sans traitement) : l'alias `reviewedAdrRepository as adrRepository` masque une fixture relue ; `tracedSlice` pose aussi les traces en portée « chantier ».

## Revue 2 : tranche 2 : 2026-12-10
- Commit revu : 425de54
- Base : 07d5743 (slice_base)
- Corrections depuis la revue 1 : 27dd4dd, 650bffb

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD5 à RD9 vérifiés corrigés ; noms, nombre de tests et valeurs attendues inchangés ; aucune autre fixture de prochaine étape ou de refus pur oubliée.

Idées du relecteur (sans traitement) : dans `review.test.mjs`, les cas « pas figés » et « tests changés » imposent aux tranches 5 et 6 de placer leurs gardes après ces refus (ordre naturel) ; second import de `reviewTextOf` sur une ligne à part.

## Revue 1 : tranche 3 : 2026-12-10
- Commit revu : b08034c
- Base : 6f8ef79 (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD10. Double lecture de l'en-tête de la spec dans `commandSign`, qui imite le chantier au lieu de le passer | plugins/atelier/lib/cli/spec.mjs:86 | corrigé (06c7d68) : `signTraceRefusal(workItem)`, en-tête lu dans `workItem.spec.data` |
| RD11. Le refus de `sign` dicte `atelier record-review spec-critic`, raccourci vers une signature sans relecture (cas de FEAT-89) | plugins/atelier/lib/review-traces.mjs:71 | corrigé (06c7d68) : le message ne cite plus la commande d'enregistrement, seulement spec-critic et /atelier:sign |
| RD12. Test de `close-check` rangé dans `review-traces-sign.test.mjs` ; découpage `review-traces-<commande>` non consigné | plugins/atelier/test/review-traces-sign.test.mjs:87 | corrigé (73d0e0c), reporté de la tranche 3 : bloc déplacé tel quel dans `close.test.mjs`, découpage `review-traces-<commande>` consigné dans decisions.md |

- Bilan de la revue : aucun bloquant ; AC-2, AC-3, AC-16, AC-17 couverts ; RD10 et RD11 corrigés, RD12 reporté à la tranche 4, avec l'accord de Didier.

Informations du relecteur (sans traitement) : ordre des refus (lacunes puis trace) non testé ; trace faite d'espaces lue différemment par `signTraceRefusal` et `reviewTraces` (un prédicat partagé en tranche 9) ; renvoi vers /atelier:sign exigé par AC-2, la skill se règle en tranche 10.

## Revue 2 : tranche 3 : 2026-12-10
- Commit revu : 5a61c5a
- Base : 6f8ef79 (slice_base)
- Corrections depuis la revue 1 : 06c7d68

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD10 et RD11 vérifiés corrigés, sans régression (même en-tête lu, aucun code mort, message conforme à AC-2) ; aucun test touché depuis 59df2eb ; RD12 reporté à la tranche 4.

## Revue 1 : tranche 4 : 2026-12-10
- Commit revu : 34e317c
- Base : 5a61c5a (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD13. Cinq imports devenus inutiles (`git`, `headOf`, `writeReview`, `commitFiles`, `makeSlicedRepository`) après le déplacement du bloc `close-check` (RD12) | plugins/atelier/test/review-traces-sign.test.mjs:5 | corrigé (6b75a51), reporté de la tranche 4 |

- Bilan de la revue : aucun bloquant ; AC-6, AC-7, AC-8, AC-16 couverts ; refus « sans TDD » avant la garde de trace (RD7) ; RD8 et RD12 vérifiés ; RD13 reporté à la tranche 10, avec l'accord de Didier.

Informations du relecteur (sans traitement) : le code contredit l'ADR 0019 tant que l'ADR 0036, qui le remplace, n'est pas accepté (tranche 10) ; `signTraceRefusal` rend un message complet, `freezeTraceRefusal` un fragment préfixé par la CLI : les tranches 5 et 8 choisissent l'un des deux contrats ; champs vides `tests_reviewed_at`/`overfit_checked_at` ajoutés à tout chantier en tranches, comme `tests_commit`.

## Revue 1 : tranche 5 : 2026-12-10
- Commit revu : 554b544
- Base : 34e317c (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD14. Le commentaire de `setReviewedRefusal` ne dit pas que `testDriven` déclenche l'exigence de la trace d'overfit-checker | plugins/atelier/lib/review.mjs:64 | corrigé (6780d86) : commentaire complété (TDD effectif, trace d'overfit-checker exigée), accord Didier |

- Bilan de la revue : aucun bloquant ; AC-9, AC-10, AC-16 couverts, pas de surapprentissage ; RD13 (tranche 10) et OD3 (tranche 9) restent reportés.

Idée du relecteur (sans traitement) : sans trace, le refus tombe avant celui de « slice_base n'est plus un ancêtre de HEAD » ; à regarder en tranche 9, si les refus de trace sont unifiés.

## Revue 2 : tranche 5 : 2026-12-10
- Commit revu : 9596f69
- Base : 34e317c (slice_base)
- Corrections depuis la revue 1 : 6780d86

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD14 vérifié (commentaire conforme à `commandSetReviewed` et `reviewTraceRefusal`), aucune régression ; RD13 (tranche 10) et OD3 (tranche 9) restent reportés.

## Revue 1 : tranche 6 : 2026-12-10
- Commit revu : 48482fc
- Base : 39febb7 (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD15. Le refus d'un titre de revue mal formé annonce une portée mal formée quand c'est la date ou un texte après la date qui fautent | plugins/atelier/lib/review-sections.mjs:66 | corrigé (01774a4) : libellé « titres de revue mal formés (portée absente ou mal formée, date qui n’est pas AAAA-MM-JJ, ou texte après la date) », sans test touché ; commentaires de `isRealDate` (YYYY-MM-DD) et de `sliceState` (WORK_ITEM_REVIEW) corrigés dans le même commit (accord Didier) |

- Bilan de la revue : aucun bloquant ; AC-11, AC-12, AC-13, AC-14, AC-16 couverts ; OD4 et OD5 restent reportés aux tests de la tranche 7, OD6 consigné ; RD13 reste reporté à la tranche 10.

Idées du relecteur (sans traitement) : `setReviewedRefusal` analyse `review.md` deux fois (négligeable) ; mentionner OD4 et OD5 dans la tranche 7 de `plan.md` (l'engagement est déjà dans `decisions.md`) ; nommer la cause titre par titre (`{ malformed: 'scope' | 'date' }`) si la tranche 7 le juge utile.

## Revue 2 : tranche 6 : 2026-12-10
- Commit revu : 3d0f2af
- Base : 39febb7 (slice_base)
- Corrections depuis la revue 1 : 01774a4

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD16. Les commentaires de `reviewTitleScope` et `reviewSectionRefusal` ne citent pas le texte après la date parmi les causes de titre mal formé | plugins/atelier/lib/review-sections.mjs:29 | corrigé (75f9aae) : « or text follows the date » ajouté, le second commentaire renvoie à `reviewTitleScope` (accord Didier) |

- Bilan de la revue : RD15 vérifié (libellé conforme aux trois causes du code), aucune régression ; OD4 et OD5 (tranche 7) et RD13 (tranche 10) restent reportés.

## Revue 3 : tranche 6 : 2026-12-10
- Commit revu : 06bd67a
- Base : 39febb7 (slice_base)
- Corrections depuis la revue 2 : 75f9aae

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD16 vérifié (commentaires conformes au code et au libellé du refus), aucune régression ; OD4 et OD5 (tranche 7) et RD13 (tranche 10) restent reportés.

## Revue 1 : tranche 7 : 2026-12-11
- Commit revu : 3f287af
- Base : 9b29c08 (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD17. `head` est calculé aussi pour le bandeau et le texte dans l’état « problème de compagnon » | plugins/atelier/lib/cli/next-step.mjs:73 | corrigé (fd44297) : même condition `--json` que `commandStatus` (accord Didier) |
| RD18. Quatre commentaires inexacts depuis les ajouts de la tranche (`commit` de `parseReviewPoints`, en-tête de `review-sections.mjs`, double « refused first », nombre de git de `laterSectionOf`) | plugins/atelier/lib/review-points.mjs:57 | corrigé (fd44297) : commentaires réécrits, code inchangé (accord Didier) |
| RD19. HEAD revenu sur un ancêtre du `reviewed_commit` : refus sans issue, le message envoie vers une boucle reviewer / refus | plugins/atelier/lib/cli/review.mjs:101 | exception acceptée (Didier) : cas rare (compagnon, `git reset`), conforme à la lettre d’AC-22 ; limite consignée dans decisions.md (faire un commit avant de relancer la revue) |

- Bilan de la revue : aucun bloquant ; AC-22 couvert, engagements OD4 et OD5 tenus ; RD13 (tranche 10) et OD3 (tranche 9) restent reportés.

Idées du relecteur (sans traitement) : `git rev-list --ignore-missing HEAD ^<reviewed>` ferait le contrôle en un seul git ; le filtre `COMMIT_HASH` de `laterSectionCandidates` est redondant avec `REVIEWED_COMMIT_LINE` ; `review.md` est analysé trois fois par `set-reviewed`.

## Revue 2 : tranche 7 : 2026-12-11
- Commit revu : 2913dd3
- Base : 9b29c08 (slice_base)
- Corrections depuis la revue 1 : fd44297

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD17 et RD18 vérifiés (condition `--json` identique à `commandStatus`, commentaires conformes au code), aucune régression ; RD19 reste en exception acceptée ; RD13 (tranche 10) et OD3 (tranche 9) restent reportés.

## Revue 1 : tranche 8 : 2026-12-11
- Commit revu : 39ab1be
- Base : a3326ce (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : AC-15 et AC-16 couverts (refus en code 2 sans écriture, trace d'un autre ADR refusée, ADR au milieu de `adrs_reviewed` accepté, `--check` sans trace, refus identique sous débrayage) ; logique pure dans `lib/review-traces.mjs`, entrées / sorties dans `lib/cli/adr.mjs` (ADR 0026) ; `npm test` vert (1630 tests). OD3 et OD11 (tranche 9) et RD13 (tranche 10) restent reportés.

## Revue 1 : tranche 9 : 2026-12-12
- Commit revu : a512630
- Base : 91116ec (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD20. La prochaine étape exige la trace d'overfit-checker selon `phase === 'implementing'`, `set-reviewed` selon `effectiveTdd` : deux définitions d'une même règle | plugins/atelier/lib/next-step.mjs:136 | corrigé (d9038ec) : `effectiveTdd(workItem) === 'yes'`, comme `commandSetReviewed` ; condition `phase === 'implementing'` de la ligne 159 gardée (elle limite l'indice overfit-checker avant commit à la phase d'implémentation) |
| RD21. Le cas « relecture déjà faite » (`spec_reviewed_at`, `tests_reviewed_at` renseignés : libellé sans spec-critic ni test-reviewer) n'est couvert par aucun test | plugins/atelier/test/next-step-review-traces.test.mjs:25 | corrigé (6b75a51), reporté de la tranche 9 |
| RD22. Imports en double (`../lib/review-traces.mjs`, `./helpers.mjs`) dans un test figé | plugins/atelier/test/review-traces.test.mjs:5 | corrigé (6b75a51), reporté de la tranche 9 |

- Bilan de la revue : aucun bloquant ; AC-18 couvert dans ses quatre cas (sign, write-tests, build, review), OD3 et OD11 réglés, aucun test modifié depuis le gel 418fe89 ; RD13, RD21 et RD22 reportés à la tranche 10.

Informations du relecteur (sans traitement) : les libellés « faire vérifier par overfit-checker (/atelier:build) » supposent que la skill `build` sache lancer overfit-checker seul quand le code est commité (à vérifier en tranche 10) ; `hasTrace` rend `false` pour un relecteur inconnu ; `review-measures` absente de la CLI de la branche (agent reviewer de main).

## Revue 2 : tranche 9 : 2026-12-13
- Commit revu : b13f616
- Base : 91116ec (slice_base)
- Corrections depuis la revue 1 : d9038ec

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD20 vérifié (une seule règle, celle de `commandSetReviewed`, aucune régression, 1647 tests verts, aucun test modifié depuis le gel) ; RD13, RD21 et RD22 restent reportés à la tranche 10.

Informations du relecteur (sans traitement) : le cas « phase `implementing` avec TDD effectif `no` » corrigé par RD20 n'est couvert par aucun test, mais il est inatteignable par les commandes (`set-tdd` refusé après le gel).

## Revue 1 : tranche 10 : 2026-12-13
- Commit revu : 9b50b37
- Base : c575051 (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD23. Le raccourci de `/atelier:build` qui lance overfit-checker seul exige `codeCommitted: true`, qui vaut `false` après un regel sans nouveau code et `null` pour une revue obsolète : il ne s'atteint pas après une réouverture des tests | plugins/atelier/skills/build/SKILL.md:30 | corrigé (871ded6) : condition « tests figés, trace overfit absente, contrôles verts », sans `codeCommitted` ; phrase du site corrigée (option A, accord Didier) |
| RD24. `/atelier:review` ne dit pas à quel moment lire le `head` consigné comme commit revu : lu après les corrections, la relance porte sur un diff vide | plugins/atelier/skills/review/SKILL.md:88 | corrigé (871ded6) : `head` lu au lancement du reviewer, avant toute correction |
| RD25. `head` et `workItem.reviewTraces` de `status --json` absents du site | site/reference/commandes.md:36 | corrigé (871ded6) |
| RD26. La page des ADR ne dit pas qu'`adr accept` exige la trace de spec-critic (AC-20) | site/projet/pret-pour-ia.md:131 | corrigé (871ded6) |
| RD27. La réécriture de la lecture des titres de FEAT-77 après la fusion de main (ec1215d), qui adapte des tests de FEAT-77, n'est consignée ni dans `decisions.md` ni dans `plan.md` | plugins/atelier/lib/review-points-validation.mjs:16 | corrigé (decisions.md et plan.md, commités avec cette revue) : choix « chantier » partout validé par Didier |

- Informations :
- Fusions 49e77c6 et 9b50b37 bien résolues (`WORK_ITEM_REVIEW`, `VOCABULARY.review`, 0.33.0 gardé, `sign` cumule la recette ADR de FIX-113 et `record-review`).
- RD13, RD21 et RD22 réellement corrigés (6b75a51).
- L'ADR 0006 porte encore « Portée modifiée par : 0019 » ; 0036 le signale, un ADR accepté ne s'amende pas.
- Le commentaire d'en-tête de ce `review.md` garde l'ancien texte du modèle ; sans effet.
- Note de PR à écrire à la clôture : les chantiers en cours enregistrent leurs relectures et renomment leurs titres sans portée.

## Revue 2 : tranche 10 : 2026-12-13
- Commit revu : ae61ece
- Base : c575051 (slice_base)
- Corrections depuis la revue 1 : 871ded6, ae61ece

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD28. Le titre du raccourci de `/atelier:build` (« Code déjà commité ») contredit la condition corrigée par RD23 | plugins/atelier/skills/build/SKILL.md:30 | corrigé (1e45e4f) : titre « Tests figés et verts, surapprentissage non vérifié », phrase des cas placée après la condition (forme) |
| RD29. Le §2 de `/atelier:review` ne dit pas de lire `head` ni de le donner au reviewer, alors que le §4 le situe au §2 | plugins/atelier/skills/review/SKILL.md:52 | corrigé (1e45e4f) : commit revu ajouté à la liste du §2 (forme) |

- Informations :
- RD23 à RD27 réglés ; le raccourci RD23 s'articule avec l'étape 3 (corrections ou code non commité : étape 3 ; sinon la trace seule).
- Après le raccourci sans code depuis le gel, `nextCommand` reste `/atelier:build` (`codeCommitted: false`, `lib/next-step.mjs:88`) alors que la skill renvoie à `/atelier:review` ; libellé seulement, `set-reviewed` accepte : à proposer en suite du bilan.
- `workItem.reviewTraces` vaut `null` sans spec, ce que le site ne précise pas.

## Revue 1 : chantier : 2026-12-13
- Commit revu : 696e1a9
- Base : a5896de (main)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD30. Le raccourci de `/atelier:build` lance overfit-checker sans `implementer` alors qu'il reste du code à écrire : tranche TDD d'un REF juste après le gel, correction d'un point de la revue du chantier quand la dernière tranche est en TDD | plugins/atelier/skills/build/SKILL.md:30 | corrigé (c06e935) : raccourci réservé à `codeCommitted: true` ou à une revue obsolète, hors revue du chantier ; sans code commité depuis le gel, `implementer` est lancé ; phrase du site alignée (option A, accord Didier) |
| RD31. Le refus de la garde d'écriture sur un champ de trace indique `atelier record-review`, raccourci vers une trace sans relecture que RD11 a retiré du refus de `sign` | plugins/atelier/lib/write-guard.mjs:49 | corrigé (c06e935, 209722e) : le message renvoie à la skill de l'étape, après le passage du relecteur, sans nommer de commande (option A, accord Didier) |

- Informations :
- Couverture : AC-1 à AC-18, AC-22, AC-23 par tests étiquetés ; AC-19, AC-20 par revue ; AC-21 vérifié (0035, 0036 acceptés, 0019 dans superseded).
- Retouches de doc faites avec RD30 (c06e935, accord Didier) : effacement des traces tests et overfit par `set-reviewed` dans `/atelier:review` §5 et `site/reference/commandes.md` ; portée « ensemble » dans `site/reference/nomenclature.md`.
- `review-points-validation.mjs` reconstruit « tranche N » une troisième fois (après `reviewTitleScope` et `currentReviewScope`) ; sans effet.
- Le plan ne vérifie pas en tête l'état de FIX-58, FIX-104 et TEC-102 (cités dans « Risques ») ; rien à faire.

## Revue 2 : chantier : 2026-12-13
- Commit revu : 1b29390
- Base : a5896de (main)
- Corrections depuis la revue 1 : c06e935, 209722e

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD32. Apostrophe droite dans la phrase ajoutée au site par c06e935 | site/cycle/implementation.md:19 | corrigé (3c24f70) (forme) |
| RD33. En revue obsolète, `codeCommitted` vaut `null` : le raccourci overfit de `/atelier:build` peut encore sauter `implementer` alors qu'il reste du code à écrire (chantier à tranche unique, revue enregistrée, regel aux tests déjà verts) | plugins/atelier/skills/build/SKILL.md:30 | corrigé (63b50d3) : cas `stale` retiré du raccourci, `implementer` lancé dès que `codeCommitted` ne vaut pas `true` ; phrase du site alignée (option B, accord Didier) |

- Informations :
- RD30 et RD31 vérifiés réglés : la condition du raccourci correspond à `codeCommittedMatters`, `reviewTraceRefusal` et `phaseStep` ; `architecture-names` passe.
- Quand `codeCommitted` vaut `null` hors revue obsolète (erreur git, `slice_base` qui n'est plus ancêtre de `HEAD`), `implementer` est lancé : prudent.
- `site/cycle/implementation.md:19` dit la trace overfit effacée « au passage à la tranche suivante » ; elle l'est aussi au passage à la revue du chantier (texte antérieur, sans effet).
- Après un passage d'overfit-checker sans code commité depuis le gel, `nextCommand` reste `/atelier:build` : suite du bilan déjà prévue.
