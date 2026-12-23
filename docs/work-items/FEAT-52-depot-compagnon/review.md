# Revue : FEAT-52 Dépôt compagnon

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors. -->

## Revue 1 : tranche 1 : 2026-12-02
- Commit revu : 07737fb
- Base : 9908034

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB1. Compagnon dans le dépôt du client accepté quand Claude est lancé dans un sous-dossier | `plugins/atelier/lib/cli/companion.mjs:73` | corrigé (6938d08) : zone interdite = racine git ; test 2cc5a24 |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Secret dans la clé par préfixe de transport `xxx::` ou `/` dans l'identifiant | `plugins/atelier/lib/companion.mjs:36` | corrigé (6938d08) : `null` dès qu'il reste `@` ou `:` dans le chemin ; test 2cc5a24 |
| RD2. Chemin canonique écrit dans le registre, tests figés en échec sur macOS | `plugins/atelier/lib/cli/companion.mjs:81` | corrigé (6938d08) : chemin tel que donné, rendu absolu ; canonisation réservée aux comparaisons ; test 2cc5a24 |
| RD3. Garde-fous OB1, OD3, OD4 (et RB1, RD1) sans test | `plugins/atelier/test/companion.test.mjs` | test ajouté (2cc5a24) |

- Bilan de la revue : tout corrigé avec l'accord de Didier. Points de l'overfit-checker de la tranche : OB1, OD1, OD3, OD4 corrigés (5267f86) ; OD2 (`insteadOf` non appliqué) non corrigé, limite à documenter en tranche 11 (decisions.md).
- Idées non retenues : retirer `?…`/`#…` de la clé, écriture atomique du registre, avertir quand le compagnon n'existe pas, refuser un compagnon dans l'arbre principal d'un worktree.

## Revue 2 : tranche 1 : 2026-12-02
- Commit revu : 6c1c301
- Base : 9908034
- Corrections depuis la revue 1 : 9d34496, 2cc5a24, 31db2be, 6938d08, 6c1c301

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD2 (repris). Chemin relatif enregistré sous sa forme canonique sur macOS (`process.cwd()` physique) | `plugins/atelier/lib/cli/companion.mjs:85` | corrigé (b1d70ff) : chemin relatif résolu depuis la racine logique du projet |
| RD4. `canonicalPath` lève une erreur brute de Node, hors du message de `register` | `plugins/atelier/lib/cli/companion.mjs:50` | corrigé (b1d70ff) : message en français, commentaire qui dit que la fonction lève |
| RD5. Finitions : commentaire de `remoteKey` limité à l'hôte, double import de `node:fs` dans les tests | `plugins/atelier/lib/companion.mjs:43`, `plugins/atelier/test/companion.test.mjs:3` | corrigé (b1d70ff) pour le commentaire ; import à fusionner à la prochaine réouverture des tests, accord de Didier |

- Bilan de la revue : RB1, RD1, RD3 confirmés réglés ; RD2 repris, RD4, RD5 corrigés avec l'accord de Didier. Idée retenue (Didier) : le message de refus affiche la racine git telle que git la donne (b1d70ff).

## Revue 3 : tranche 1 : 2026-12-02
- Commit revu : ca3b191
- Base : 9908034
- Corrections depuis la revue 2 : b1d70ff, ca3b191

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD6. Résolution logique d'un chemin relatif (RD2) et message de RD4 sans test | `plugins/atelier/lib/cli/companion.mjs:89` | test ajouté (5ea7b70), reporté de la tranche 2 : chemin relatif sous un projet atteint par un lien et message d'un chemin irrésoluble testés, import en double fusionné (RD5) |
| RD7. Message d'erreur qui cite le compagnon quand c'est la racine du projet qui échoue | `plugins/atelier/lib/cli/companion.mjs:97` | exception acceptée (Didier, 2026-12-02) : le message de Node nomme déjà le vrai chemin, cas rare (droits refusés), rien n'est écrit |

- Bilan de la revue : RD2, RD4, RD5 confirmés réglés ; revue de la tranche 1 validée par Didier.

## Revue 1 : tranche 2 : 2026-12-02
- Commit revu : 5d19205
- Base : ca3b191

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD8. Racine du code = sous-dossier quand Claude est lancé dans un sous-dossier du dépôt du client | `plugins/atelier/lib/cli/companion-roots.mjs:82` | corrigé (edef527) : motif qui demande de lancer Claude à la racine du dépôt, testé (0b91f2d) |
| RD9. Compagnon égal au projet, contenu ou contenant vérifié seulement à l'enregistrement | `plugins/atelier/lib/companion.mjs:106` | corrigé (edef527) : refus à la résolution, `isWithin` partagé avec `register`, testé (0b91f2d) |
| RD10. `status --band` lit remotes et registre en mode projet sans s'en servir | `plugins/atelier/lib/cli/next-step.mjs:79` | corrigé (edef527) : lecture réservée à `--json` |
| RD11. Test étiqueté AC-4 (tranche 5) écrit en tranche 2 | `plugins/atelier/test/next-step-companion.test.mjs:38` | corrigé (447f391) : le plan de la tranche 5 dit de tester le démarrage de session, test inchangé |
| RD12. Tests de `next-id` et `reserves-id` dans le fichier de la résolution des racines | `plugins/atelier/test/companion-roots.test.mjs:212` | corrigé (8d77b6d), reporté de la tranche 2 : tests de `reserves-id` déplacés dans `conventions-companion.test.mjs` ; ceux de `next-id` restent, la résolution des racines étant leur domaine |
| RD13. Finitions : commentaire faux, expressions recopiées, variable mal nommée, `catch` défensif, double import, alias sans test, ligne vide | `plugins/atelier/lib/companion.mjs:2` | corrigé (edef527) pour le code ; tests (0b91f2d) pour le double import, le test des alias et la ligne vide |

- Bilan de la revue : RD6 (tranche 1) confirmé réglé ; corrections et réouverture des tests avec l'accord de Didier.

## Revue 2 : tranche 2 : 2026-12-02
- Commit revu : 112f2f4
- Base : ca3b191
- Corrections depuis la revue 1 : 6100a28, 0b91f2d, 755d0ee, 447f391, edef527, 112f2f4

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD14. Compagnon égal au projet : motif « lance /atelier:init », cas « égal » du test qui passait pour une autre raison | `plugins/atelier/lib/companion.mjs:142` | corrigé (290f9dc) : refus des racines imbriquées avant les autres motifs, assertion ajoutée (ea41a4c) |
| RD15. Commentaire du `catch` de `resolveRoots` devenu faux, choix de RD8 non consigné | `plugins/atelier/lib/cli/companion-roots.mjs:126` | corrigé (290f9dc) : commentaire reformulé, entrée ajoutée à `decisions.md` |

- Bilan de la revue : RD8, RD9, RD10, RD11, RD13 confirmés réglés ; RD12 reporté en tranche 6 ; RD14, RD15 corrigés avec l'accord de Didier.

## Revue 3 : tranche 2 : 2026-12-02
- Commit revu : ee4f8aa
- Base : ca3b191
- Corrections depuis la revue 2 : 8b3acf4, ea41a4c, 3cd2ffa, 290f9dc, ee4f8aa

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD14, RD15 confirmés réglés, sans nouveau point.

## Revue 1 : tranche 3 : 2026-12-02
- Commit revu : f59c075
- Base : fc5bd3b

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD16. Motif « lance /atelier:init » pour un compagnon sans configuration, que la garde interdit d'écrire (OB3) | `plugins/atelier/lib/companion.mjs:159` | corrigé (eb3a240) : motif qui dit de créer le fichier ou de retirer l'entrée ; tranche 9 notée dans le plan et `decisions.md` (acb625f) |
| RD17. `repositoryRoot` en double de `repositoryRoots`, `catch` qui avale d'autres erreurs que « hors de git » | `plugins/atelier/lib/cli/write-guard.mjs:103` | corrigé (eb3a240) |
| RD18. Finitions : commentaires périmés, `stateFileReason` exporté sans usage, `configName` recopié, `candidates` ambigu | `plugins/atelier/lib/write-guard.mjs:86` | corrigé (eb3a240) : `configFile` dans `lib/companion.mjs`, `companionPaths` |

- Bilan de la revue : aucun contournement de la garde trouvé ; RD16 à RD18 corrigés avec l'accord de Didier, sans réouverture des tests.

## Revue 2 : tranche 3 : 2026-12-02
- Commit revu : 4100c79
- Base : fc5bd3b
- Corrections depuis la revue 1 : eb3a240, acb625f, 4100c79

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD19. `configFile` importé par un ré-export de `cli/companion-roots.mjs` en plus de son module | `plugins/atelier/lib/cli/companion-roots.mjs:15` | corrigé (02535a6) |

- Bilan de la revue : RD16, RD17, RD18 confirmés réglés ; RD19 corrigé avec l'accord de Didier.

## Revue 3 : tranche 3 : 2026-12-02
- Commit revu : 3274d5c
- Base : fc5bd3b
- Corrections depuis la revue 2 : 02535a6, 3274d5c

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD19 confirmé réglé, sans nouveau point ; revue de la tranche 3 validée par Didier.

## Revue 1 : tranche 4 : 2026-12-03
- Commit revu : ff11ebe
- Base : d40dddf

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD20. Le refus d'un `.claude/settings.local.json` versionné conseille de modifier le dépôt du client | `plugins/atelier/lib/cli/companion.mjs:107` | corrigé (c388ea6) |
| RD21. Tests d'OD16 rangés hors de `write-guard-companion.test.mjs`, import `node:path` en double dans `helpers-companion.mjs` | `plugins/atelier/test/companion-copy.test.mjs:247` | corrigé (aecc35d), reporté de la tranche 4 : les deux tests d'OD16 déplacés à l'identique dans le `describe` de `write-guard-companion.test.mjs` ; l'import en double reste (ajouté pour ne pas modifier une ligne figée), exception acceptée par Didier |

- Bilan de la revue : aucun bloquant ; RD20 corrigé, RD21 reporté en tranche 5, avec l'accord de Didier.

## Revue 2 : tranche 4 : 2026-12-03
- Commit revu : 94cd2d3
- Base : d40dddf
- Corrections depuis la revue 1 : c388ea6, 94cd2d3

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD22. Avec un `.claude/settings.local.json` versionné, l'accès par session conseillé laisse la copie « non configurée » pour toujours | `plugins/atelier/lib/cli/companion.mjs:109` | corrigé (9a56c32), reporté de la tranche 4 : avec des réglages versionnés, la copie compte comme configurée dès que `.atelier/` est exclu, et le démarrage rappelle `/add-dir` au lieu de demander `/atelier:init` (choix de Didier, voir decisions.md) |
| RD23. Chemin du compagnon non cité dans les commandes proposées | `plugins/atelier/lib/cli/companion.mjs:109` | corrigé (a8d864d) |

- Bilan de la revue : RD20 confirmé réglé ; RD22 reporté en tranche 5, RD23 corrigé, avec l'accord de Didier.

## Revue 3 : tranche 4 : 2026-12-03
- Commit revu : 20cb7ad
- Base : d40dddf
- Corrections depuis la revue 2 : a8d864d, 20cb7ad

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD23 confirmé réglé, sans nouveau point ; revue de la tranche 4 validée par Didier.

## Revue 1 : tranche 5 : 2026-12-03
- Commit revu : b4e7d41
- Base : bf7cd5b

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD24. `status` (donc le bandeau) lit le fichier d'exclusion de git en projet atelier, appel git jeté | `plugins/atelier/lib/cli/next-step.mjs:41` | corrigé (b07b392) |
| RD25. Spec non amendée pour RD22 et 5D1 : §2 demande encore `/atelier:init` avec des réglages versionnés | `docs/work-items/FEAT-52-depot-compagnon/spec.md:63` | spec amendée (8fbddc8) |
| RD26. Finitions : code mort de `companionFolderNotice`, double enveloppe du rendu de la section, double résolution de `check-process`, lectures en double au démarrage, commentaire d'`excludeText`, remplacement d'OD29 sur une phrase entière, import `pointTo` inutile dans `companion-copy.test.mjs:6` | `plugins/atelier/lib/cli/docs.mjs:31` | corrigé (b07b392) ; l'import `pointTo` inutilisé reste (ligne figée, retrait réservé à une réouverture), exception acceptée par Didier ; le registre reste lu deux fois au démarrage (deux questions distinctes : compagnon du projet, dossier enregistré comme compagnon) |

- RD21 et RD22, repris de la tranche 4 : réglés.
- Bilan de la revue : aucun bloquant ; RD24 et RD26 corrigés, RD25 traité par amendement, avec l'accord de Didier.

## Revue 2 : tranche 5 : 2026-12-03
- Commit revu : 999378e
- Base : bf7cd5b
- Corrections depuis la revue 1 : b07b392, 8fbddc8, 999378e

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD27. `decisions.md` cite `renderedProcessFor`, supprimée par la correction de RD26 | `docs/work-items/FEAT-52-depot-compagnon/decisions.md:103` | corrigé (11b086b) |

- RD24, RD25, RD26 confirmés réglés.
- Idée non retenue : le chemin absolu du compagnon est inséré par `.replace` avec une chaîne de remplacement (`lib/docs.mjs`), un chemin contenant `$&` y serait interprété ; `replaceOnce` l'évite ailleurs.
- Bilan de la revue : RD27 corrigé ; revue de la tranche 5 validée par Didier.

## Revue 1 : tranche 6 : 2026-12-03
- Commit revu : 7dd408b
- Base : 11b086b

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD28. `close-check` d'un SPIKE en compagnon applique les dossiers du compagnon au dépôt du projet et refuse un SPIKE sans commit dans le projet | `plugins/atelier/lib/close.mjs:86` | corrigé (bae20f5), reporté à la tranche 8 : spec amendée (184fda8, AC-26, AC-23 complété), SPIKE en compagnon jugé sur le seul dépôt du projet, tests AC-26 de `close-spike.test.mjs` (choix de Didier) |
| RD29. En compagnon, l'indication de commit de `set-reviewed` suit le `commitFormat` du client au lieu de renvoyer vers `atelier commit-docs` | `plugins/atelier/lib/review.mjs:100` | corrigé (bae20f5), reporté à la tranche 8 : `setReviewedUpdate` renvoie vers `atelier commit-docs` en compagnon, test de `review-companion.test.mjs` (choix de Didier) |

- RD12 confirmé réglé (déplacement à l'identique de `reserves-id`).
- Résolution du conflit de la fusion 66e737c (`reviewFacts`) relue : juste.
- Bilan de la revue : RD28 et RD29 reportés en tranche 8.

## Revue 1 : tranche 7 : 2026-12-04
- Commit revu : 4576aa4
- Base : 7ad02cd

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD30. `index.lock` pris : seul le message brut de git, en anglais, est affiché, et il conseille de supprimer le verrou | `plugins/atelier/lib/cli/commit-docs.mjs:81` | corrigé (e6e5294) : message en français avant la sortie de git (réessayer, ne supprimer le verrou que si aucune autre session git ne tourne) ; OD45 corrigé, OD46 reporté au début de la tranche 8, OD47 écarté (419581c) |
| RD31. ssh : `-o BatchMode=yes` toujours ajouté à `core.sshCommand` (plink le refuse), et le test ssh n'isole pas `GIT_SSH` | `plugins/atelier/lib/cli/commit-docs.mjs:46` | corrigé (419581c) : limite plink documentée dans `decisions.md` ; isolation de `GIT_SSH` dans les tests reportée au chantier TEC d'isolation de l'environnement git des tests (choix de Didier) |

## Revue 2 : tranche 7 : 2026-12-04
- Commit revu : f248dd4
- Base : 7ad02cd
- Corrections depuis la revue 1 : e6e5294, 419581c, f248dd4

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- RD30 et RD31 confirmés traités ; OD46 (test du message français) reste reporté au début de la tranche 8.

## Revue 1 : tranche 8 : 2026-12-05
- Commit revu : bae20f5
- Base : 635ba08

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD32. Chemins absolus non cités dans les commandes des skills : barres obliques inverses de Windows perdues sous Git Bash, espaces coupés | `plugins/atelier/skills/use/SKILL.md:10` | corrigé (63fb515) : spec amendée (afa40d7, 184c3f7 : AC-2, dossier du chantier et dossier des chantiers écrits avec des `/`), tests (d601874), chemins entre guillemets doubles dans les 9 skills ; OD56 corrigé (choix de Didier) |
| RD33. En compagnon, `/atelier:use` §3 et `/atelier:sign` (refus de signer) poussent encore la branche du projet chez le client | `plugins/atelier/skills/use/SKILL.md:38` | corrigé (960d70d), reporté de la tranche 10 : `use` §3 et le refus de `sign` ne poussent plus le projet en compagnon |
| RD34. `/atelier:close` propose un ADR dans `docs/decisions/`, chemin relatif au dossier courant | `plugins/atelier/skills/close/SKILL.md:44` | corrigé (63fb515) : ADR sous `<atelierRoot>/<decisionsDir>/`, défaut `docs/decisions` (OD55) |
| RD35. Les skills disent lire `workItemsDir` dans `atelier status --json`, qui ne le donne pas | `plugins/atelier/skills/new/SKILL.md:51` | corrigé (63fb515) : option (a), champ `workItemsDirectory` dans `status --json` (spec amendée afa40d7, tests d601874), lu par les skills (choix de Didier) |
| RD36. Restes de forme dans les skills et les tests | `plugins/atelier/skills/use/SKILL.md:36` | corrigé (63fb515) : lignes vides en double retirées ; les doubles imports de `review-companion.test.mjs` restent, imposés par le gel (comme RD5, choix de Didier) |

## Revue 2 : tranche 8 : 2026-12-05
- Commit revu : 315c337
- Base : 635ba08
- Corrections depuis la revue 1 : 8089f58, afa40d7, 184c3f7, d601874, 015067a, 63fb515, 315c337

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD37. Le commentaire de `slashed()` dit tous les chemins absolus de `status --json` écrits avec des `/`, alors que les racines gardent la forme de leur source | `plugins/atelier/lib/cli/next-step.mjs:81` | corrigé (95c7b72) : commentaire aligné sur AC-2 amendé |
| RD38. En compagnon, l'ADR proposé par `/atelier:close` n'est jamais commité, et rien ne le signale | `plugins/atelier/skills/close/SKILL.md:44` | corrigé (960d70d), reporté de la tranche 10 : `commit-docs` accepte le dossier des ADR (AC-17 amendé, ac0a514), `close` commite l'ADR avec la spec et le bilan (choix de Didier) |
| RD39. `workItemsDirectory` calculé par `resolve`, les autres lecteurs par `join` : justification de `decisions.md` trompeuse | `plugins/atelier/lib/cli/next-step.mjs:112` | corrigé (e32c12f) : justification réécrite dans `decisions.md`, code inchangé (choix de Didier) |

- RD32, RD34, RD35 et RD36 confirmés réglés ; OD55 et OD56 corrigés.
- Idées du reviewer : `today()` donne la date UTC (entrées d'amendement hors de l'ordre chronologique après minuit, heure de Paris), FIX à ouvrir ; guillemets doubles insuffisants pour un chemin UNC ou contenant `$` (marginal) ; `init` crée ses dossiers par chemin relatif (tranche 9).

## Revue 1 : tranche 9 : 2026-12-05
- Commit revu : eb25ac1
- Base : 6acc319

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD40. Réparation d'un compagnon inutilisable : « redemande l'emplacement » pour des motifs qu'elle ne règle pas (sous-dossier, configuration ou registre illisible, accès refusé) ; risque de pointer le registre sur un compagnon vide | `plugins/atelier/skills/init/SKILL.md:81` | corrigé (96b51e2) : conduite par famille de motifs, guillemets autour de `<chemin>` (choix de Didier) |
| RD41. « Ignore les sections 2 et 3 » laisse le §4 (commit dans le projet) applicable en compagnon | `plugins/atelier/skills/init/SKILL.md:75` | corrigé (96b51e2) |
| RD42. Compagnon existant : rien ne fait vérifier `branchFormat` et `commitFormat` | `plugins/atelier/skills/init/SKILL.md:119` | corrigé (96b51e2) |
| RD43. C2 : le remote exploitable est celui du projet, à vérifier avant de créer le compagnon | `plugins/atelier/skills/init/SKILL.md:87` | corrigé (96b51e2) |
| RD44. Description et introduction restées « une fois par projet », section Process du `CLAUDE.md` | `plugins/atelier/skills/init/SKILL.md:2` | corrigé (96b51e2) |
| RD45. « `setup` met à jour `additionalDirectories` » alors qu'il ajoute sans retirer l'ancien chemin | `plugins/atelier/skills/init/SKILL.md:83` | corrigé (96b51e2) : texte seulement, code inchangé (choix de Didier) |
| RD46. « Vérifie sans rien exécuter » empêche de lire `CLAUDE_CONFIG_DIR` | `plugins/atelier/skills/init/SKILL.md:129` | corrigé (96b51e2) |
| RD47. « Relance la session » ne suffit pas avec un `.claude/settings.local.json` versionné | `plugins/atelier/skills/init/SKILL.md:79` | corrigé (96b51e2) |
| RD48. Exemple de configuration réduit à `types`, règle des contrôles non rappelée, dossiers créés en dur | `plugins/atelier/skills/init/SKILL.md:95` | corrigé (96b51e2) |

- Bilan de la revue : AC-22, RD16, OD32 et RD39 tenus ; RD40 à RD48 corrigés avec l'accord de Didier.

## Revue 2 : tranche 9 : 2026-12-05
- Commit revu : e772c65
- Base : 6acc319
- Corrections depuis la revue 1 : 96b51e2, e772c65

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD49. AC-22 dit « elle le redemande sinon », la conduite par famille de motifs (RD40) ne redemande pas toujours l'emplacement | `docs/work-items/FEAT-52-depot-compagnon/spec.md:150` | spec amendée (b9e9890) : AC-22 redemande l'emplacement quand le motif porte sur lui, fait réparer le compagnon sinon (choix de Didier) |
| RD50. « Ne redemande jamais l'emplacement » contredit le motif de la CLI, qui propose de retirer l'entrée d'un dossier enregistré par erreur | `plugins/atelier/skills/init/SKILL.md:83` | corrigé (dcffac2) |
| RD51. La réparation passe par C4, que la garde refuse au même emplacement que l'entrée enregistrée | `plugins/atelier/skills/init/SKILL.md:86` | corrigé (dcffac2) : C4 seulement à un autre emplacement ; au même emplacement, l'utilisateur écrit la configuration |
| RD52. Règle des contrôles renvoyée au §2 ignoré en compagnon, seuil devenu « vite » | `plugins/atelier/skills/init/SKILL.md:113` | corrigé (dcffac2) |

- Bilan de la revue : RD40 à RD48 confirmés réglés ; RD49 à RD52 traités avec l'accord de Didier.
- Idées du reviewer : le motif « Compagnon illisible » du `catch` de `resolveRoots` vient de la résolution du chemin du projet ; avec un `settings.local.json` versionné, `/atelier:init` relancé avant le premier hook se fait de nouveau refuser par `setup`.

## Revue 3 : tranche 9 : 2026-12-05
- Commit revu : b321cd4
- Base : 6acc319
- Corrections depuis la revue 2 : dcffac2, b9e9890, b321cd4

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD53. Compagnon enregistré par erreur : l'exception passe de C2 à C5 sans C4 (création ou vérification des conventions) | `plugins/atelier/skills/init/SKILL.md:83` | corrigé (d254bde) |
| RD54. Recréation au même emplacement : ni dossiers ni commit initial du compagnon, configuration jamais versionnée | `plugins/atelier/skills/init/SKILL.md:86` | corrigé (d254bde) : étapes 3 et 4 de C4 avant C5 à C7 |

- Bilan de la revue : RD49 à RD52 confirmés réglés ; RD53 et RD54 corrigés avec l'accord de Didier.

## Revue 4 : tranche 9 : 2026-12-05
- Commit revu : 8b23692
- Base : 6acc319
- Corrections depuis la revue 3 : d254bde, 8b23692

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD53 et RD54 confirmés réglés ; AC-22 amendé tenu.
- Idée du reviewer : dans le cas « configuration absente » d'un compagnon enregistré, la configuration que l'utilisateur réécrit n'est jamais commitée dans le compagnon (restaurer depuis git ou la commiter).

## Revue 1 : tranche 10 : 2026-12-05
- Commit revu : 960d70d
- Base : 8b23692

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD55. En compagnon, la clôture saute la PR de tout EPIC, y compris un EPIC à branche d'intégration ; lien de PR demandé pour un EPIC ou un SPIKE | `plugins/atelier/skills/close/SKILL.md:58` | corrigé (a716c96) : EPIC sans branche d'intégration seul sans PR, EPIC à branche d'intégration clos sur sa branche avec PR neutre, lien demandé pour un chantier avec du code (choix de Didier) |
| RD56. `/atelier:new` §7 en compagnon affirme l'identifiant réservé même si `commit-docs` n'a rien poussé | `plugins/atelier/skills/new/SKILL.md:117` | corrigé (a716c96) : avertissement de `commit-docs` signalé à l'utilisateur (choix de Didier) |
| RD57. Repli `?? DEFAULT_CONFIG.decisionsDir` inutile (`requireConfig` fusionne déjà les défauts), et entrée de `decisions.md` fondée dessus | `plugins/atelier/lib/cli/commit-docs.mjs:64` | corrigé (a716c96) : `resolve(atelierRoot, config.decisionsDir)`, entrée de `decisions.md` retirée (d7f583b) (choix de Didier) |
| RD58. `decisionsDir` non borné : un dossier des ADR large ouvre `commit-docs` à tout l'arbre | `plugins/atelier/lib/cli/commit-docs.mjs:65` | exception acceptée (Didier) : aucun cas réel, `init` écrit `docs/decisions` (ADR 0011) ; au plus une ligne de doc en tranche 11 |
| RD59. `init` : commit de la configuration réécrite en échec si elle ne diffère pas de `HEAD`, sujet d'installation pour une réparation | `plugins/atelier/skills/init/SKILL.md:83` | corrigé (a716c96) : `git restore` pour la version commitée, commit seulement si `status --porcelain` montre le fichier modifié, sujet `install` ou `restore atelier config` (choix de Didier) |

- RD33 et RD38 confirmés réglés par 960d70d.

## Revue 2 : tranche 10 : 2026-12-05
- Commit revu : d7f583b
- Base : 8b23692
- Corrections depuis la revue 1 : a716c96, d7f583b

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD60. AC-23, le §2 de la spec et `decisions.md` disent encore « EPIC : aucune PR » en compagnon, alors que la skill garde la PR d'un EPIC à branche d'intégration (RD55) | `docs/work-items/FEAT-52-depot-compagnon/spec.md:151` | spec amendée (9e60c98) : « EPIC sans branche d'intégration » dans AC-23 et au §2, entrée de `decisions.md` alignée (choix de Didier) |
| RD61. `new` §7 cite « pas de remote » parmi les avertissements de `commit-docs`, qui ne dit rien sans remote | `plugins/atelier/skills/new/SKILL.md:117` | corrigé (dbd6fc4) : cas d'avertissement exacts, compagnon sans remote signalé par l'agent (choix de Didier) |
| RD62. `close` §3 : PR d'un EPIC à branche d'intégration « vers la branche par défaut », contraire à la `baseBranch` de la sous-puce (sous-EPIC) | `plugins/atelier/skills/close/SKILL.md:58` | corrigé (dbd6fc4) : précision retirée, cible donnée par la `baseBranch` de la sous-puce (choix de Didier) |

- RD55, RD56, RD57 et RD59 confirmés réglés par a716c96.
- Idées du reviewer (non retenues) : sujet `restore` imprécis pour une configuration illisible corrigée ; `"decisionsDir": null` ferait lever `resolve` (aucun cas réel, ADR 0011).

## Revue 3 : tranche 10 : 2026-12-05
- Commit revu : 8dff862
- Base : 8b23692
- Corrections depuis la revue 2 : 9e60c98, dbd6fc4, 8dff862

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD63. `new` §7 : la consigne « sans remote dans le compagnon » ne dit pas comment le constater | `plugins/atelier/skills/new/SKILL.md:117` | corrigé (b7b0fd7) : `git -C "<atelierRoot>" remote` ne sort rien (choix de Didier) |

- RD60, RD61 et RD62 confirmés réglés.
- Idée du reviewer, retenue : `plan.md` (tranche 10) aligné sur l'amendement 9e60c98 (EPIC sans branche d'intégration).

## Revue 4 : tranche 10 : 2026-12-05
- Commit revu : 120b144
- Base : 8b23692
- Corrections depuis la revue 3 : b7b0fd7, 120b144

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- RD63 confirmé réglé ; `plan.md` cohérent avec l'amendement 9e60c98.
- Idée du reviewer : `plan.md:58`, « sans branche d'intégration sans branche ni PR » se lit mal (deux « sans » de suite).

## Revue 1 : tranche 11 : 2026-12-05
- Commit revu : ed14531
- Base : 120b144

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB2. `close-follow-up` refuse toujours en compagnon (branche unique = branche par défaut), conseil de créer une branche ; `git revert` et « fusionnée » faux en compagnon dans la skill `follow-ups` ; aucun test | `plugins/atelier/lib/cli/follow-ups.mjs:90` | corrigé (5774bfb) : contrôle de branche par défaut en mode projet seul, skill et commandes.md alignés, test companion-follow-ups (choix de Didier) |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD64. Site et ADR 0017 : « un SPIKE se clôt sans branche dans le projet », faux (sa branche du projet est exigée) | `site/projet/compagnon.md:103` | corrigé (444b83d) : EPIC sans branche d'intégration sans branche ni PR, SPIKE sur sa branche du projet sans PR (choix de Didier) |
| RD65. Tableau de la garde d'écriture faux en compagnon (fichiers hors du projet, création de `.claude/atelier.json`) | `site/reference/configuration.md:15` | corrigé (444b83d) : note sous le tableau pour le compagnon (choix de Didier) |
| RD66. `site/cycle/revue.md` non mis à jour pour `commit-docs` en compagnon, malgré l'annonce de `decisions.md` | `site/cycle/revue.md:125` | corrigé (444b83d) : commit de revue par `commit-docs` en compagnon (choix de Didier) |
| RD67. Tests figés de la tranche 2 modifiés pour le format `{ lines, footer }` de FEAT-65 (ced69a2) ; `decisions.md` se contredit sur leur réouverture | `plugins/atelier/test/companion-roots.test.mjs:115` | exception acceptée (Didier) : format imposé par le contrat de FEAT-65 venu de main, seule la lecture change, aucune assertion affaiblie (vérifié par le reviewer) ; journal corrigé dans `decisions.md` |
| RD68. Site : « Registre » hors de l'ordre du glossaire et ambigu ; `companion register` présenté comme à lancer soi-même, sans dire que le dossier n'est pas vérifié ; `ignoredCompanion` absent de `commandes.md` | `site/reference/glossaire.md:13` | corrigé (444b83d, 5774bfb pour `ignoredCompanion`) : glossaire, `companion register`, `ignoredCompanion` (choix de Didier) |

## Revue 2 : tranche 11 : 2026-12-05
- Commit revu : 62f01d7
- Base : 120b144
- Corrections depuis la revue 1 : 5774bfb, 444b83d

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD69. Skill `follow-ups` en compagnon : `git restore <bilan>` lancé depuis le projet échoue, `revert` conseillé non poussé | `plugins/atelier/skills/follow-ups/SKILL.md:52` | corrigé (8f32295) : `git -C "<atelierRoot>" restore` et push après le revert en compagnon (choix de Didier) |
| RD70. Note de la garde d'écriture : registre dit « régi » sans dire qu'il est refusé, fichiers sensibles et fichiers libres du compagnon absents | `site/reference/configuration.md:30` | corrigé (8f32295) : règles 2 à 4 pour le compagnon, libres sinon, registre toujours refusé (choix de Didier) |
| RD71. `close-follow-up` détecte le compagnon par `atelierRoot === projectRoot` au lieu de `config.mode` | `plugins/atelier/lib/cli/follow-ups.mjs:91` | corrigé (eba55b6) : `config.mode !== 'companion'` (choix de Didier) |
| RD72. Test `companion-follow-ups.test.mjs` hors du schéma `<domaine>-companion`, troisième copie de `GIT_ENV` | `plugins/atelier/test/companion-follow-ups.test.mjs:12` | corrigé (eba55b6) : renommé `follow-ups-companion.test.mjs`, `GIT_ENV` importé de `helpers-companion.mjs` pour ce seul fichier, copies des tests antérieurs laissées (choix de Didier) |

- RB2, RD64, RD66 et RD68 confirmés réglés ; RD65 réglé en partie (RD70).
- Idée du reviewer (non retenue) : en compagnon, le refus de fermer une suite depuis la branche d'un SPIKE est inutilement strict, sans danger.

## Revue 3 : tranche 11 : 2026-12-05
- Commit revu : e394184
- Base : 120b144
- Corrections depuis la revue 2 : 8f32295, eba55b6

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD73. Skill `follow-ups` : `git -C "<atelierRoot>" push` après le revert échoue sans branche suivie ni remote (`commit-docs` pousse `<remote> <branche>` sans `-u`) | `plugins/atelier/skills/follow-ups/SKILL.md:62` | corrigé (5acf4c0) : `git -C "<atelierRoot>" push <remote> <branche>` si le compagnon a un remote, remote choisi comme `commit-docs` (choix de Didier) |
| RD74. Note de la garde d'écriture : « règles 2 à 4 » laisse croire que `.atelier/**` du compagnon est refusé | `site/reference/configuration.md:30` | corrigé (5acf4c0) : « fichiers sensibles, `.claude/atelier.json` du compagnon, spec » (choix de Didier) |

- RD70, RD71 et RD72 confirmés réglés ; RD69 réglé pour `restore`, le push conseillé est repris en RD73.

## Revue 4 : tranche 11 : 2026-12-05
- Commit revu : f92d7a6
- Base : 120b144
- Corrections depuis la revue 3 : 5acf4c0

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- RD73 et RD74 confirmés réglés.
- Remarque du reviewer (non retenue) : apostrophe typographique isolée dans `skills/follow-ups/SKILL.md:62`, sans effet.

## Revue 1 : chantier : 2026-12-05
- Commit revu : 0673aae
- Base : 0fddd81

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD75. ADR 0016 et `configuration.md` disent le registre refusé à l'agent, alors qu'il est libre hors du mode compagnon (limite OD21 non documentée) | `docs/decisions/0016-deux-racines-et-un-registre-pour-le-depot-compagnon.md:15` | corrigé (13b449b) : limite documentée (ADR, `configuration.md`, page du compagnon) ; refus du registre dans tous les modes où la garde tourne à reporter en suite du bilan (choix de Didier) |
| RD76. Limites OD2, OD28, OD34 et RD8 promises pour la tranche 11 absentes de la page du compagnon | `site/projet/compagnon.md:105` | corrigé (13b449b) |
| RD77. Pages de référence (CLI, démarrage de session) décrivent le seul mode projet | `site/reference/commandes.md:37` | corrigé (13b449b) : renvois vers la page du compagnon, `reserves-id`, `check-commits` et SPIKE de `close-check` décrits dans la page (choix de Didier) |
| RD78. Compagnon inutilisable : la spec signée du compagnon n'est plus protégée par la garde | `plugins/atelier/lib/cli/write-guard.mjs:106` | corrigé (13b449b) : limite documentée dans la page du compagnon et `decisions.md`, garde inchangée (choix de Didier) |
| RD79. `skills/new` : « dossier des chantiers » du `git show` des EPIC non défini (chemin absolu : `git show` en échec) ; en compagnon, `git show` et `fetch` visent le projet | `plugins/atelier/skills/new/SKILL.md:42` | corrigé (13b449b) : chemin relatif défini ; en compagnon, EPIC lus dans le compagnon et `fetch` du compagnon |

- RD79 : idée du reviewer promue en point (choix de Didier), avec l'idée sur le `git fetch` de `skills/new:39`.
- Idées non retenues : chemin injecté avec des `\` sous Windows (`lib/cli/docs.mjs:25`), ligne `commit-docs` sans les ADR (`lib/docs.mjs:69`), détection du compagnon par `specPath === null` (`lib/cli/conventions.mjs:82`), conversion `\` → `/` en double (`next-step.mjs:85`, `follow-ups.mjs:104`).

## Revue 2 : chantier : 2026-12-05
- Commit revu : e96fea4
- Base : 0fddd81
- Corrections depuis la revue 1 : 13b449b, e96fea4

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD80. `skills/new` §3.3 : en compagnon, le « fetch du 1. » vise désormais le compagnon, alors que la branche d'intégration est dans le projet | `plugins/atelier/skills/new/SKILL.md:42` | corrigé (7dcac36) : ce fetch vise toujours le remote du projet |
| RD81. Page du compagnon : « un fichier du client sous `docs/decisions/` est du code à retirer » n'est vrai que hors des `freePaths` déclarés | `site/projet/compagnon.md:88` | corrigé (7dcac36) (choix de Didier) |
| RD82. Registre refusé aussi quand le compagnon est inutilisable (non dit dans `configuration.md`) ; compagnon illisible absent des limites | `site/reference/configuration.md:30` | corrigé (7dcac36) (choix de Didier) |
| RD83. `skills/new` §3.3 : retirer le préfixe `atelierRoot` de `workItemsDirectory` échoue à la lettre sous Windows (séparateurs différents) | `plugins/atelier/skills/new/SKILL.md:42` | corrigé (7dcac36) : `workItemsDir` de `.claude/atelier.json` |

- RD75 à RD79 confirmés réglés.

## Revue 3 : chantier : 2026-12-05
- Commit revu : 794cbe8
- Base : 0fddd81
- Corrections depuis la revue 2 : 7dcac36, 794cbe8

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- RD80 à RD83 confirmés réglés.
- Idée non retenue : avec un compagnon illisible parce que `repositoryRoots` lève, le `catch` de `hookGuard` refuse toute écriture ; « rien n'est protégé côté compagnon » est plus pessimiste que la réalité, sans danger.
