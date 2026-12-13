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
| RD9. La page affiche la valeur de `wipLimit` et `epicPriority` par `json()` (chaîne sans guillemets : « wipLimit 14 ignoré »), la CLI et `staleDays` par `JSON.stringify` | `plugins/atelier/lib/overview-page.mjs` | corrigé (790f20d), reporté de la tranche 3 : test que la page affiche `wipLimit "14"`, puis `json()` aligné sur la CLI ; le choix `JSON.stringify` de `staleDays` est gardé (AC-12), accord Didier |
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

## Revue 1 : tranche 4 : 2026-12-10
- Commit revu : ebbd3e6
- Base : 49de940

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD13. Chemins des worktrees résolus par `realpathSync` au lieu de `canonicalPath` (noms courts Windows, worktree principal disparu) | `plugins/atelier/lib/cli/problems.mjs` | corrigé (4c329aa) : `canonicalPath`, accord Didier |
| RD14. Chemin de `bypass.json` écrit en dur dans `formatBypass`, et `absolute` a une valeur par défaut qui rend des chemins relatifs | `plugins/atelier/lib/problems.mjs` | corrigé (4c329aa) : la CLI passe `bypassFile` (par `bypassPath`), `absolute` et `bypassFile` obligatoires, accord Didier |
| RD15. `workItems` d'un débrayage triés en ordre lexical, pas par numéro puis identifiant comme les autres familles | `plugins/atelier/lib/problems.mjs` | corrigé (4c329aa) : tri par numéro puis identifiant ; test ajouté (bdc8805), accord Didier |
| RD16. Texte de `list --problems` en compagnon non testé (chemin absolu du worktree du projet) | `plugins/atelier/test/problems-bypasses-command.test.mjs` | test ajouté (bdc8805), accord Didier |

- Bilan de la revue : aucun bloquant ; RD13 à RD15 corrigés, RD16 test ajouté (réouverture 739ea79, gel 1afaeda) ; revue 2 à lancer.
- Informations :
  - Le test figé FEAT-88 AC-10 (3730706) passe de l'égalité à « au plus un git de plus que `list --ready` » : approuvé par l'amendement du 2026-12-10.
  - Dépôt nu avec des worktrees liés : `parseWorktrees` écarte l'entrée `bare` et `.` désigne le premier worktree lié ; cas non prévu par la spec.
  - Le hook (`readBypass`, `lib/cli/write-guard.mjs`) tient pour actif un `bypass.json` sans `reason` ni `at`, que `list --problems` dit illisible ; hors périmètre.
  - Une raison de débrayage contenant un saut de ligne casse la ligne du texte (fichier local écrit par l'utilisateur).
  - `problems-bypasses.test.mjs` importe deux fois le même module sur deux lignes (test figé, forme).
  - `shownVersions` est calculé trois fois par section (idée déjà notée en tranche 2).

## Revue 2 : tranche 4 : 2026-12-10
- Commit revu : 442f5ec
- Base : 49de940
- Corrections depuis la revue 1 : 739ea79, bdc8805, 1afaeda, 4c329aa

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD13 à RD16 vérifiés réglés, aucune ligne figée touchée, 1678 tests verts.
- Informations :
  - Le commentaire de `bypassProblems` (`lib/problems.mjs`) dépasse la largeur des lignes voisines depuis RD15.
  - Le comparateur « numéro puis identifiant » existe deux fois dans `lib/problems.mjs` (doublons et débrayages) : à mettre en commun si une troisième famille en a besoin.
  - Le commentaire sur le contenu d'un `bypass.json` est placé au-dessus de `FORGOTTEN_TEXTS` et non de `parseBypass`.

## Revue 1 : tranche 5 : 2026-12-10
- Commit revu : bd0ff1b
- Base : a9cbe81

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD17. Le code d'amorçage du script de la page n'est exécuté par aucun test | plugins/atelier/lib/overview-page.mjs | test ajouté (réouverture 845a880, tests cd5135f, gel a125cef) : la page rendue est exécutée sur un faux document qui sert son modèle embarqué (choix Didier) |
| RD18. `ageInDays` embarquée sans appel, troisième copie de la formule d'âge | plugins/atelier/lib/overview-script.mjs | corrigé (1f715a0) : fonction retirée, assertion figée AC-13 retirée, l'âge reste couvert par l'assertion existante sur `haltedWorkItems` (cd5135f, choix Didier) |

- Bilan de la revue : aucun bloquant ; RD9 (repris de la tranche 3) vérifié corrigé (790f20d) ; RD17 test ajouté, RD18 corrigé ; revue 2 à lancer.
- Informations :
  - `markHalted` : un identifiant `__proto__` ne serait pas marqué (impossible avec le format des identifiants ; `Object.create(null)` le fermerait).
  - `data-problems-none` : une horloge du lecteur en retard sur la génération donne une page sans la ligne et sans marque (marginal).
  - Tranche 7 : `anything` (`overview-page-problems.mjs`) et `formatProblems` ignorent `epicPlans` : à compléter avec la famille 4.
  - Aucun test ne garde le code embarqué contre `<!--` ou `</script ` (espace, majuscules) ; seul le décompte exact de `</script>` le ferait.
  - Un débrayage illisible est désigné dans la page par le chemin de son worktree, dans la CLI par celui de `bypass.json` ; le worktree principal y apparaît comme « . ».
  - Les fonctions embarquées deviennent des globales de la page, sans conséquence pour une page autonome.
  - L'étiquette `[FEAT-89 AC-12]` du test RD9 (overview-page.test.mjs) est approximative : il porte sur `wipLimit` et `epicPriority`.
  - Avec `staleDays: 1`, la marque peut afficher « 1 jours ».
  - Un `kind` de doublon inconnu sans `id` s'écrit « kind : kind » (cosmétique, atteint seulement par le test des codes piégés).

## Revue 2 : tranche 5 : 2026-12-10
- Commit revu : 4eae0be
- Base : a9cbe81
- Corrections depuis la revue 1 : 845a880, cd5135f, a125cef, 1f715a0

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD17 et RD18 vérifiés réglés ; seules les deux lignes figées décidées sont retirées ; 1705 tests verts.
- Informations :
  - Les tests RD17 servent un faux document construit à la main : aucun test ne vérifie que la page rendue porte `data-stale-id` et `data-halted-mark` (`lib/overview-page-problems.mjs`), alors que `data-problems-none` l'est.
  - `overview-script-mark.test.mjs` importe chacun des deux modules sur deux lignes séparées (forme, test gelé).

## Revue 1 : tranche 6 : 2026-12-11
- Commit revu : 269e075
- Base : 1581f78 (diff propre à la tranche : ee6aacb..HEAD, après la fusion de main)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD19. Aucun test ne fixe le cumul de deux codes sur un même chantier (`cited-twice` avec `unknown-work-item` ou `other-parent`) ni leur ordre | plugins/atelier/lib/problems-epic-plans.mjs:71-83 | corrigé (80c4bf6), reporté de la tranche 6 : test du cumul de deux codes et de leur ordre écrit avec les tests de la tranche 7, sans rouvrir le gel de la tranche 6 (Didier, 2026-12-11) |
| RD20. `epicPlans` encore typé `unknown[]`, alors que decisions.md prévoyait de le typer en tranche 6 | plugins/atelier/types/overview.d.ts:105-110 | corrigé (85fdea7), reporté de la tranche 6 : `epicPlans` typé (`EpicPlanProblem`, `EpicPlanLotProblem`) quand `problemsSection` porte la famille 4 (Didier, 2026-12-11) |
| RD21. AC-22 et le §3 de la spec renvoient encore à l'ADR 0025, remplacé par l'ADR 0041 | docs/work-items/FEAT-89-incoherences-list-problems/spec.md:66, 72, 116 | spec amendée (f890211), reporté de la tranche 6 : ADR 0025 et 0001 remplacés par l'ADR 0041 dans AC-22 et le §3 (Didier, 2026-12-12) |

- Bilan de la revue : aucun bloquant ; RD19 à RD21 reportés à la tranche 7 ; 1993 tests verts.
- Informations :
  - Sur un clone sans fetch complet, `epicChildProblems` rend des `unknown-work-item` pour les brouillons des branches distantes absentes : faire la mesure de la tranche 8 après un fetch complet.
  - Un EPIC sans `type:` dans son en-tête est montré comme EPIC mais `versionFacts` lui donne `lots: null` : non vérifié, sans signalement (marginal, cohérent avec `isEpicHeader`).
  - `several-tables` est signalé même si aucun tableau n'a la colonne « Chantier » (cohérent avec `check-plan`).
  - `epicChildProblems` appelle `shown.find` et `parentsOf` en boucle (coût quadratique sur de petits volumes, une `Map` l'éviterait) ; `shownVersions` y est recalculé une fois de plus.
  - `index.heads?.` (problems-epic-plans.mjs:14, 26, 73) : chaîne optionnelle qui ne protège rien, `parentsOf` lève de toute façon.
  - `lib/epic-lots.mjs` fait 364 lignes : un ajout de la tranche 7 devra le scinder.
  - `test/epic-lots-codes.test.mjs` est un sous-domaine créé alors que `epic-lots.test.mjs` n'a que 117 lignes (acceptable).
  - Les règles par ligne (ordre en double, nombre de cellules) restent écrites dans `epicPlanProblems` et `lotsOfPlan` (choix consigné dans decisions.md).
  - Amendement du 2026-12-11 (spec.md:157) : « choix Didier. renvois » prend une minuscule après le point.
  - `!child.data?.branch ||` (problems-epic-plans.mjs:87) ne fait que court-circuiter un cas qui donnerait `not-in-plan`.

## Revue 1 : tranche 7 : 2026-12-13
- Commit revu : 25c63c8
- Base : 2c8de3a

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD22. Les règles « plan non vérifié » et « EPIC pas clos » sont écrites deux fois | plugins/atelier/lib/problems-epic-plans.mjs:49, 54, 129-130 | corrigé (6279f6a) : `UNCHECKED_PLAN_KINDS` et `isOpenEpic` (Didier, 2026-12-13) |
| RD23. `defaultBranchAmong` recopie la regex de `shortRefName` | plugins/atelier/lib/remote.mjs:92 | corrigé (6279f6a) : `shortRefName` importé (Didier, 2026-12-13) |
| RD24. `integrationBase` exportée sans être importée ailleurs | plugins/atelier/lib/cli/ready.mjs:15 | corrigé (6279f6a) : export retiré, decisions.md ajusté (Didier, 2026-12-13) |
| RD25. Commentaires de contrat inexacts : `problemsInput` d'`overviewModel` et `orders` d'`EpicPlanProblem` | plugins/atelier/lib/overview.mjs:98, plugins/atelier/types/overview.d.ts:115 | corrigé (6279f6a) : clés de `problemsInput` complétées, ordre répété décrit (Didier, 2026-12-13) |
| RD26. Le test « refs divergées » ne distingue pas « non vérifié » de « lu dans la ref distante » | plugins/atelier/test/problems-epic-plans-base.test.mjs:106-111 | test ajouté (6f83890) : refs divergées portant chacune un écart, aucun signalé (rouverts d22a15c, regel 31a32c6 ; Didier, 2026-12-13) |
| RD27. Le §3 de la spec ne nomme pas le second appel git réel (`git remote`) ni les appels d'une branche d'intégration | docs/work-items/FEAT-89-incoherences-list-problems/spec.md:64, 66 | spec amendée (6034f71) : §3 corrigé, aucun critère modifié (Didier, 2026-12-13) |
| RD28. Un problème d'un lot sans ordre est étiqueté « plan » dans le texte d'un plan invalide | plugins/atelier/lib/problems-epic-plans.mjs:140, 161-164 | corrigé (6279f6a) : « lot sans ordre », « plan » réservé aux problèmes du tableau ; test 6f83890 (Didier, 2026-12-13) |

- Bilan de la revue : aucun bloquant ; RD22 à RD28 traités ; RD19 à RD21 (reportés de la tranche 6) vérifiés réglés ; 2030 tests verts au commit revu, 2032 après corrections.
- Informations :
  - Dans `list --problems`, avec deux remotes sans `origin` et un EPIC à branche d'intégration, `integrationBase` écrit sur stderr un message de « Prêts et bloqués » : l'EPIC n'est pas tout à fait muet (sans conséquence).
  - Le test des marques `data-stale-id` et `data-halted-mark` (AC-13) est ajouté en tranche 7, en réponse à une information de la revue de la tranche 5.
  - `gitProcessesOf` existe en trois copies dans les tests (`branches-remote-proof`, `overview-follow-ups-command`, `problems-epic-plans-command`) : candidat pour `test/helpers.mjs`.
  - `header`, `row`, `epicPlan`, `onBranch` et `writeEpic` sont recopiés entre les deux nouveaux fichiers de tests.
  - `integrationEpics` appelle `integrationBranchName` sans le garde-fou `epic-directory-not-found` de `workItemBase` (cas qui ne se produit pas en pratique).
  - Sans branche de référence, `overview --json` signale la cause deux fois (`unavailable` et `no-reference-branch`), voulu par OD33.

## Revue 2 : tranche 7 : 2026-12-13
- Commit revu : e1ff096
- Base : 2c8de3a (diff des corrections : 25c63c8..HEAD)
- Corrections depuis la revue 1 : d22a15c, 6034f71, 6f83890, 31a32c6, 6279f6a, e1ff096

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD29. Le commentaire de `lotProblemText` coiffe `lotLabel` depuis la correction RD28 | plugins/atelier/lib/problems-epic-plans.mjs:163-173 | corrigé (a294c05) : commentaire remis au-dessus de `lotProblemText` (Didier, 2026-12-13) |
| RD30. Le test RD28 porte l'étiquette AC-17 alors que le plan invalide relève de l'AC-19 | plugins/atelier/test/problems-epic-plans.test.mjs:302 | exception acceptée : Didier, 2026-12-13, rouvrir et regeler les tests pour une étiquette coûte plus que le défaut, aucun critère ne reste sans test |

- Bilan de la revue : aucun bloquant ; RD22 à RD28 vérifiés réglés ; RD29 corrigé, RD30 exception acceptée ; 2032 tests verts.
- Informations :
  - Le test RD26 reprend le code de `remoteAhead` avec un autre plan au lieu de le paramétrer ; l'ancien test « refs divergées » est en partie redondant avec lui.
  - Plusieurs lots sans ordre donnent plusieurs « lot sans ordre » sans dire la ligne (choix retenu pour RD28).
  - Les nouveaux commentaires de `overview.mjs:98` et `overview.d.ts:116` dépassent 130 caractères par ligne.
  - L'entrée OD26 de `decisions.md` a été ajustée sur place pour RD24 (noté dans le traitement de RD24).

## Revue 1 : tranche 8 : 2026-12-13
- Commit revu : 8cb34be
- Base : a294c05 (fusion de main 8cb34be : seule sa résolution relue, `plugin.json` en 0.33.0)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD31. Le texte sur OD4 dit que le doublon de branche désigne la branche à supprimer et que `/atelier:branches` la nettoie | plugins/atelier/skills/list/SKILL.md:43, site/reference/commandes.md:39 | corrigé (233f2bd) : l'ancienne branche se supprime à la main, `/atelier:branches` la garde tant que le chantier n'est pas livré (Didier, 2026-12-13) |
| RD32. L'endroit où sortent les avertissements de `--problems` est mal décrit | site/reference/commandes.md:39, site/reference/configuration.md:151, plugins/atelier/skills/overview/SKILL.md:16 | corrigé (233f2bd) : sortie d'erreur en texte, `warnings` seuls avec `--json`, page pour `overview` (Didier, 2026-12-13) |
| RD33. Les incohérences manquent dans la description d'overview et l'`argument-hint` de list | plugins/atelier/skills/overview/SKILL.md:2, plugins/atelier/skills/list/SKILL.md:3 | corrigé (233f2bd) (Didier, 2026-12-13) |
| RD34. `lib/cli/problems.mjs` importe `parseWorktrees` par la réexportation de `problems.mjs`, non commentée | plugins/atelier/lib/cli/problems.mjs:7, plugins/atelier/lib/problems.mjs:13 | corrigé (233f2bd) : import depuis `common.mjs`, réexportation commentée (Didier, 2026-12-13) |
| RD35. Aucune trace du `npm run build` du site exigé par l'AC-23 | docs/work-items/FEAT-89-incoherences-list-problems/decisions.md | corrigé (7075432) : build réussi sur 8cb34be et 233f2bd, consigné dans `decisions.md` (Didier, 2026-12-13) |
| RD36. La skill `/atelier:list` cite un prénom réel dans un exemple (« les FIX de Didier ») | plugins/atelier/skills/list/SKILL.md:47 | corrigé (233f2bd) : « les FIX que j'ai écrits » (point ajouté depuis une information, Didier, 2026-12-13) |

- Bilan de la revue : aucun bloquant ; RD31 à RD36 corrigés ; 2032 tests verts, site construit.
- Informations :
  - La résolution de la fusion 8cb34be est correcte : seul conflit `plugin.json`, 0.33.0 gardée.
  - `parseWorktrees` est conservée à l'identique dans `common.mjs` ; `-z` exige git 2.36, déjà requis.
  - La mesure de référence (8 appels git contre 6) reste à reporter dans le bilan (spec §7).
  - `site/cycle/debrayage.md` ne renvoie pas vers les débrayages oubliés de `/atelier:list` ; la ligne `overview` de `commandes.md` ne renvoie pas vers la limite des deux lecteurs Windows (`limites.md`).

## Revue 2 : tranche 8 : 2026-12-13
- Commit revu : 7075432
- Base : a294c05 (diff des corrections : 8cb34be..HEAD)
- Corrections depuis la revue 1 : 233f2bd, 7075432

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD37. Le texte OD4 dit que `/atelier:branches` garde l'ancienne branche, même distante, alors qu'elle ne juge que les branches locales | plugins/atelier/skills/list/SKILL.md:43, site/reference/commandes.md:39 | corrigé (719b3b7) : correction de forme, « qui ne juge que les branches locales » |

- Bilan de la revue : aucun bloquant ; RD31 à RD36 vérifiés réglés ; RD37 corrigé ; 2032 tests verts.
- Informations :
  - Le traitement de RD35 citait 233f2bd alors que la ligne AC-23 de `decisions.md` est dans 7075432 : cellule corrigée.
  - « configuration invalide de `atelier list --ready` » (skill overview) est exact mais un peu obscur.
  - Après livraison, une ancienne branche locale au contenu divergent reste en général gardée par `/atelier:branches` (`content-differs`) : la suppression à la main est presque toujours nécessaire, ce que le texte dit déjà.

## Revue 1 : chantier : 2026-12-13
- Commit revu : 48971b6
- Base : a5896de (origin/main, base de fusion)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB1. Chemin absolu d'un worktree dans le modèle quand aucun chemin relatif n'existe (autre lecteur Windows, ADR 0024) | plugins/atelier/lib/cli/problems.mjs:64, site/reference/limites.md:143 | corrigé (7921331) : tests 236a700 (rouverts 0a27284, gel 178f5ec) ; le worktree sort du modèle (`modelWorktrees`), avertissement `worktree-other-volume` sans chemin, `limites.md` corrigé ; revient sur OD18 (Didier, 2026-12-13) |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD38. Le comparateur « numéro puis identifiant » est écrit quatre fois | plugins/atelier/lib/list.mjs:199, plugins/atelier/lib/problems.mjs:106, plugins/atelier/lib/problems-epic-plans.mjs:36 | corrigé (7921331) : `compareWorkItemIds` dans `lib/identifiers.mjs` (Didier, 2026-12-13) |
| RD39. Le commentaire de `problemsInputs` n'énumère pas `integrationRefOf` | plugins/atelier/lib/cli/problems.mjs:16 | corrigé (7921331) (Didier, 2026-12-13) |
| RD40. `TEXTS.warnings['invalid-stale-days']` n'est jamais affiché par la page | plugins/atelier/lib/overview-page.mjs:69 | corrigé (7921331) : commentaire, l'entrée couvre le contrat FEAT-87 AC-5 (Didier, 2026-12-13) |
| RD41. L'ADR 0034 proposé dit qu'une règle n'existe qu'une fois, alors que la règle d'âge y est écrite deux fois | docs/work-items/FEAT-89-incoherences-list-problems/adr/0034-javascript-page-vue-ensemble-module-sans-import.md:22 | corrigé (597223f) : ADR reformulé, option (a) : un test d'accord garde identiques deux fonctions qui appliquent la règle (Didier, 2026-12-13) |
| RD42. L'option « branche d'intégration » d'un EPIC est jugée de deux façons dans la même section | plugins/atelier/lib/problems.mjs:80, plugins/atelier/lib/problems-epic-plans.mjs:112 | corrigé (7921331) : option (a1), `hasIntegrationBranchHere` sur `headerOf` partagé par l'arrêt et les plans d'EPIC ; tests 236a700 (Didier, 2026-12-13) |

- Bilan de la revue : RB1 et RD38 à RD42 corrigés ; 2037 tests verts.
- Informations :
  - ADR 0034 à accepter par `/atelier:adr` avant la clôture ; vérifier qu'il n'est pas lu comme un « trou comblé » (ADR 0047).
  - Le §3 de la spec et le plan citent encore `ageInDays`, retirée par RD18.
  - Mesure de référence (8 appels git contre 6) et build du site à reporter dans le bilan (spec §7) ; suite complète en environ 57 s.
  - `shownVersions` recalculé environ six fois par section `problems`, sans coût git.
  - `gitProcessesOf` en trois copies dans les tests (tests figés d'autres chantiers).
  - Deux lecteurs de `bypass.json` aux règles différentes (hook et `--problems`), hors périmètre.
  - `overviewModel` exige `referenceBranch` répété dans `problemsInput` (RD25).

## Revue 2 : chantier : 2026-12-13
- Commit revu : 1a339b8
- Base : a5896de (origin/main ; diff des corrections : 48971b6..HEAD)
- Corrections depuis la revue 1 : 0a27284, 236a700, 178f5ec, 7921331, 597223f

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD43. Le commentaire de `problemsSection` attribue tous les `warnings` à `staleDaysOf` | plugins/atelier/lib/problems.mjs:21 | corrigé (b9cf055) : correction de forme, `warnings` de staleDaysOf et de modelWorktrees |
| RD44. Il manque une virgule dans l'énumération des avertissements de `--problems` | site/reference/commandes.md:39 | corrigé (b9cf055) : correction de forme |

- Bilan de la revue : aucun bloquant ; RB1 et RD38 à RD42 vérifiés réglés ; RD43 et RD44 corrigés ; 2037 tests verts ; site construit (`npm run build`) sur b9cf055 (AC-23).
- Informations :
  - `compareWorkItemIds` n'a pas de test pour un identifiant sans numéro (cible de relation mal formée seulement).
  - En compagnon, `staleProblems` date encore la branche d'un EPIC à `integration_branch: yes`, que `integrationEpics` écarte ; cas théorique, antérieur au chantier.
  - La skill `/atelier:list` parle des « débrayages de tous les worktrees » : un worktree sur un autre lecteur Windows en est exclu, signalé par l'avertissement.
  - La spec (§3, AC-14) n'est pas amendée pour l'exclusion d'un worktree sur un autre volume : choix consigné dans `decisions.md`, comme `no-reference-branch`.
  - Commentaire long dans `TEXTS.warnings` (`overview-page.mjs:69`).
  - Rappels : ADR 0034 à accepter avant la clôture ; `ageInDays` encore cité au §3 de la spec et au plan ; mesure de référence à reporter dans le bilan.
