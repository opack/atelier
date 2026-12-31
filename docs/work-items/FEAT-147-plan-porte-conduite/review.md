# Revue : FEAT-147 Le plan porte la conduite du chantier : plan obligatoire, TDD et supervision par tranche

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche, et revue d'un chantier à tranche unique : `## Revue 1 : chantier : …`) ou « ensemble » (revue d'ensemble d'un EPIC à branche d'intégration) ; `atelier set-reviewed` exige une section de la portée en cours et refuse un titre `## Revue …` sans portée lisible. Commit revu : le `head` d'`atelier status --json`. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Un traitement que l'IA décide en supervision minimal porte `Claude` en tête de parenthèse : `écarté (Claude, pourquoi)`, `exception acceptée (Claude, pourquoi)`, `reporté (Claude, tranche N, pourquoi)` (la tranche juste après `Claude` ; hors report à une tranche, aucune « tranche N » dans le motif). Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors.
Informations : remarques du relecteur sans rien à trancher, sans identifiant ; elles s'écrivent en texte libre sous les tableaux, jamais dans un tableau.
Validation : à la validation d'une portée, sa dernière revue reçoit `- Validée par : IA (<raison>)` ou `- Validée par : utilisateur (<raison>)`, la raison étant le `validationReason` d'`atelier review-ids --json`. -->

## Revue 1 : tranche 1 : 2026-12-28
- Commit revu : 6292c9761f7cc492ecac1c153ff9d65b91cbd3b4
- Base : 40d6529323686db6e39d248957c7e1b94d579f13 (origin/main)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Le template de plan limite la raison d'une tranche sans TDD au niveau `minimal`, contre l'ADR 0071 | `plugins/atelier/templates/plan.md:16`, `plugins/atelier/templates/en/plan.md:16` | corrigé (b4d8c7f) |

- Informations :
  - `atelier status` ne donne le niveau de la tranche qu'à partir de la tranche 3, qui couvre aussi AC-5 et AC-6.
  - L'écart affiché par `check-plan` cite `atelier set-supervision`, livrée en tranche 4, et peut proposer `atelier set-tdd no`, refusée quand les tests sont figés (ADR 0072).
  - `check-plan` ne lit pas le statut de la spec : il écrirait `slice_supervision` dans une spec non signée. À surveiller en tranche 2, où ce champ vaudra « plan accepté ».
  - Depuis OD2, le texte qui suit la parenthèse d'un niveau n'est pas contrôlé : « full (raison) ou light » est lu `full`.
- Bilan de la revue : aucun bloquant ; RD1 corrigé, sans seconde revue (choix de l'utilisateur, deux lignes de texte).
- Validée par : utilisateur (supervision full : validée par l’utilisateur)

## Revue 1 : tranche 2 : 2026-12-28
- Commit revu : 78c8b4806c90d82f9fb3c1e213e087d8d06a462a
- Base : b4d8c7f7e8c37eee601970c640b2611c861012a2

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD2. `readStatus` rend un objet à une seule clé depuis OD4 | `plugins/atelier/lib/cli/next-step.mjs:140`, `plugins/atelier/lib/cli/autopilot.mjs:43` | corrigé (51dfb68) |

- Informations :
  - `workItem.needsPlan` vaut aussi `true` pour un brouillon et pour un chantier clos sans niveau écrit ; un futur lecteur devra regarder le statut d'abord, comme le bandeau.
  - Un `slice_tdd` illisible est lu comme absent (phase `none`) ; seule la CLI écrit ce champ, et `check-plan` affiche l'écart.
  - Le type `BandWorkItem` ne sert que de documentation.
  - `lib/tdd.mjs` cite encore l'ADR 0063 et des skills décrivent un `SPIKE` hors du cycle : tranches 7 et 8.
- Bilan de la revue : aucun bloquant ; RD2 corrigé, sans seconde revue (choix de l'utilisateur, 7 lignes couvertes par des tests).
- Validée par : utilisateur (supervision full : validée par l’utilisateur)

## Revue 1 : tranche 3 : 2026-12-29
- Commit revu : 1bd1226d895a139b3afb018e2deda1c671118073
- Base : 51dfb6803fd146304c135ccb5662591d9f8aaa4c

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD3. `review-ids` dit « niveau de supervision inconnu » quand le plan n'est pas accepté | `plugins/atelier/lib/review-points-validation.mjs:234` | corrigé (a3f717c) |

- Informations :
  - `supervisionLabel` garde une exclusion des EPIC que seul un test figé de `band.test.mjs` exerce : à reconsidérer en tranche 5, avec OD9.
  - `next-step-supervision.test.mjs` et `review-sections.test.mjs` importent deux fois `./helpers.mjs` : à fusionner à la réouverture de la tranche 5.
  - Le message d'un niveau illisible et `gapLine` écrivent la raison de `set-supervision` comme obligatoire, alors que la spec la dit facultative : à accorder en tranche 4.
  - Skills et pages du site encore à l'ancien fonctionnement : tranches 6 à 8.
  - `check-spec` et `sign` suivent encore l'ancienne règle : tranche 5 (AC-13, D9).
- Bilan de la revue : aucun bloquant ; RD3 corrigé, sans seconde revue (choix de l'utilisateur, une ligne de texte).
- Validée par : utilisateur (supervision full : validée par l’utilisateur)

## Revue 1 : tranche 4 : 2026-12-29
- Commit revu : a7847f51a111280fecf6adfacde02067f5375152
- Base : 5b5babbe5a575c7978c3f21ca296b27997c26d25

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD4. Après `set-tdd no`, le dossier reproche au plan de ne pas donner la raison | `plugins/atelier/lib/decisions-slices.mjs:117` | corrigé (d9f3284) |
| RD5. `set-tdd` et `set-supervision` ne disent pas quoi commiter | `plugins/atelier/lib/cli/supervision.mjs:37`, `plugins/atelier/lib/cli/tdd.mjs:240` | corrigé (d9f3284) |

- Informations :
  - `slices.test.mjs` importe `atelierRun` et `writeReview` sans les utiliser : tranche 5.
  - `write-tests` demande encore, après `set-tdd`, de corriger le plan et d'écrire l'entrée à la main ; `implementer` et `test-writer` ne citent pas `set-supervision` parmi les commandes interdites : tranche 7.
  - `site/reference/commandes.md` dit encore que `set-tdd` rend la tranche reprise : tranche 8.
  - `freeze-tests` garde `set-tdd no <raison>` : voulu, une tranche de code sans TDD donne sa raison (ADR 0071).
- Bilan de la revue : aucun bloquant ; RD4 et RD5 corrigés, sans seconde revue (choix de l'utilisateur, textes affichés).
- Validée par : utilisateur (supervision full : validée par l’utilisateur)

## Revue 1 : tranche 5 : 2026-12-30
- Commit revu : c6bd704832399222b00f1c31ffa39bfb9fe3ca89
- Base : d9f3284f850bd10ecb87b5d55f6d3acf7a77a2e4

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD6. `record` garde un paramètre `file` qui ne varie plus | `plugins/atelier/lib/decisions-slices.mjs:84` | corrigé (2fe00c8) |
| RD7. Des restes de l'ancien format ne se nettoient qu'en rouvrant les tests | `plugins/atelier/lib/write-guard.mjs:23`, `plugins/atelier/test/` | corrigé (513897e, 2fe00c8) |

- Informations :
  - Sur les specs du dépôt, seules `tdd` et `supervision` sont inconnues ; `status` les signale sur 7 EPIC ouverts et sur ce chantier, sans effet sur la prochaine étape.
  - La page des mises à jour ne donne pas encore la marche à suivre pour retirer une clé, et `site/reference/commandes.md` ne cite ni `--recommended-effort` ni le niveau souhaité : tranche 8.
  - `/atelier:new` fait encore écrire `supervision` dans la spec, que `sign` refuse désormais : tranche 6.
- Bilan de la revue : aucun bloquant ; RD6 et RD7 corrigés, sans seconde revue (choix de l'utilisateur). Tests rouverts pour RD7, relus et regelés ; nouveau passage de surapprentissage sans point.
- Validée par : utilisateur (supervision full : validée par l’utilisateur)

## Revue 1 : tranche 6 : 2026-12-30
- Commit revu : 56e908b4278fadd96d1d4196fed4c1e1adfec47f
- Base : 524b62e83b3cefdc0bf543ad9b99b2f50e82c559

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD8. Après la relance à l'effort normal, une remarque fait repasser le planner à l'effort faible | `plugins/atelier/skills/plan/SKILL.md` | corrigé (ebc5395) |
| RD9. En `minimal`, la consigne sur ce qu'il faut demander oublie un cas et reste ambiguë | `plugins/atelier/skills/plan/SKILL.md` | corrigé (ebc5395) |
| RD10. À une reconception, les tranches déjà acceptées comptent comme des écarts | `plugins/atelier/skills/plan/SKILL.md`, `site/cycle/conception.md` | corrigé (ebc5395) |
| RD11. La page de la signature se contredit sur les champs réservés | `site/cycle/signature.md` | corrigé (ebc5395) |
| RD12. Deux renvois imprécis dans la skill `plan` | `plugins/atelier/skills/plan/SKILL.md` | corrigé (ebc5395) |

- Informations :
  - Un effort venu de l'argument ou du réglage de l'utilisateur rend la relance « à l'effort normal » identique : cas rare, laissé.
  - `site/cycle/correction.md` garde l'objectif « moins de cinq minutes de surcoût », à vérifier sur le premier `FIX` mené avec un plan.
  - `site/agent/modes.md` ne cite pas l'effort faible du changement microscopique : tranche 7.
- Bilan de la revue : aucun bloquant ; RD8 à RD12 corrigés, sans seconde revue (choix de l'utilisateur, quelques phrases).
- Validée par : utilisateur (supervision full : validée par l’utilisateur)

## Revue 1 : tranche 7 : 2026-12-30
- Commit revu : 5d42ec2348fc6bf0ef3f0dd3478aa83cf18fd15f
- Base : 6a84ce8b0e19573f4213b774e388d290e69482dc

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD13. Phrase cassée dans les contrôles de clôture | `site/cycle/cloture.md` | corrigé (2f4b0b0) |
| RD14. Trois passages du site gardent l'ancienne règle | `site/cycle/tests.md`, `site/agent/autopilot.md`, `site/cycle/revue.md` | corrigé (2f4b0b0) |
| RD15. `build` laisse l'IA trancher en `minimal` un écart réservé à l'utilisateur | `plugins/atelier/skills/build/SKILL.md` | corrigé (2f4b0b0) |
| RD16. Après un amendement, le plan se met à jour trop tard | `plugins/atelier/skills/amend/SKILL.md`, `site/cycle/amendement.md` | corrigé (2f4b0b0) |
| RD17. `set-tdd no` : raison présentée comme facultative, suite absente | `plugins/atelier/skills/write-tests/SKILL.md` | corrigé (2f4b0b0) |
| RD18. Après une urgence, le plan et la revue sont oubliés | `plugins/atelier/skills/off/SKILL.md`, `site/cycle/debrayage.md`, `plugins/atelier/lib/cli/next-step.mjs` | corrigé (2f4b0b0) |
| RD19. La revue d'un `SPIKE` n'est pas demandée au relecteur | `plugins/atelier/skills/build/SKILL.md`, `plugins/atelier/skills/review/SKILL.md` | corrigé (2f4b0b0) |
| RD20. Une tranche unique sans livrable de code n'est jamais proposée à la revue | `plugins/atelier/skills/build/SKILL.md` | corrigé (2f4b0b0) |

- Informations :
  - `build` et `review` donnent deux fois la règle d'accord sur la supervision (en-tête et « Écart au plan ») : laissé.
  - `amend` ne cite que `id` et `type` parmi les champs figés ; la garde fige aussi `language` et `integration_branch`.
  - Pages encore à l'ancienne règle, pour la tranche 8 : `fondations/supervision.md`, `reference/commandes.md`, `reference/limites.md`, `reference/glossaire.md`.
- Bilan de la revue : aucun bloquant ; RD13 à RD20 corrigés, sans seconde revue (choix de l'utilisateur, quelques phrases).
- Validée par : utilisateur (supervision full : validée par l’utilisateur)

## Revue 1 : tranche 8 : 2026-12-30
- Commit revu : 5275c4de84144218522dca395a04a902ff127d19
- Base : 05319c07edba3ddbdc8b1953b03ec4b4bdf3c100

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD21. La page promet une erreur pour tout niveau invalide, mais un argument mal écrit de `/atelier:plan` est ignoré avec un avertissement | `site/fondations/supervision.md` | corrigé (4a3bb27) |

- Informations :
  - Marche à suivre vers la 0.50 éprouvée par le relecteur : tests figés, revue du chantier en cours ou enregistrée, `EPIC` avec et sans plan, `TEC` sans plan, copies de FEAT-140 et FEAT-143.
  - Commentaire périmé dans `plugins/atelier/lib/agent-settings.mjs` (« the slice of a SPIKE for build ») : à reprendre à la revue du chantier.
  - EPIC-68 : AC-7 et « Coût en code » incomplets, renvoi à l'ADR 0006 dépassé ; laissés.
- Bilan de la revue : aucun bloquant ; RD21 corrigé, sans seconde revue (choix de l'utilisateur, une phrase).
- Validée par : utilisateur (supervision full : validée par l’utilisateur)

## Revue 1 : chantier : 2026-12-30
- Commit revu : c22c43843d6ea998aa28a4ad956079146f48e857
- Base : 40d6529323686db6e39d248957c7e1b94d579f13

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD22. La correction de RD21 coupe la règle sur la valeur invalide | `site/fondations/supervision.md` | corrigé (c2e7c21) |
| RD23. Commentaire périmé sur la tranche d'un `SPIKE` passée à `build` | `plugins/atelier/lib/agent-settings.mjs` | corrigé (c2e7c21) |
| RD24. Le commit `bd552f6` (amendement d'EPIC-68) ne suit pas la convention | | exception acceptée (utilisateur : l'AC-22 demande cet amendement ; la limite de `check-commits` est une suite) |
| RD25. La section « Process » ignore le plan obligatoire | `plugins/atelier/templates/process.md`, `plugins/atelier/templates/en/process.md`, `CLAUDE.md` | corrigé (c2e7c21) |

- Informations :
  - Parcours éprouvé de bout en bout avec la CLI de la branche (`FEAT` à deux tranches, `FIX`, `SPIKE`), sauf la fin de la clôture.
  - La clôture se lance avec `minor` : la rupture demande une version mineure, `version.onClose` vaut `patch`.
- Bilan de la revue : aucun bloquant ; `main` est ensuite fusionné dans la branche (décision de l'utilisateur), une revue 2 porte sur les corrections et la fusion.

## Revue 2 : chantier : 2026-12-31
- Commit revu : a369ced4512e302f45c15d79a7da09f92967a986
- Base : 9bd82da9aee43e0993f977ff4e108f4fe01465ca
- Corrections depuis la revue 1 : c2e7c21 (RD22, RD23, RD25), fusions de `main` 3cca75e (0.56.0) et a369ced (0.57.0)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB1. Le modèle de la vue d'ensemble change de sens sans nouvelle `schemaVersion` (ADR 0024) | `plugins/atelier/lib/overview.mjs`, `plugins/atelier/types/overview.d.ts`, `site/reference/mises-a-jour.md` | corrigé (be4e5ff) |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD26. Les limites du site gardent l'ancienne définition d'un chantier commencé | `site/reference/limites.md` | corrigé (be4e5ff) |

- Informations :
  - Aucune règle de `main` ni du chantier perdue dans les deux fusions.
  - `plugins/atelier/test/helpers-overview.mjs` décrit `FEAT-21` « signed without plan » alors que son en-tête porte un plan accepté ; aucun test n'en dépend.
- Bilan de la revue : un bloquant et une correction de forme, corrigés, sans troisième revue (un numéro de version et des phrases).

## Revue 3 : chantier : 2026-12-31
- Commit revu : 22630ede57098b5d9f0525bff81a3682d18e7a15
- Base : f36a028a4369d270b24701720b08844f690dbc2c
- Corrections depuis la revue 2 : be4e5ff (RB1, RD26), fusion de `main` 144668e (0.58.0)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - Dans `plugins/atelier/test/overview-companion.test.mjs`, le test de FEAT-146 AC-1 part de `worldToPlan()` alors que `world()` suffit ; sans effet.
- Bilan de la revue : aucun point ; RB1 et RD26 bien corrigés, rien de perdu dans la fusion.
- Validée par : utilisateur (revue du chantier : validée par l’utilisateur)
