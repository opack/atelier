# Revue : FEAT-100 Nettoyer les branches locales des chantiers terminés

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors. -->

## Revue 1 : tranche 1 : 2026-12-09
- Commit revu : c5bb1d4
- Base : 8eda450 (merge-base avec origin/main)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Étiquettes d'AC erronées sur deux tests (contrat du type étiqueté AC-17 au lieu d'AC-12, tri étiqueté AC-16 au lieu d'AC-1) | plugins/atelier/test/branches.test.mjs:229, :242 | exception acceptée (Didier, 2026-12-09) : rouvrir les tests pour deux étiquettes ne vaut pas un cycle de réouverture ; AC-16 et AC-17 ont leurs vrais tests, AC-1 et AC-12 auront les leurs en tranche 3 |

- Bilan de la revue : aucun bloquant ; RD1 en exception acceptée. Points du relecteur de surapprentissage (OD1 corrigé, OD2 et OD3 reportés aux tranches 4 et 3) dans decisions.md.

## Revue 1 : tranche 2 : 2026-12-09
- Commit revu : 1d9d141
- Base : c5bb1d4 (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB1. Les changements d'un commit de fusion de la branche sont perdus au parsing (en-tête séparé par `\0\0`, paires décalées) : un fichier modifié seulement dans ce commit n'est jamais comparé | plugins/atelier/lib/merge-commit.mjs:14 | corrigé (5322765), test ajouté (171cf90) |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD2. Une réponse de `cat-file --batch-check` lue comme une absence rend « identiques » deux côtés introuvables (chemin avec `\n` ou finissant par `\r`, sous-module, réponse inconnue) | plugins/atelier/lib/common.mjs:297, plugins/atelier/lib/cli/common.mjs:187, plugins/atelier/lib/merge-commit.mjs:95 | corrigé (5322765), tests ajoutés (171cf90, 42f3cb6 : OD7 sous-module supprimé, OD8 nom hors UTF-8, réponse inconnue de cat-file) |
| RD3. L'ADR 0029 proposé décrit encore le diff net depuis la base commune, écarté par l'amendement OB1 | docs/work-items/FEAT-100-nettoyer-branches-locales/adr/0029-branche-supprimable-sur-preuve-de-contenu.md:10 | corrigé (e37f8f4) |

- Choix de Didier (2026-12-09) : corriger RB1, RD2 et RD3 ; tests rouverts pour RB1 et RD2. Vérification de surapprentissage des corrections : OD7 à OD9 corrigés (5322765), voir decisions.md.
- Idées du relecteur (sans traitement exigé) : plan (Approche) et en-tête du test figé parlent encore de « base commune » ; le §2 ne dit pas comment un commit de fusion touche un fichier ; liste des chemins calculée deux fois ; commentaire de `mergeCommits` (« 3 appels » au lieu de 2).

## Revue 2 : tranche 2 : 2026-12-09
- Commit revu : da4b78e
- Base : c5bb1d4 (slice_base)
- Corrections depuis la revue 1 : 171cf90, 42f3cb6 (tests), 5322765 (code), e37f8f4 (ADR 0029)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD4. Un chemin qui commence par un saut de ligne le perd au parsing (`\n` retiré en tête de chaque jeton) et peut être jugé identique ; même défaut pour un chemin qui contient `\x01` | plugins/atelier/lib/merge-commit.mjs:17 | corrigé (3ee355f), tests ajoutés (dcac810) |
| RD5. Restes des corrections : commentaire « computed once » inexact, découpage des hashs complets dans `lib/cli/` (ADR 0026), utilitaires de test en double | plugins/atelier/lib/merge-commit.mjs:97, plugins/atelier/lib/cli/merge-commit.mjs:47, plugins/atelier/test/merge-commit.test.mjs:273, :307 | corrigé (3ee355f) : commentaire et hashs complets ; utilitaires de test laissés (tests figés, choix de Didier) |

- Choix de Didier (2026-12-09) : corriger RD4 (parseur positionnel, tests rouverts) et RD5 (code seulement, utilitaires de test laissés) ; limite de `--diff-merges=combined` (résolution qui prend la version d'un seul parent) notée dans decisions.md.

## Revue 3 : tranche 2 : 2026-12-09
- Commit revu : 10cc9aa
- Base : c5bb1d4 (slice_base)
- Corrections depuis la revue 2 : dcac810 (tests), 3ee355f (code)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- RD4 et RD5 vérifiés corrigés ; le parseur positionnel essayé sans régression (commits vides, fusion sans changement, first-parent, commit racine, chemin commençant par `:`).

## Revue 1 : tranche 3 : 2026-12-10
- Commit revu : 78e18a3
- Base : 10cc9aa (slice_base) ; diff relu depuis la fusion de main 442f807, et résolution de son conflit (imports de `test/common.test.mjs`), jugée correcte

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD6. Le verdict `manual` s'affiche « à supprimer à la main » en sortie texte, au lieu de « supprimable à la main » (spec §2, AC-16) | plugins/atelier/lib/branches.mjs:211 | corrigé (81d156d), reporté de la tranche 3 : choix de Didier, la tranche 4 réécrit la sortie texte avec `--delete` |

- Vérifié par le reviewer : 1492/1492 tests, commande lancée sur ce dépôt (0,14 s, clone superficiel : §7 et mesure des 5 s restent à faire sur un clone complet), HEAD détachée et lancement depuis un worktree lié essayés sur des dépôts jetables.
- Idées pour la tranche 4 : `defaultBaseRef` résolu deux fois (`lib/cli/branches.mjs:62`, 3 appels git en double) ; `--delete --json` rend un texte sur stderr au lieu d'un objet JSON (bouchon de la tranche 3, AC-12) ; `assertUnavailable` ne vérifie pas `referenceBranch` et `remote` à `null` (à ajouter à la réouverture des tests) ; `commitAll` double `commitFiles` dans `test/helpers-branches.mjs`.

## Revue 1 : tranche 4 : 2026-12-10
- Commit revu : bb654f7
- Base : 78e18a3 (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD7. L'ADR 0029 proposé exige une preuve de contenu pour signaler ou supprimer une branche, sans l'exception de la règle 6 (chantier `abandoned`, « supprimable à la main », `-D` sur demande nommée) | docs/work-items/FEAT-100-nettoyer-branches-locales/adr/0029-branche-supprimable-sur-preuve-de-contenu.md:10 | corrigé (6fd7d78) : exception ajoutée à la Décision de l'ADR |
| RD8. `process.exit(1)` juste après l'écriture du résultat peut tronquer la sortie `--json` (écriture asynchrone sur un pipe sous macOS) | plugins/atelier/lib/cli/branches.mjs:125 | corrigé (dac19da) : `process.exitCode = 1` |
| RD9. `-D` est le cas par défaut de `deletionFlag` : toute raison autre que `no-work-item-contained` partirait en `-D` | plugins/atelier/lib/branches.mjs:224 | corrigé (dac19da) : table fermée qui lève une erreur sur une raison inconnue, sans test (les tests restent figés) |
| RD10. La sortie de `--delete` ne donne pas le commit de la branche supprimée : un `-D` regretté est difficile à défaire | plugins/atelier/lib/cli/branches.mjs:117 | corrigé (dac19da) : `supprimée : <branche> (était <hash court>)` en sortie texte ; JSON inchangé |

- RD6 (repris) vérifié réglé par 81d156d. Vérifié par le reviewer : 1511/1511 tests, gel intact depuis 9a64a20, check-commits vert, commande sur ce dépôt en 0,27 s.
- Choix de Didier (2026-12-10) : corriger RD7 à RD10.
- Idées non retenues : import en double dans `test/branches-git.test.mjs:6` (à fondre si les tests sont rouverts) ; ternaire redondant `lib/cli/branches.mjs:92` ; lignes d'échec de `--delete` sur stderr ; code de sortie de `--delete` calculé par une fonction pure ; rappel des branches « supprimables à la main » laissées par `--delete` sans nom ; `parseArguments` dépend de l'ordre des arguments.

## Revue 2 : tranche 4 : 2026-12-10
- Commit revu : c01cfd7
- Base : 78e18a3 (slice_base)
- Corrections depuis la revue 1 : dac19da, 6fd7d78

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD11. Avec la table fermée de RD9, `deletionFlag` est appelé dans la boucle : une raison inconnue lèverait après avoir supprimé les branches précédentes, sans leur rapport `(était <hash>)` | plugins/atelier/lib/cli/branches.mjs:118 | corrigé (b71f60a) : drapeaux calculés avant la première suppression, sans test (tests figés) ; choix de Didier |

- RD7 à RD10 vérifiés corrigés, dont `--delete` lancé sur un dépôt jetable (`branchesWorld`) : `supprimée : … (était <hash>)`, code 1 et « Rien n'a été supprimé. » sur un refus.
- Idée non retenue : lire le hash par `%(objectname:short)` dans le `for-each-ref` déjà lancé au lieu d'un `rev-parse` par branche supprimée (il serait lu plus tôt).

## Revue 3 : tranche 4 : 2026-12-10
- Commit revu : 9d2e833
- Base : 78e18a3 (slice_base)
- Corrections depuis la revue 2 : b71f60a

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- RD11 vérifié corrigé : une raison inconnue lève avant le premier `git branch`. Tests inchangés depuis le gel, 70 tests `branches*` verts.


## Revue 1 : tranche 5 : 2026-12-10
- Commit revu : abdc7d0
- Base : 42de4cb (slice_base) ; diff propre à la tranche : 4483707..abdc7d0 (main fusionné en 4483707)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD12. La skill supprime avec `--json`, qui ne rend pas le commit de la branche supprimée : le `(était <hash>)` de RD10 n'apparaît jamais par `/atelier:branches` | plugins/atelier/skills/branches/SKILL.md:45 | corrigé (1b3ea22) |
| RD13. Lecture incomplète du résultat de `--delete` : branches non visées (`deleted: false`, `error: null`), `unavailable` ou erreur sur la sortie d'erreur non traités | plugins/atelier/skills/branches/SKILL.md:47 | corrigé (1b3ea22) |
| RD14. Noms de branche et remote passés au shell sans règle de citation | plugins/atelier/skills/branches/SKILL.md:24 | corrigé (1b3ea22) |
| RD15. Limites de `atelier branches` absentes de la page Garanties et limites du site | site/reference/limites.md | corrigé (1b3ea22) |
| RD16. La skill montre `atelier branches --delete <branche>` sans dire comment la faire lancer, alors que l'utilisateur ne tape pas la CLI | plugins/atelier/skills/branches/SKILL.md:34 | corrigé (1b3ea22) |

- Vérifié par le reviewer : 1580/1580 tests, plugin validé, check-commits vert, AC-15 couvert par la skill, AC-18 satisfait sur main, fusion 4483707 sans fichier de FEAT-100.
- Choix de Didier (2026-12-10) : corriger RD12 par l'ajout de `commit` aux entrées de `--delete --json` (option a), et RD13 à RD16.
- Idées retenues avec ces corrections : justification fausse de l'ordre `--json --delete` dans decisions.md ; dire pourquoi une branche nommée est gardée avant de s'arrêter quand tout est gardé.
- Idées non retenues : préciser « demande-lui lesquelles » ; relayer `upstream.ahead` ; citer `/atelier:branches` dans sessions.md et limites.md (ancienne branche) ; `disable-model-invocation` ; FEAT-77 et FEAT-88 devront passer au-dessus de 0.30.0 si FEAT-100 fusionne d'abord ; libellé « à supprimer à la main » de l'AC-12 d'EPIC-73 à reprendre par FEAT-91.

## Revue 2 : tranche 5 : 2026-12-10
- Commit revu : 8448b76
- Base : 42de4cb (slice_base) ; diff propre à la tranche : 4483707..8448b76
- Corrections depuis la revue 1 : 1b3ea22, 8448b76

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD17. Le hash de la branche supprimée est rangé deux fois dans `deleteBranches` (`commit` de l'outcome et `Map` pour `formatDeletion`) | plugins/atelier/lib/cli/branches.mjs:115 | corrigé (aa77b73) |
| RD18. `limites.md` présente la restauration par `git branch <nom> <commit>` comme toujours possible, alors que `git gc` peut élaguer le commit | site/reference/limites.md:45 | corrigé (aa77b73) |

- RD12 à RD16 vérifiés corrigés : 72/72 tests `branches*`, gel intact (lignes ajoutées seulement), check-commits vert.
- Idées non retenues : commentaire d'en-tête de `branches-delete.test.mjs` sans `commit` (gel) ; amendement d'AC-12 pour citer `commit` ; apostrophes dans les commandes seulement affichées.
- Choix de Didier (2026-12-10) : corriger RD17 et RD18.

## Revue 3 : tranche 5 : 2026-12-10
- Commit revu : e57d9ff
- Base : 42de4cb (slice_base) ; diff propre à la tranche : 4483707..e57d9ff
- Corrections depuis la revue 2 : aa77b73

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD19. `formatDeletion` reçoit encore le hash par un second paramètre, copie de `result.branches[].commit` : la redondance visée par RD17 est déplacée dans le contrat de la fonction pure | plugins/atelier/lib/branches.mjs:246 | corrigé (d4bdb7b) |

- RD17 et RD18 vérifiés corrigés : 72/72 tests `branches*`, sortie texte inchangée, check-commits vert.
- Idée non retenue : aucun test ne vérifie la sortie texte `(était <hash>)` de `--delete`.
- Choix de Didier (2026-12-10) : corriger RD19.

## Revue 4 : tranche 5 : 2026-12-10
- Commit revu : 086c6d2
- Base : 42de4cb (slice_base) ; diff propre à la tranche : 4483707..086c6d2
- Corrections depuis la revue 3 : d4bdb7b, 086c6d2

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- RD19 vérifié corrigé : sortie texte inchangée, 1582/1582 tests, check-commits vert.

## Revue 1 : chantier : 2026-12-10
- Commit revu : 14cf332
- Base : db214d1 (`git merge-base HEAD origin/main`, après la fusion de main 14cf332)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD20. §7 confronté au dépôt réel (poste de Didier, 62 branches, 2,7 s : §6 tenu) : 17 branches de chantiers `done` gardées « fichiers différents » parce que la branche locale est en retard sur sa distante (travail poussé depuis une autre copie, PR fusionnée par squash) ; 16 pointes sur 17 sont ancêtres de la tête de leur PR | docs/work-items/FEAT-100-nettoyer-branches-locales/spec.md §7 | corrigé (d89f7c1), après spec amendée (a35e739 : preuve par la distante, règle 9, AC-20 ; fetch sans `--prune`, AC-15) et tests 71e3bbf, 77d4ce2 (choix de Didier, 2026-12-10 ; vérifié par la revue 2 du chantier) |
| RD21. L'AC-12 d'EPIC-73 décrit encore, pour les refs distantes, le diff net depuis la base commune, que l'ADR 0029 écarte ; FEAT-91 écrira ses tests à partir de cet AC | docs/work-items/EPIC-73-tableau-de-bord-chantiers/spec.md:61 | corrigé (8ad7d9d, amendement de l'AC-12 d'EPIC-73, accord de Didier) |
| RD22. Le login du propriétaire du dépôt sert de préfixe de branche dans les fixtures des tests | plugins/atelier/test/branches-delete.test.mjs:32 | exception acceptée : Didier, 2026-12-10 : un login de dépôt, déjà `author` de plugin.json, n'est pas un nom de personne au sens de la règle |
| RD23. L'aide d'argument de la skill dit « branche à supprimer à la main » au lieu de « supprimable à la main » (libellé corrigé par RD6 ailleurs) | plugins/atelier/skills/branches/SKILL.md:3 | corrigé (3cc97ee) |

- Informations :
  - `plan.md` décrit encore le diff à trois points, la version 0.26.0 et les fixtures dans `helpers.mjs` : écarts journalisés dans `decisions.md`.
  - La note de version de `decisions.md` (« main est en 0.27.0 ») est périmée ; 0.30.0 reste juste (main en 0.29.0).
  - `specWorkItemId` (`lib/merge-commit.mjs:108`) est exporté sans usage hors de son module ni test direct (gardé pour FEAT-90).
  - Avec `--json`, une erreur d'usage ou une branche courante sans commit n'écrit pas d'objet JSON (`lib/cli/branches.mjs:83`, `:98`) ; la skill traite ce cas.
  - L'ADR 0029 proposé est conforme au code.
  - AC-18 tenu sur `origin/main`.
- Choix de Didier (2026-12-10) : recommandations suivies (RD20 a, RD21 a, RD22 b, RD23 corrigé), puis, au vu de la confrontation, la preuve par la distante.

## Revue 2 : chantier : 2026-12-10
- Commit revu : 9c89d0d
- Base : db214d1 (`git merge-base HEAD origin/main`) ; diff des corrections : 14cf332..9c89d0d
- Corrections depuis la revue 1 : 3cc97ee, 8ad7d9d, a35e739, 71e3bbf, 77d4ce2, d89f7c1, 9c89d0d

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB2. La preuve par la distante relance un `git log` par branche locale : deux branches qui suivent la même distante, ou une branche qui suit une branche locale déjà comparée, relisent la même ref, au-delà de la borne de l'ADR 0025 (un appel par ref) ; la ligne « Coût » de l'ADR 0029 devient fausse | plugins/atelier/lib/cli/merge-commit.mjs:54 | corrigé (3ed1e8d : cache par ref partagé entre les deux passages ; test 5d8f229 ; ligne « Coût » de l'ADR 0029 corrigée) |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD24. Le commentaire de `contentDeliveries` dit la `ref` distante, alors qu'elle peut être une branche locale depuis OB3 | plugins/atelier/lib/cli/merge-commit.mjs:31 | corrigé (3ed1e8d) |
| RD25. Le §2 de la spec ne dit pas que la règle 9 supprime par `-D` et parle de « points 1 à 8 » | docs/work-items/FEAT-100-nettoyer-branches-locales/spec.md:44 | spec amendée : §2 (règle 9 → `-D`, enrichissement de l'AC-12 d'EPIC-73), accord de Didier |
| RD26. `git fetch` sans `--prune` élague quand même si `fetch.prune` ou `remote.<nom>.prune` est réglé | plugins/atelier/skills/branches/SKILL.md:24 | corrigé (3ed1e8d : `git fetch --no-prune`, skill et site) |
| RD27. Le sujet du commit 8ad7d9d porte `[EPIC-73]` (amendement de l'EPIC parent fait sur cette branche) : `check-commits` le refuse | commit 8ad7d9d | exception acceptée : Didier, 2026-12-10 : le sujet nomme à juste titre le chantier dont le document change ; réécrire l'historique périmerait les revues, et le squash l'efface de main |

- Informations :
  - RD20 réglé par a35e739, 71e3bbf, 77d4ce2, d89f7c1, 9c89d0d ; AC-15 tenu à la relecture du skill ; ADR 0029 conforme au code, hors sa ligne « Coût » (RB2).
  - Le choix de `-D` pour `delivered-upstream` n'est observable par aucun test (`-d` réussirait aussi) : seule la table fermée `DELETION_FLAGS` le garantit (OD21).
  - L'AC-12 d'EPIC-73 amendé ne reprend pas la troisième preuve de l'ADR 0029 pour les refs distantes : plus étroit, donc conforme.
  - Un nouveau code de raison ne change pas `schemaVersion` (ADR 0024 par analogie, RD12).
  - La confrontation §7 de l'AC-20 reste à rejouer sur le poste de Didier pour voir les 16 branches attendues « livrée par sa distante ».
- Choix de Didier (2026-12-10) : recommandations suivies (RB2, RD24, RD26 corrigés ; RD25 amendement ; RD27 exception acceptée), puis une revue 3 courte.

## Revue 3 : chantier : 2026-12-10
- Commit revu : 2202fbe
- Base : db214d1 (`git merge-base HEAD origin/main`) ; diff des corrections : 9c89d0d..2202fbe
- Corrections depuis la revue 2 : 5d8f229, 241801f, 3ed1e8d, 2202fbe

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD28. Le commentaire de `parseMergeBases` et son champ `commits` (`lines.slice(-count)`) sont faux depuis RB2 : `count` compte les paires, pas les commits | plugins/atelier/lib/merge-commit.mjs:82 | corrigé (2e99dab : `commits` = lignes qui suivent les paires, lu par `contentDeliveries`) |

- Informations :
  - RB2, RD24, RD25, RD26 réglés ; ligne « Coût » de l'ADR 0029 conforme au code ; 1680/1680 tests ; check-commits : seul 8ad7d9d (exception RD27).
  - Cache vérifié à la lecture : ref sans base, même ref avec deux commits de fusion (sans test, cas rare), ordre des hashs, aucune ref nouvelle.
  - Le second passage refait un `rev-parse` des commits déjà résolus : un appel de plus quel que soit le nombre de branches, dans la borne de l'ADR 0025.

