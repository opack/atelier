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

## Revue 1 : tranche 3 : 2026-12-06
- Commit revu : 02c0dd5
- Base : 66d2d9a (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD3. `actions/checkout@v4` et `actions/setup-node@v4` visent Node 20 (annotation de dépréciation sur chaque job) | `.github/workflows/tests.yml:22-23` | corrigé (0ab35b8) : `@v5` ; écart au plan consigné dans `decisions.md` |
| RD4. L'entrée de `decisions.md` sur le shell de la matrice donne un mécanisme faux (npm lance les scripts par `cmd.exe` sous Windows) ; `shell: bash` redondant sur l'agrégateur Ubuntu | `docs/work-items/TEC-72-suite-tests-portable/decisions.md:38-41`, `.github/workflows/tests.yml:35` | corrigé (0ab35b8) : `shell: bash` retiré ; entrée de `decisions.md` réécrite |
| RD5. Pas de `concurrency` : un nouveau push n'annule pas les runs précédents | `.github/workflows/tests.yml:1-10` | exception acceptée (Opack) : hors spec, aucun échec réel, dépôt public (minutes gratuites) ; à rouvrir si la file Windows devient gênante |

- Bilan de la revue : AC-6 conforme ; `tests.yml` conforme à la spec ; jobs ubuntu verts sur la PR #61, jobs windows en cours.

## Revue 2 : tranche 3 : 2026-12-06
- Commit revu : 57ebbc3
- Base : 66d2d9a (slice_base)
- Corrections depuis la revue 1 : 0ab35b8 (RD3, RD4), 57ebbc3 (decisions.md)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD3 et RD4 vérifiés ; CI de la PR #61 verte sur 57ebbc3 (4 jobs `suite` et `tests`, aucune annotation de dépréciation) : AC-4 (partie workflow) et AC-6 conformes. Aucun échec révélé par la CI : la tranche 4 n'a rien à corriger.

## Revue 1 : tranche 4 : 2026-12-06
- Commit revu : ec62b6a
- Base : 57ebbc3 (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD6. Justification de `app_id` inexacte (tout job Actions `tests` satisfait le contrôle, y compris d'un workflow modifié par la PR) et rejet de `contexts` mal motivé | `docs/work-items/TEC-72-suite-tests-portable/decisions.md:67,69` | corrigé (a1cdb8b) : limite documentée, motif de `contexts` réécrit |
| RD7. Essai en échec (AC-4) et relecture (AC-5) pas décrits assez précisément pour être exécutés sans choix à la volée | `docs/work-items/TEC-72-suite-tests-portable/decisions.md:56-70` | corrigé (a1cdb8b) : procédure de fin écrite dans `decisions.md` (shell, branche, casse, PR, relevé, nettoyage, valeurs attendues) |
| RD8. La commande de retour arrière retire toute la protection classique, pas le seul contrôle (spec §6) | `docs/work-items/TEC-72-suite-tests-portable/decisions.md:68` | corrigé (a1cdb8b) : deux commandes consignées, à recopier au bilan |

- Bilan de la revue : corps du `PUT` conforme à la spec et à l'API, exécutable tel quel ; AC-7 conforme (0.21.0, `main` en 0.20.0) ; `claude plugin validate` vert.

## Revue 2 : tranche 4 : 2026-12-06
- Commit revu : d2e5c02
- Base : 57ebbc3 (slice_base)
- Corrections depuis la revue 1 : a1cdb8b (RD6, RD7, RD8), d2e5c02 (review.md)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD9. `gh pr close --delete-branch` lancé depuis la branche jetable bascule sur `main` (extraite dans un autre worktree), échoue et laisse la branche distante | `docs/work-items/TEC-72-suite-tests-portable/decisions.md:77` | corrigé (9576c70) : retour sur la branche du chantier avant `gh pr close` |
| RD10. Rien ne vérifie que `main` n'a pas bougé avant la pose (conflit de version : PR jetable `DIRTY`, essai inobservable) ; message du commit cassé non fixé | `docs/work-items/TEC-72-suite-tests-portable/decisions.md:74-76` | corrigé (9576c70) : contrôle `merge-base --is-ancestor` avant la pose, arrêt sur tout état autre que `BLOCKED` + `FAILURE`, message fixé |

- Bilan de la revue : RD6, RD7, RD8 vérifiés ; AC-7 conforme ; procédure de fin conforme à SD20.

## Revue 3 : tranche 4 : 2026-12-06
- Commit revu : e7acbcb
- Base : 57ebbc3 (slice_base)
- Corrections depuis la revue 2 : 9576c70 (RD9, RD10), e7acbcb (review.md)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD11. « refaire `npm run version:minor` » après intégration de `main` monte une version déjà montée (0.22.0) | `docs/work-items/TEC-72-suite-tests-portable/decisions.md:74` | corrigé (54ed7d1) : version de `main` remise avant la montée |
| RD12. Un arrêt au relevé laisse la PR jetable ouverte, sa branche et la protection, sans suite indiquée | `docs/work-items/TEC-72-suite-tests-portable/decisions.md:76` | corrigé (54ed7d1) : nettoyage puis arrêt, suite décidée avec l'utilisateur |
| RD13. La relecture n'attend pas que `tests` apparaisse : une lecture trop tôt arrête à tort | `docs/work-items/TEC-72-suite-tests-portable/decisions.md:76` | corrigé (54ed7d1) : relu tant que `tests` n'y figure pas |

- Bilan de la revue : RD9 et RD10 vérifiés ; `origin/main` (301acef) toujours ancêtre de HEAD. Idée retenue sans identifiant : modification et commit de la casse dans le même appel bash (ajoutée à l'étape 2).

## Revue 4 : tranche 4 : 2026-12-06
- Commit revu : 3bf5b23
- Base : 57ebbc3 (slice_base)
- Corrections depuis la revue 3 : 54ed7d1 (RD11, RD12, RD13), 3bf5b23 (review.md)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD14. L'attente du relevé (tant que `tests` n'apparaît pas) ne finit jamais sur une PR `DIRTY`, qui ne lance aucune CI | `docs/work-items/TEC-72-suite-tests-portable/decisions.md:76` | corrigé (356fec1) : `DIRTY` arrête tout de suite |

- Bilan de la revue : RD11, RD12, RD13 vérifiés. Idée retenue sans identifiant : `git add` et `git commit --no-edit` pour conclure la fusion à l'étape 1 (ajoutés).

## Revue 5 : tranche 4 : 2026-12-06
- Commit revu : b52f1da
- Base : 57ebbc3 (slice_base)
- Corrections depuis la revue 4 : 356fec1 (RD14), ca1ef29 et b52f1da (review.md)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD14 vérifié ; procédure de fin exécutable telle quelle ; AC-7 conforme, AC-4 et AC-5 à exécuter selon la procédure de `decisions.md`. Idées non retenues : préciser l'étape 1 quand la fusion réussit sans conflit ou en laisse d'autres (échecs visibles, état juste).

## Revue 1 : chantier : 2026-12-06
- Commit revu : da0884a
- Base : 301acef (merge-base avec main)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD15. L'AC-10 d'EPIC-55, porté par ce seul lot, exige l'ADR 0002 « mis à jour », que TEC-72 a écarté sans amender l'EPIC | `docs/work-items/EPIC-55-garder-tests-du-plugin/spec.md:58` | spec amendée (13359a6) : AC-10 d'EPIC-55 sans l'ADR 0002, lot 1 du plan aligné (sans ADR 0002 ni `templateDir`), renvoi dans `decisions.md` ; décidé par Opack |
| RD16. Ni `CLAUDE.md` ni le README ne mentionnent la CI de tests ni le contrôle `tests` obligatoire pour fusionner sur `main` | `CLAUDE.md:12-16` | corrigé (6e36372) |
| RD17. L'identifiant du chantier dans le préfixe du dossier temporaire (`atelier-tec72-`) de `helpers.test.mjs`, hors de l'exception RD2 | `plugins/atelier/test/helpers.test.mjs:9` | exception acceptée (Opack) : même motif que RD2, cosmétique ; renommer un seul des deux fichiers créerait une incohérence |

- Bilan de la revue : AC couverts (AC-4 en échec et AC-5 à exécuter selon la procédure de `decisions.md`) ; `npm test` vert (1076 tests) ; aucune régression. Idée non retenue : retirer de `plan.md` les mentions périmées (`actions/*@v4`, « sous réserve de l'amendement »), sans effet.

## Revue 2 : chantier : 2026-12-06
- Commit revu : 738876d
- Base : 301acef (merge-base avec main)
- Corrections depuis la revue 1 : 6e36372 (RD16), 13359a6 (RD15, amendement d'EPIC-55), 738876d (review.md, decisions.md)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD18. Commit 13359a6 (`docs(work-items): [EPIC-55] amend spec`) signalé par `check-commits` : identifiant du parent au lieu du chantier de la branche | commit 13359a6 | exception acceptée (Opack) : amendement d'EPIC-55 fait depuis la branche de l'enfant pour RD15, l'identifiant décrit ce que le commit modifie ; le réécrire demanderait un rebase et un force-push pour un sujet faux |
| RD19. La ligne CI de `CLAUDE.md` et du README ne cite que les PR vers `main`, pas celles vers `epic/**` ni les push sur `main` | `CLAUDE.md:13` | corrigé (cb00e21) |

- Bilan de la revue : RD15 et RD16 vérifiés, aucune régression (seuls des fichiers Markdown changent). Idée retenue pour les suites du bilan : `check-commits` accepterait l'identifiant du parent (`rel_parent`) pour un commit qui ne touche que le dossier de ce parent.

## Revue 3 : chantier : 2026-12-06
- Commit revu : d21b27f
- Base : 301acef (merge-base avec main)
- Corrections depuis la revue 2 : cb00e21 (RD19), d21b27f (review.md)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD20. Avec la correction de RD19, la ligne CI fait croire que le job `tests` est obligatoire aussi pour fusionner sur `epic/**` | `CLAUDE.md:13` | corrigé (ec6e926) |

- Bilan de la revue : RD19 vérifié ; seuls des fichiers Markdown changent ; 13359a6 couvert par RD18.

## Revue 4 : chantier : 2026-12-06
- Commit revu : a7b7541
- Base : 301acef (merge-base avec main)
- Corrections depuis la revue 3 : ec6e926 (RD20), a7b7541 (review.md)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD20 vérifié, sans régression sur RD19 ; seuls des fichiers Markdown changent ; 13359a6 couvert par RD18.
