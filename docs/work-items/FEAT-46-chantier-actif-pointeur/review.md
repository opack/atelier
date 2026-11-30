# Revue : FEAT-46 Chantier actif par pointeur

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (chantier, « Dette et suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors. -->

## Revue 1 : tranche 1 : 2026-11-30
- Commit revu : 4b3b5a3
- Base : 9908034

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Plus aucun test ne couvre la branche par défaut par `origin/HEAD` (ex-tests TEC-6) | `plugins/atelier/test/identifiers.test.mjs`, `lib/cli/identifiers.mjs` | test ajouté (f895ac1), reporté de la tranche 1 : test de `baseBranch` (`origin/HEAD → develop`, sans `origin/HEAD`) ajouté avec les tests de la tranche 2 |
| RD2. Tests REF-41 AC-4 (passe à vide) et FEAT-4 AC-6 (titre périmé) | `plugins/atelier/test/identifiers.test.mjs` | corrigé (f895ac1), reporté de la tranche 1 : pointeur ajouté et titre corrigé avec les tests de la tranche 2, amendement à l'appui |
| RD3. Pointeur en partie invalide : entrées valides gardées sans décision consignée, messages maladroits | `plugins/atelier/lib/pointer.mjs`, `lib/cli/pointer.mjs` | corrigé (cf326b6) : choix consigné dans decisions.md, messages « contient des entrées invalides, ignorées » et « illisible (lecture impossible) » |
| RD4. Test « est-ce un EPIC » en double | `plugins/atelier/lib/pointer.mjs` | corrigé (cf326b6) : `isEpicHeader` exporté par `integration.mjs` |
| RD5. Rangement de `pointer.test.mjs` (HEAD détachée étiquetée AC-5, bloc mal placé, titre imprécis) | `plugins/atelier/test/pointer.test.mjs` | corrigé (3145093), reporté de la tranche 1 : à la réouverture du fichier pour les tests de `use` |
| RD6. Imports en double, pointeur FEAT-12 fixé en dur dans `repositoryWith` | tests migrés | exception acceptée (Didier, 2026-11-30) : cosmétique, aucun résultat changé |

- Bilan de la revue : aucun bloquant ; 2 points corrigés, 3 reportés aux tranches 2 et 3, 1 exception. Note : `skills/new/SKILL.md` cite encore la source « branch », prévu en tranche 5 (AC-16).

## Revue 2 : tranche 1 : 2026-11-30
- Commit revu : cf326b6
- Base : 4b3b5a3
- Corrections depuis la revue 1 : cf326b6

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD7. Le message de la CLI dépend d'une chaîne recopiée depuis `parsePointer` | `plugins/atelier/lib/cli/pointer.mjs`, `lib/pointer.mjs` | corrigé (f76393f) : constante `INVALID_ENTRIES` exportée par `lib/pointer.mjs` |
| RD8. Titre du test AC-19 resté sur « contenu inattendu » | `plugins/atelier/test/pointer.test.mjs:229` | corrigé (f895ac1), reporté de la tranche 1 : renommé avec la réouverture des tests prévue pour RD2 |

- Bilan de la revue : RD3 et RD4 vérifiés ; RD7 corrigé, RD8 reporté. Hors portée : le même test « est-ce un EPIC » existe dans huit autres modules, antérieurs à FEAT-46 ; suite à inscrire au bilan (petit REF avec `isEpicHeader`).

## Revue 1 : tranche 2 : 2026-11-30
- Commit revu : e4da819
- Base : daa80d3

RD1, RD2 et RD8 de la revue de la tranche 1 vérifiés : traités par les tests rouverts (f895ac1).

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD9. En HEAD détachée, le message commun propose `/atelier:use` et `/atelier:new`, que `use` refuse | `plugins/atelier/lib/pointer.mjs` (`noActiveWorkItemMessage`) | corrigé (3145093, ef8dbae), reporté de la tranche 2 : variante « HEAD détachée : reviens sur une branche » et son test (garde, démarrage sans liste, couvre OD11), avec le refus de `use` en HEAD détachée |
| RD10. Prédicat « HEAD détachée » écrit deux fois | `plugins/atelier/lib/cli/next-step.mjs`, `lib/pointer.mjs` | corrigé (ef8dbae), reporté de la tranche 2 : prédicat pur partagé, réutilisé par la décision de `use` |

- Bilan de la revue : aucun bloquant ; 2 points reportés à la tranche 3, où `use` a besoin du même cas.

## Revue 1 : tranche 3 : 2026-11-30
- Commit revu : 0e00f9d
- Base : 07772e9

RD5, RD9, RD10 (revues précédentes) et OD12 vérifiés : traités dans cette tranche.

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD11. Une branche dont le nom contient `#` ne peut jamais être rattachée (le lecteur d'en-tête prend tout `#` pour un commentaire) | `plugins/atelier/lib/common.mjs` (`parseFrontMatter`) | corrigé (4a1fa30) : `#` n'ouvre un commentaire qu'en début de valeur ou après une espace, comme en YAML ; tests rouverts et regelés (ab12849) |
| RD12. La ligne « commite la spec » compare au disque, pas à la version commitée | `plugins/atelier/lib/cli/pointer-use.mjs` | corrigé (9d74b8d), reporté de la tranche 3 : la skill `/atelier:use` décide du commit d'après `git status` de la spec |

- Bilan de la revue : aucun bloquant ; RD11 corrigé, RD12 reporté à la tranche 5.

## Revue 2 : tranche 3 : 2026-11-30
- Commit revu : 4a1fa30
- Base : 0e00f9d
- Corrections depuis la revue 1 : 4a1fa30

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD11 vérifié ; aucune différence de lecture sur les 61 en-têtes du dépôt. Idée hors chantier : une valeur entre guillemets contenant ` #` reste coupée (`title: "Issue #12"`), YAML la garderait.

## Revue 1 : tranche 4 : 2026-11-30
- Commit revu : 62749d2
- Base : 4e911dc

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD13. Titres de tests FEAT-35 sur l'ancienne règle (report d'OD21 sans échéance) | `plugins/atelier/test/list-open.test.mjs`, `list-versions.test.mjs` | corrigé (cefe1b8) : titres et blocs renommés en termes de `branch:`, tests rouverts et regelés |
| RD14. Règle 1 sans test qui discrimine le nom de la branche courante | `plugins/atelier/test/list-versions.test.mjs` | test ajouté (cefe1b8) : sur `feat/FEAT-53-x`, la version de la branche déclarée l'emporte |
| RD15. Règle « nom distant sans le remote » écrite deux fois | `plugins/atelier/lib/list-versions.mjs`, `lib/pointer.mjs` | corrigé (24ae8b7) : `withoutRemote` dans `lib/common.mjs` |

- Bilan de la revue : aucun bloquant ; 3 points corrigés.

## Revue 2 : tranche 4 : 2026-11-30
- Commit revu : 24ae8b7
- Base : 62749d2
- Corrections depuis la revue 1 : cefe1b8, 24ae8b7

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD13, RD14 et RD15 vérifiés.

## Revue 1 : tranche 5 : 2026-11-30
- Commit revu : 9d74b8d
- Base : 4b2395a

RD12 (tranche 3) et OD23 (tranche 4) vérifiés : traités dans cette tranche.

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD16. `/atelier:use` : exception de la branche par défaut après les règles de push, « partira avec la prochaine fusion » faux | `plugins/atelier/skills/use/SKILL.md`, `README.md` | corrigé (801d1a9) |
| RD17. `/atelier:plan` : passage sur `epic/<ID>-<slug>` non dit avant `use` | `plugins/atelier/skills/plan/SKILL.md` | corrigé (801d1a9) |
| RD18. `/atelier:close` : origine de `<ID>` non dite | `plugins/atelier/skills/close/SKILL.md` | corrigé (801d1a9) |
| RD19. `/atelier:new` : chantier clos désigné proposé à « continuer », aucune recommandation pour rester sur la branche | `plugins/atelier/skills/new/SKILL.md` | corrigé (801d1a9) |
| RD20. Site : rattachement placé après la décision TDD | `site/cycle/intention.md` | corrigé (801d1a9) |
| RD21. Site : `pointer.json` et message de démarrage absents de la référence | `site/reference/configuration.md` | corrigé (801d1a9) |
| RD22. Commit « use branch » qui emporte d'autres modifications de la spec | `plugins/atelier/skills/use/SKILL.md` | corrigé (801d1a9) : la skill demande avant de commiter |
| RD23. Imprécisions du site (chantier clos pointé, migration, limites, renommage) | `site/fondations/chantier.md`, `site/reference/limites.md`, `skills/new/SKILL.md` | corrigé (801d1a9) |

- Bilan de la revue : aucun bloquant ; 8 points corrigés.

## Revue 2 : tranche 5 : 2026-11-30
- Commit revu : 801d1a9
- Base : 9d74b8d
- Corrections depuis la revue 1 : 801d1a9

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD24. « Nom court » de la branche par défaut ambigu (`origin/main` au lieu de `main`) | `plugins/atelier/skills/use/SKILL.md` | corrigé (85629cf) |
| RD25. Reste de l'ancienne puce et apostrophes dans limites.md, journal pas à jour | `site/reference/limites.md`, `decisions.md` | corrigé (85629cf) |
| RD26. Hook de démarrage incomplet dans la référence (HEAD détachée, entrées invalides) | `site/reference/configuration.md` | corrigé (85629cf) |

- Bilan de la revue : RD16 à RD23 vérifiés ; 3 points nouveaux corrigés (une ligne chacun, sans relance).

## Revue 1 : chantier : 2026-11-30
- Commit revu : 522ce58
- Base : 9908034

Tous les reports des tranches ont un traitement final vérifié. AC-1 à AC-15, AC-18 et AC-19 couverts par des tests étiquetés ; AC-16 et AC-17 vérifiés par la revue et le build.

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD27. `atelier use` sensible à la casse de l'identifiant, refus « absent » faux | `plugins/atelier/lib/cli/pointer-use.mjs` | corrigé (3db7347), test ajouté |
| RD28. Code sans appelant : `workItemIdFromText`, exports `DETACHED_HEAD` et `UNKNOWN_BRANCH` | `plugins/atelier/lib/identifiers.mjs`, `lib/pointer.mjs` | corrigé (3db7347) pour les exports ; `workItemIdFromText` reporté (« Dette et suites » du bilan, avec la scission de `test/helpers.mjs`) |
| RD29. `/atelier:close` sur une branche partagée : `baseBranch` relue après `set-status done` | `plugins/atelier/skills/close/SKILL.md` | corrigé (3db7347) : la `baseBranch` lue au §1 |
| RD30. Refus « clos » sans rappel des candidats de la branche | `plugins/atelier/lib/write-guard.mjs` | reporté (« Dette et suites » du bilan) : la spec fixe ce message |
| RD31. Textes encore sur l'ancienne règle ou imprécis (garde, site, README) | `lib/write-guard.mjs`, `site/fondations/chantier.md`, `site/reference/limites.md`, `README.md` | corrigé (3db7347) |
| RD32. Q1 à Q5 sans réponse consignée | `decisions.md` | corrigé (3db7347) |

- Bilan de la revue : aucun bloquant ; 5 points corrigés, 2 reportés au bilan.

## Revue 2 : chantier : 2026-11-30
- Commit revu : 3db7347
- Base : 522ce58
- Corrections depuis la revue 1 : 3db7347

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD33. Commentaire de `use` : « même règle que path et open » inexact (slug accepté) | `plugins/atelier/lib/cli/pointer-use.mjs` | corrigé (04c8be4) : commentaire exact |
| RD34. `[<ID>]` du commit `use branch` repris tel que tapé | `plugins/atelier/skills/use/SKILL.md` | corrigé (04c8be4) : forme affichée par `atelier use` |

- Bilan de la revue : RD27 à RD32 vérifiés ; 2 points d'une ligne corrigés sans relance.

## Revue 3 : chantier (bandeau, AC-20) : 2026-11-30
- Commit revu : e5e2fbe
- Base : 0b96381
- Périmètre : fusion de main (FEAT-44, b5a912e), amendement AC-20, bandeau, version 0.15.0

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD35. Message « sans chantier actif » cité avec une seule commande en code | `site/reference/configuration.md` | corrigé (81096a5) : les deux commandes en code (`<ID>` hors code casse le build du site) |
| RD36. Accord de l'amendement daté du 2026-12-01, entrée du 2026-11-30 | `spec.md`, `decisions.md` | écarté : les deux dates sont justes, l'une à l'heure UTC du dépôt, l'autre à l'heure de Paris (accord à 0 h 21) ; une entrée d'amendement ne se réécrit pas |

- Bilan de la revue : fusion correcte, rien de FEAT-46 perdu ; AC-20 sans surapprentissage ; 1 point corrigé, 1 écarté.
