# Revue : FEAT-74 Niveau de supervision

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors. -->

## Revue 1 : tranche 1 : 2026-12-06
- Commit revu : d33623e
- Base : 301acef

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Le test « enfant d'EPIC » ne distingue pas l'héritage de son absence (l'EPIC parent ne déclare pas de niveau) | plugins/atelier/test/spec-supervision.test.mjs:145 | test ajouté (c5c249a), reporté de la tranche 2 : l'EPIC déclare `full`, l'enfant prend le niveau du projet |
| RD2. Le message de configuration nomme un chemin absolu, hors de la convention `shownSpecPath` ; `lib/spec.mjs` importe `companion.mjs` pour une jointure | plugins/atelier/lib/spec.mjs:152 | reporté (tranche 2) : libellé fourni par la CLI, là où le texte s'affiche |
| RD3. Problèmes de spec et de configuration réunis en une seule puce de `check-spec` / `sign`, avec un conseil trompeur | plugins/atelier/lib/spec.mjs:152 | corrigé (a9ef58d), reporté de la tranche 2 : deux puces séparées, `sign` refuse par « Configuration invalide » |
| RD4. `sign` calcule un libellé de configuration inutilisé | plugins/atelier/lib/cli/spec.mjs:74 | reporté (tranche 2) : avec RD2, même ligne |

- Bilan de la revue : aucun bloquant ; les quatre points touchent les messages et les tests que la tranche 2 reprend, reportés avec OD1 et OD2 (decisions.md).

## Revue 1 : tranche 2 : 2026-12-06
- Commit revu : 0c49886
- Base : d33623e

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD2 (repris). `lib/spec.mjs` importe encore `companion.mjs` pour un libellé par défaut que seuls les tests atteignent | plugins/atelier/lib/spec.mjs:148 | corrigé (d83ca5d) : valeur par défaut et import retirés |
| RD4 (repris). `sign` calcule encore un libellé de configuration inutilisé, et pas le bon | plugins/atelier/lib/cli/spec.mjs:80 | corrigé (d83ca5d) : `resolveSupervision(data, config)` sans libellé |
| RD5. `checkSpec` reçoit un paramètre `configLabel` que personne ne passe | plugins/atelier/lib/spec.mjs:200 | corrigé (d83ca5d) : paramètre retiré |
| RD6. Une entrée de `decisions.md` décrit encore le libellé abandonné | docs/work-items/FEAT-74-niveau-supervision/decisions.md:46 | corrigé (8d69829) : l'entrée renvoie à OD6 |
| RD7. Le test des templates (AC-8) est rangé dans le `describe` « supervision problems reported apart » | plugins/atelier/test/spec-supervision.test.mjs:185 | exception acceptée (utilisateur, 2026-12-06) : rouvrir le gel pour un simple rangement est disproportionné ; à déplacer à la prochaine réouverture des tests de ce fichier |

- Points de la tranche 1 : RD1 et RD3 réglés (traitement dans la revue 1 de la tranche 1), RD2 et RD4 repris ci-dessus.
- Bilan de la revue : aucun bloquant ; quatre corrections d'une ligne, une exception de rangement.

## Revue 2 : tranche 2 : 2026-12-06
- Commit revu : dce2913
- Base : d33623e
- Corrections depuis la revue 1 : d83ca5d, 8d69829

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD8. `checkSpec` n'a plus de libellé de fichier : une configuration invalide y donnerait « dans undefined » | plugins/atelier/lib/spec.mjs:199 | exception acceptée (utilisateur, 2026-12-06) : `checkSpec` ne sert qu'aux tests, sans configuration invalide ; rendre le libellé obligatoire toucherait des tests figés |

- Idée (non retenue) : le commentaire de `configFileLabel` (plugins/atelier/lib/cli/spec.mjs:91) ne cite que `status`, alors que `check-spec` et `sign` l'utilisent aussi.
- Bilan de la revue : RD2, RD4, RD5, RD6 réglés ; aucun bloquant.

## Revue 1 : tranche 3 : 2026-12-07
- Commit revu : 890d046
- Base : e983ada

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD9. La description des paramètres reste sur `nextStep(...args)`, qui n'a plus de signature | plugins/atelier/lib/next-step.mjs:35 | corrigé (d50de7d) : `nextAction` sous le bloc des paramètres, `nextStep` en renvoi |
| RD10. `STEP_COMMANDS` est exporté sans importeur | plugins/atelier/lib/next-step.mjs:15 | corrigé (bbe70e4) : `export` retiré |
| RD11. `companionProblemStep()` est appelé deux fois pour un seul objet | plugins/atelier/lib/cli/next-step.mjs:71 | corrigé (3ed60d3) : calculé une fois |
| RD12. Un projet non initialisé (`{ installed: false }`) n'expose ni `nextStep` ni `nextCommand` | plugins/atelier/lib/cli/next-step.mjs:109 | reporté (EPIC-68, lot 3 autopilot) : hors AC-6 ; le lot qui consomme `nextCommand` décide s'il traite `installed: false` lui-même ou si `status` y rend `/atelier:init` |

- Bilan de la revue : aucun bloquant ; trois corrections de lisibilité, un cas renvoyé au lot 3.

## Revue 2 : tranche 3 : 2026-12-07
- Commit revu : 3ed60d3
- Base : e983ada
- Corrections depuis la revue 1 : bbe70e4, d50de7d, 3ed60d3

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD9, RD10, RD11 réglés, sans régression ; RD12 reste reporté au lot 3 d'EPIC-68.

## Revue 1 : tranche 4 : 2026-12-07
- Commit revu : 945e6b4
- Base : 3ed60d3

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD13. Le relecteur de tests ne peut pas savoir quels tests sont figés, alors que son classement en dépend | plugins/atelier/agents/test-reviewer.md:13 | corrigé (2f343d6) : le brief reçoit la liste des tests écrits ou modifiés depuis le dernier gel ; sa transmission par `write-tests` revient à la tranche 5 (voir `decisions.md`) |
| RD14. Le brief n'exclut pas les AC que la spec dit vérifiés hors test | plugins/atelier/agents/test-reviewer.md:22 | corrigé (2f343d6) |
| RD15. « Preuve ponctuelle » n'est pas défini pour l'agent | plugins/atelier/agents/test-reviewer.md:36 | corrigé (2f343d6) |

## Revue 2 : tranche 4 : 2026-12-07
- Commit revu : e8c3e3f
- Base : 3ed60d3
- Corrections depuis la revue 1 : 2f343d6, e8c3e3f

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD16. Un test figé modifié pendant une réouverture passe pour non figé dans le brief du relecteur de tests | plugins/atelier/agents/test-reviewer.md:13 | corrigé (dea7bcf) : seuls les tests écrits depuis le dernier gel sont non figés ; `plan.md` (tranche 5) et `decisions.md` mis à jour |

- Bilan de la revue : RD13, RD14, RD15 réglés, sans régression. Idée du relecteur retenue : la tranche 5 du plan cite désormais OD14 et la transmission de la liste.

## Revue 3 : tranche 4 : 2026-12-07
- Commit revu : c95c9cb
- Base : 3ed60d3
- Corrections depuis la revue 2 : dea7bcf, c95c9cb

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD17. Le deux-points du brief fait lire la liste des tests figés comme une définition limitée aux tests modifiés | plugins/atelier/agents/test-reviewer.md:13 | corrigé (8c5e212) : inclusion explicite (« y compris … et ceux des mêmes fichiers … ») |

- Bilan de la revue : RD16 réglé, brief, `plan.md` et `decisions.md` cohérents.

## Revue 4 : tranche 4 : 2026-12-07
- Commit revu : 509e0fb
- Base : 3ed60d3
- Corrections depuis la revue 3 : 8c5e212, 509e0fb

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD17 réglé, sans régression.

## Revue 1 : tranche 5 : 2026-12-07
- Commit revu : e46d113
- Base : 509e0fb

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB1. Le point de départ de la liste des tests nouveaux prend une réouverture déjà regelée | plugins/atelier/skills/write-tests/SKILL.md:104 | corrigé (e0adfb8) : seulement si aucune entrée « tests regelés » ne suit la dernière réouverture |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD18. La règle « quels tests sont figés » est recodée en prose dans la skill (ADR 0002) et omet ce que la CLI gère | plugins/atelier/skills/write-tests/SKILL.md:104 | reporté (suite du bilan : `workItem.testsStart` calculé par la CLI) ; palliatif (e0adfb8) : règle de base de review §2, `git diff` à la racine du code |
| RD19. « Correspond » non défini, liste vide non transmise, fichiers de test non délimités | plugins/atelier/skills/write-tests/SKILL.md:103 | corrigé (e0adfb8) |
| RD20. La question de signature propose de changer le défaut du projet, sans effet sur le chantier | plugins/atelier/skills/sign/SKILL.md:39 | corrigé (e0adfb8) |
| RD21. Les arrêts sur `supervision: null` ne donnent ni recommandation ni conséquence (AC-12) | plugins/atelier/skills/new/SKILL.md:54 | corrigé (e0adfb8) |
| RD22. L'étape « 7. Supervision » se confond avec les renvois « au §7 » | plugins/atelier/skills/new/SKILL.md:53 | corrigé (e0adfb8) |

## Revue 2 : tranche 5 : 2026-12-07
- Commit revu : b2ba38b
- Base : 509e0fb
- Corrections depuis la revue 1 : e0adfb8, b2ba38b

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD23. La recette git du point de départ résume mal la règle de base de review §2 et laisse `<fichiers de test>` indéfini | plugins/atelier/skills/write-tests/SKILL.md:104 | corrigé (8ba595a) : renvoi au §2 de `/atelier:review`, `git diff --name-only` filtré par `testPaths` |
| RD24. Le nouvel arrêt sur `baseBranch` nul ne donne ni remède, ni recommandation, ni conséquence (AC-12) | plugins/atelier/skills/write-tests/SKILL.md:104 | corrigé (8ba595a) |
| RD25. La définition par le nom compte comme nouveau un test figé renommé, et comme figé un test nouveau homonyme | plugins/atelier/skills/write-tests/SKILL.md:104 | corrigé (ea2abb8) : limite documentée dans `decisions.md`, versée dans la suite `workItem.testsStart` (RD18) |

- Bilan de la revue : RB1, RD19 à RD22 réglés ; palliatif de RD18 juste.

## Revue 3 : tranche 5 : 2026-12-07
- Commit revu : cf5f316
- Base : 509e0fb
- Corrections depuis la revue 2 : 8ba595a, ea2abb8

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD26. Les déclarations des fichiers de test non suivis se lisent dans un `git diff` qui ne les montre pas | plugins/atelier/skills/write-tests/SKILL.md:104 | corrigé (db705ec) : fichiers suivis lus dans le diff, non suivis en entier |
| RD27. `testPaths` « de la configuration » renvoie le plus souvent à une clé absente, sans dire de quel fichier | plugins/atelier/skills/write-tests/SKILL.md:104 | corrigé (db705ec) : `<atelierRoot>/.claude/atelier.json`, sinon fichiers de test repérés au §0 |
| RD28. Le résumé de la règle de base contredit le §2 de review pour la branche par défaut ; « il » de l'arrêt ambigu | plugins/atelier/skills/write-tests/SKILL.md:104 | corrigé (db705ec) : renvoi pur au §2, arrêt limité au cas du merge-base |

- Bilan de la revue : RD23, RD24, RD25 réglés. Idée retenue : puce découpée en sous-puces (db705ec).

## Revue 4 : tranche 5 : 2026-12-07
- Commit revu : ab0ebba
- Base : 509e0fb
- Corrections depuis la revue 3 : db705ec

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD29. La recette ne désactive pas la détection des renommages : un fichier de test renommé fait passer ses tests figés pour nouveaux | plugins/atelier/skills/write-tests/SKILL.md:107 | corrigé (dc89029) : `--no-renames` sur les deux `git diff`, comme `candidatesDiff` |

- Bilan de la revue : RD26, RD27, RD28 réglés. Idée retenue : exception de RD27 précisée dans `decisions.md`.

## Revue 5 : tranche 5 : 2026-12-07
- Commit revu : 06ba94b
- Base : 509e0fb
- Corrections depuis la revue 4 : dc89029, 06ba94b

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD29 réglé, sans régression.
- Idée non retenue : « vidé par une scission » serait plus exact en « supprimé par une scission » (sans effet sur la liste).

## Revue 1 : tranche 6 : 2026-12-07
- Commit revu : c08cdbe
- Base : 06ba94b

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD30. L'ADR 0019 et le site disent que le relecteur de tests ne reçoit pas les arguments de `write-tests`, alors qu'il reçoit la raison de la réouverture | docs/decisions/0019-la-supervision-se-regle-par-chantier-et-confie-la-relecture-des-tests-a-un-relecteur.md:41 | corrigé (662cc51, eaac2c9) : seul `--args` d'`agent-settings` est exclu ; ADR réaccepté |
| RD31. ADR 0019 commité « acceptée » sans la trace d'accord dans le même commit (ADR 0013) | docs/work-items/FEAT-74-niveau-supervision/decisions.md:106 | corrigé (eaac2c9) : réacceptation commitée avec l'ADR modifié, écart constaté dans `decisions.md` |
| RD32. Les exemples du bandeau et du pied n'ont pas le segment de supervision | site/reference/configuration.md:61 | corrigé (662cc51) |
| RD33. Deux pages disent encore que l'utilisateur relit toujours les tests | site/agent/responsabilites.md:13 | corrigé (662cc51) ; entrées du glossaire non retenues |
| RD34. La référence CLI ne mentionne pas la supervision pour `atelier sign` et `atelier check-spec` | site/reference/commandes.md:48 | corrigé (662cc51) |
| RD35. Imprécisions de la page supervision (spec valide avec configuration invalide, « Seul vous ») | site/fondations/supervision.md:45 | corrigé (662cc51) |

## Revue 2 : tranche 6 : 2026-12-07
- Commit revu : 388dfea
- Base : 06ba94b
- Corrections depuis la revue 1 : 662cc51, eaac2c9

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD36. Espace en trop avant un point, introduite par la correction de RD30 | site/cycle/tests.md:89 | corrigé (2e5cd97) |

- Bilan de la revue : RD30 à RD35 réglés, exacts par rapport au code, sans régression.
- Idée non retenue : eaac2c9 touche l'ADR 0019 sous le scope `docs(work-items)`, voulu pour garder l'ADR et la trace de son acceptation dans un même commit (ADR 0013).

## Revue 3 : tranche 6 : 2026-12-07
- Commit revu : 775d464
- Base : 06ba94b
- Corrections depuis la revue 2 : 2e5cd97

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD36 réglé, sans régression.

## Revue 1 : chantier : 2026-12-07
- Commit revu : b613afc
- Base : 301acef

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD37. Le cas « chantier sans spec » d'AC-4 et d'AC-5 n'est vérifié que sur le bandeau, avec un résumé fabriqué | plugins/atelier/test/next-step-supervision.test.mjs:102 |  écarté : un chantier actif a toujours un `spec.md` (FEAT-46 AC-6), le cas n'existe pas par la CLI ; « sans chantier actif » est couvert par AC-4 (décision de l'utilisateur) |
| RD38. Le message d'une valeur invalide conseille de vider le champ d'une spec signée, contraire à la spec et à l'ADR 0019 | plugins/atelier/lib/spec.mjs:98 |  corrigé (e2109bb) |
| RD39. Le test « est-ce un EPIC » recodé deux fois alors que `isEpicHeader` existe | plugins/atelier/lib/spec.mjs:120 |  corrigé (e2109bb) |
| RD40. Version du plugin non montée, branche en retard sur `main` | plugins/atelier/.claude-plugin/plugin.json:3 |  corrigé (3a27093, 23e28a9) : fusion de `main`, version 0.22.0 |
| RD41. Reports sans destination tracée hors du chantier (RD12, RD7, OD8 ; RD18 et RD25 vers TEC-95) | docs/work-items/FEAT-74-niveau-supervision/review.md:81 | reporté : suites du bilan (RD12 vers le lot 3 d'EPIC-68, RD18 et RD25 vers TEC-95, RD7 et OD8 soldés dans e2109bb) |
| RD42. Niveau par défaut `light` : le défaut doit être `full`, qui met le plus l'humain dans la boucle et ne change rien à la mise à jour (remarque de l'utilisateur) | plugins/atelier/lib/spec.mjs:86 | spec amendée (f378f48, 8534724) : défaut `full` dans FEAT-74 et EPIC-68 ; code, tests, ADR 0019 et site suivent |

- Information du reviewer : sans `supervision` dans `.claude/atelier.json`, les chantiers signés sans le champ seraient passés en `light` à la fusion ; RD42 rend ce cas sans objet.

## Revue 2 : chantier : 2026-12-08
- Commit revu : e0b500d
- Base : 3b112b2
- Corrections depuis la revue 1 : f378f48, 8534724, e2109bb, 4e6dfca, 16bdc83, 3a27093, 23e28a9

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB2. Amendement du défaut `full` incomplet : AC-3 et AC-13 de FEAT-74, AC-1 d'EPIC-68 disent encore `light` | docs/work-items/FEAT-74-niveau-supervision/spec.md:80 | spec amendée (83c3d56, a9112e4) |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD43. Le test d'AC-13 ne distingue plus le niveau du projet du défaut (cas « projet full ») | plugins/atelier/test/spec-supervision.test.mjs:131 | corrigé (8d01eff) |
| RD44. Le plan donne encore `DEFAULT_SUPERVISION = 'light'` | docs/work-items/FEAT-74-niveau-supervision/plan.md:4 | corrigé (a9112e4) |

- Bilan de la revue : RD37 (affirmation vérifiée dans le code), RD38, RD39, RD40, RD42, OD8 et RD7 réglés ; fusion de `main` sans conflit sémantique.
- Idées non retenues : l'assertion « une seule ligne contient “supervision” » du test OD8 cassera bruyamment si un libellé de `nextStep` contient ce mot ; `findWorkItemDirectory` prend le premier dossier au même préfixe (cas pathologique d'un chantier actif sans spec).

## Revue 3 : chantier : 2026-12-08
- Commit revu : 952ef65
- Base : 3b112b2
- Corrections depuis la revue 2 : 83c3d56, a9112e4, 8d01eff

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD45. AC-1 d'EPIC-68 : le cas « projet `full` » ne se distingue plus du défaut | docs/work-items/EPIC-68-supervision-autopilot/spec.md:55 | spec amendée (bee8427) : projet `minimal` et spec `light` |

- Bilan de la revue : RB2, RD43 et RD44 réglés ; plus aucune mention de `light` comme défaut.

## Revue 4 : chantier : 2026-12-08
- Commit revu : d928fde
- Base : 3b112b2
- Corrections depuis la revue 3 : bee8427

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD45 réglé, AC-1 d'EPIC-68 cohérent avec l'AC-1 de FEAT-74 et le code. À la revue d'ensemble d'EPIC-68, l'AC-1 global (spec `light` sur projet `minimal`) se vérifie par la règle générique « la spec l'emporte », testée par [FEAT-74 AC-1].
