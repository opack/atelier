# Revue : TEC-95 Sortir les recettes git des skills vers la CLI

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors. -->

## Revue 1 : tranche 1 : 2026-12-08
- Commit revu : ca8a94d
- Base : b1af9dd (merge-base avec `main`)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Limites de la lecture contraires au texte signé d'AC-2, consignées sans amendement (OD1, OD2, OD6, OD7) | `spec.md:40`, `spec.md:67`, `plugins/atelier/lib/test-names.mjs:278` | spec amendée (aa80517) : `t.test` illisible à nom littéral, limites connues de la lecture nommées au § 3 et dans AC-2 comme écarts consignés dans `decisions.md` |
| RD2. Identifiant non ASCII : `prétest('x')` lu comme un test établi, sans motif | `plugins/atelier/lib/test-names.mjs:120-121` | reporté (tranche 2) : classe Unicode (`\p{L}`, `\p{N}`) comme `test/helpers-source.mjs`, avec un test ajouté en tranche 2 (AC-2), plutôt qu'une cinquième réouverture des tests de la tranche 1 |
| RD3. Deux lecteurs lexicaux de JS, sans décision consignée | `plugins/atelier/lib/test-names.mjs:66-142`, `plugins/atelier/test/helpers-source.mjs:57-58` | corrigé (f9c8957) : limite documentée dans `decisions.md` (contrats différents, `lib/` n'importe pas `test/`, fusion à proposer à TEC-96 ou à un REF), verdict du relecteur suivi |
| RD4. Coût (environ 15 s) et couplage de l'oracle | `plugins/atelier/test/test-names.test.mjs:179-196`, `plugins/atelier/test/helpers-node-test-recorder.mjs:55-75` | corrigé (f9c8957) : coût et couplage assumés et documentés dans `decisions.md`, à mesurer et transmettre à EPIC-55, verdict du relecteur suivi |

- Bilan de la revue : aucun bloquant ; RD1 par amendement, RD2 reporté à la tranche 2, RD3 et RD4 documentés.

## Revue 2 : tranche 1 : 2026-12-08
- Commit revu : a8c357b
- Base : b1af9dd (merge-base avec `main`)
- Corrections depuis la revue 1 : f9c8957, aa80517, a8c357b (documents seulement ; `atelier checks` non repassé, machine saturée par d'autres suites, dernier vert sur ca8a94d, code inchangé, écart accepté par l'utilisateur)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1 (repris). Liste des limites connues amendée incomplète : déclaration dans `${…}`, `t.test` hors appel direct (`t['test']`, alias), division après `++` / `--` lue comme une regex | `spec.md:40`, `spec.md:67`, `plugins/atelier/lib/test-names.mjs:69-73`, `:92`, `:278` | reporté (tranche 2) : code de `${…}` et de `++` / `--` corrigé avec RD2, tests ajoutés sous AC-2, correction reportée à la main dans `test/helpers-source.mjs` ; dans l'amendement d'avant la tranche 2, la spec cesse d'énumérer les limites et renvoie à `decisions.md`, seule liste tenue, où s'ajoutent le sous-test indirect et `++` / `--` |

- Bilan de la revue : aucun bloquant ; RD3 et RD4 réglés ; RD1 réglé en partie (`t.test` à nom littéral exact), le reste reporté à la tranche 2 avec RD2.

## Revue 1 : tranche 2 : 2026-12-08
- Commit revu : 3be5d61
- Base : 199c9f7 (`slice_base`)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD2 (repris). Identifiant non ASCII : `prétest('x')` lu comme un test établi | `plugins/atelier/lib/test-names.mjs:121-122` | corrigé (e5129f2), reporté de la tranche 2 : identifiants en `\p{L}` / `\p{N}`, test sous AC-2 (82c9cd3) ; marques combinantes consignées comme limite (OD11) |
| RD1 (repris). Liste des limites amendée incomplète : `${…}`, `t.test` indirect, division après `++` / `--` | `plugins/atelier/lib/test-names.mjs:71`, `:131-133`, `:149-153` | corrigé (e5129f2), reporté de la tranche 2 : `${…}` signalé, `++` / `--` corrigés dans les deux lecteurs (82c9cd3 pour `test/helpers-source.mjs`), sous-test indirect consigné (fccb8f0), spec qui renvoie à `decisions.md` (c829a0f) |
| RD5. Fins de ligne : la comparaison « fichier identique » porte sur les sources brutes, un fichier CRLF sur le disque et LF dans git passe pour modifié | `plugins/atelier/lib/new-tests.mjs:50` | corrigé (ca920c9) : fins de ligne normalisées avant la comparaison, test ajouté (67be66e) |
| RD6. Collision de clés : le séparateur ` > ` confond `describe('a > b')` et `describe('a') > describe('b')` | `plugins/atelier/lib/new-tests.mjs:8`, `:12` | corrigé (ca920c9) : clé de comparaison distincte du nom affiché, test ajouté (67be66e) ; collision résiduelle par `\0` corrigée sous RD7 |

- Bilan de la revue : aucun bloquant ; RD1 et RD2 réglés ; RD5 et RD6 à corriger dans la fonction pure (tests rouverts), relance prévue.

## Revue 2 : tranche 2 : 2026-12-08
- Commit revu : ca920c9
- Base : 199c9f7 (`slice_base`)
- Corrections depuis la revue 1 : 67be66e, ca920c9

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD7. Commentaire de la clé inexact : un nom peut contenir `\0`, la clé jointe par ce caractère peut encore entrer en collision | `plugins/atelier/lib/new-tests.mjs:12-13` | corrigé (cc6f365) : clé construite par `JSON.stringify`, sans collision possible |

- Bilan de la revue : aucun bloquant ; RD5 et RD6 réglés ; RD7, causé par la correction de RD6, corrigé d'une ligne.

## Revue 1 : tranche 3 : 2026-12-09
- Commit revu : d91b47c
- Base : 7906141 (`slice_base`)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD8. Motif `git` : le message ne garde que « Command failed: git … » et perd la cause donnée par git | `plugins/atelier/lib/cli/new-tests.mjs:40`, `:63` | reporté (tranche 4) : première ligne du stderr de git dans le message, avec un test, la tranche reprenant la commande et ses tests |
| RD9. Avertissement de `workItemBase` perdu : parent EPIC introuvable ou cycle `rel_parent` donnent en silence la branche par défaut comme base | `plugins/atelier/lib/cli/new-tests.mjs:33`, `plugins/atelier/lib/cli/integration.mjs:44-47` | reporté (tranche 4) : `warning` exposé dans la sortie JSON, avec un test ; la prose de `write-tests` (tranche 5) l'affiche |
| RD10. Liste des branches candidates recopiée en dur dans le message `default-branch-unknown` | `plugins/atelier/lib/cli/new-tests.mjs:39` | reporté (tranche 4) : message construit depuis `BASE_REF_CANDIDATES` |
| RD11. Fichier de tests `new-tests-start.test.mjs` créé pour un domaine dont le fichier est sous 400 lignes | `plugins/atelier/test/new-tests-start.test.mjs:1` | reporté (tranche 4) : tests déplacés à l'identique dans `new-tests.test.mjs` à l'écriture des tests de la tranche 4, sans réouverture |
| RD12. `ENTRY_PREFIX` double `ENTRY_START` | `plugins/atelier/lib/tdd.mjs:99`, `plugins/atelier/lib/spec.mjs:208` | reporté (tranche 4) : variante tolérante exportée depuis `spec.mjs` |

- Bilan de la revue : aucun bloquant ; AC-1 couvert ; les cinq points touchent la commande ou ses tests que la tranche 4 reprend : reportés en tranche 4, accord de l'utilisateur.

## Revue 1 : tranche 4 : 2026-12-09
- Commit revu : 28c5aa3
- Base : d91b47c (`slice_base`)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD8 (repris). Motif `git` : le message perd la cause donnée par git | `plugins/atelier/lib/cli/new-tests.mjs:35-38`, `:55` | corrigé (28c5aa3), reporté de la tranche 3 : motif `merge-base-missing`, première ligne du stderr de git ; tests 14fd08a, 8fbe49b |
| RD9 (repris). Avertissement de la base perdu | `plugins/atelier/lib/cli/new-tests.mjs:111` | corrigé (28c5aa3), reporté de la tranche 3 : `warning` dans la sortie JSON ; test 14fd08a |
| RD10 (repris). Liste des branches candidates recopiée en dur | `plugins/atelier/lib/cli/new-tests.mjs`, `plugins/atelier/lib/cli/integration.mjs` | corrigé (28c5aa3), reporté de la tranche 3 : messages construits depuis `BASE_REF_CANDIDATE_NAMES` |
| RD11 (repris). Fichier de tests `new-tests-start.test.mjs` en trop | `plugins/atelier/test/new-tests.test.mjs:203-238` | corrigé (14fd08a), reporté de la tranche 3 : tests déplacés à l'identique, ancien fichier supprimé |
| RD12 (repris). `ENTRY_PREFIX` double `ENTRY_START` | `plugins/atelier/lib/spec.mjs:211`, `plugins/atelier/lib/tdd.mjs:100` | corrigé (28c5aa3), reporté de la tranche 3 : `ENTRY_START_OPTIONAL_DASH` exporté par `spec.mjs` |
| RD13. Contrat de sortie du plan en retard : ni `merge-base-missing` ni `warning` | `docs/work-items/TEC-95-recettes-git-cli/plan.md:7` | corrigé (bd40435) |
| RD14. Deux messages recopient une liste incomplète des branches candidates | `plugins/atelier/lib/cli/conventions.mjs:106`, `plugins/atelier/lib/cli/integration.mjs:136` | corrigé (fbd1ffd) : messages construits depuis `BASE_REF_CANDIDATE_NAMES` |
| RD15. Règle OD9 décidée dans `lib/cli/`, pas dans une fonction pure | `plugins/atelier/lib/cli/new-tests.mjs:104-109` | exception acceptée (Didier, 2026-12-09) : verdict suivi, réouverture disproportionnée ; consignée (bd40435), à rapatrier si un second appelant apparaît |
| RD16. Un fichier de test lien symbolique est lu de deux façons | `plugins/atelier/lib/cli/new-tests.mjs:77`, `:91` | corrigé (bd40435) : limite documentée dans `decisions.md` |
| RD17. Message `git` tiré d'une ligne `warning:` ; forme courte de la base partielle | `plugins/atelier/lib/cli/new-tests.mjs:35-38`, `:55` | corrigé (fbd1ffd) : ligne `fatal:` ou `error:` d'abord, `shortRef` partagée |
| RD18. Imports en double dans deux fichiers de tests figés | `plugins/atelier/test/new-tests.test.mjs:3-4`, `plugins/atelier/test/new-tests-lists.test.mjs:4-5` | exception acceptée (Didier, 2026-12-09) : verdict suivi, sans effet, à fusionner à une prochaine réouverture |

- Bilan de la revue : aucun bloquant ; RD8 à RD12 réglés ; RD13, RD14, RD16, RD17 corrigés ; RD15 et RD18 acceptés.

## Revue 2 : tranche 4 : 2026-12-09
- Commit revu : fbd1ffd (relance de la revue 1, commit 28c5aa3 ; corrections bd40435, fbd1ffd)
- Base : d91b47c (`slice_base`)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD19. `shortRef` double `shortRefName` de `lib/common.mjs` | `plugins/atelier/lib/cli/identifiers.mjs:51-54` | corrigé (303b53c) : `shortRef` retirée, `shortRefName` utilisée |

- Bilan de la revue : corrections de la revue 1 justes et complètes ; aucun bloquant ; RD19 corrigé.

## Revue 1 : tranche 5 : 2026-12-09
- Commit revu : 1ac2f0a
- Base : 303b53c (`slice_base`)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD20. Le tableau AC-6 tasse en une ligne les cas du choix de la base (§2 de `review`) | `docs/work-items/TEC-95-recettes-git-cli/review.md:156` | corrigé (bc9d645) : trois lignes, chacune avec les tests de `integration.test.mjs` et `integration-git.test.mjs` qui la couvrent |
| RD21. `supervision.md` parle encore d'une seule liste | `site/fondations/supervision.md:58` | corrigé (418fa62) : les deux listes de `atelier new-tests --json` |
| RD22. Les codes de `reasons` ne sont expliqués nulle part | `plugins/atelier/agents/test-reviewer.md:13` | corrigé (418fa62) : motif indicatif, la règle de relecture vaut quel qu'il soit |
| RD23. Une entrée de `decisions.md` citée par AC-6 dit le contraire du code depuis OD17 | `docs/work-items/TEC-95-recettes-git-cli/decisions.md:132` | corrigé (bc9d645) : entrée datée qui annule la phrase par renvoi à OD17 |

- Bilan de la revue : aucun bloquant ; RD20 à RD23 corrigés.

## Revue 2 : tranche 5 : 2026-12-09
- Commit revu : ef7d408 (relance de la revue 1, commit 1ac2f0a ; corrections 418fa62, bc9d645)
- Base : 303b53c (`slice_base`)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD24. Deux lignes ajoutées par RD20 citent `integrationOfBase` au lieu de la fonction qui choisit la base | `docs/work-items/TEC-95-recettes-git-cli/review.md` (tableau AC-6) | corrigé (ad70e71) : `integrationRefChoice` et `baseRefChoiceOf`, test I ajouté au cas « seulement distante » |

- Bilan de la revue : corrections de la revue 1 justes et complètes ; aucun bloquant ; RD24 corrigé.

## Revue 1 : tranche 6 : 2026-12-09
- Commit revu : f0d7906
- Base : ad70e71 (`slice_base`)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB1. L'inventaire oublie deux recettes qui déduisent une valeur de git (`amend` l. 21, `init` l. 90) | `docs/work-items/TEC-95-recettes-git-cli/decisions.md` (inventaire) | corrigé (b48723f) : deux lignes au tableau, sort TEC-96, comptes passés à 28 et 25 |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RB1 corrigé ; ADR 0026, fusion de `main` et version 0.25.0 conformes.

## Revue 2 : tranche 6 : 2026-12-09
- Commit revu : b48723f (relance de la revue 1, commit f0d7906 ; correction b48723f)
- Base : ad70e71 (`slice_base`)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB2. L'inventaire oublie `init/SKILL.md:41` (conventions tirées des branches et de `git log`) | `docs/work-items/TEC-95-recettes-git-cli/decisions.md` (inventaire) | corrigé (634ffbf) : ajouté à la ligne de `init:95`, même sort ; compte passé à 29 |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD25. `init:90` décrit comme le remote du compagnon, c'est celui du projet | `docs/work-items/TEC-95-recettes-git-cli/decisions.md` (inventaire) | corrigé (634ffbf) |
| RD26. Deux lignes ajoutées par RB1 cassent l'ordre du tableau | `docs/work-items/TEC-95-recettes-git-cli/decisions.md` (inventaire) | corrigé (634ffbf) : `amend` après `review:34`, `init:83` avant `init:90` |

- Bilan de la revue : RB1 vérifié ; RB2, RD25 et RD26 corrigés.

## Revue 1 : chantier : 2026-12-09
- Commit revu : 425faca
- Base : 899271c (merge-base avec `main`)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB3. L'écart « test figé renommé » exigé par AC-2 n'est pas consigné | `docs/work-items/TEC-95-recettes-git-cli/decisions.md` | corrigé (d65b917) : entrée datée, conséquence et option écartée |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD27. `plan.md` ne décrit plus le code livré (noms de fonctions, fichiers touchés) | `docs/work-items/TEC-95-recettes-git-cli/plan.md:5`, `:12`, `:15` | corrigé (d65b917) |
| RD28. Liste des limites connues incomplète sur le site | `site/reference/commandes.md:54` | corrigé (3b8bba4) : test déclaré par un utilitaire, lien symbolique |
| RD29. `CLAUDE.md` renvoie à l'ADR 0002, remplacé | `CLAUDE.md:9`, `:23-24` | corrigé (55daa53) : ADR 0026 accepté (6413ac7), renvois passés à 0026, règle sur git ajoutée aux Conventions |

- Bilan de la revue : les 9 AC atteints ; RB3 et RD27 à RD29 corrigés. ADR 0026 relu (AD1 corrigé, AD2 écarté, voir `decisions.md`) et accepté par l'utilisateur.

## Revue 2 : chantier : 2026-12-09
- Commit revu : dcf4345 (relance de la revue 1, commit 425faca ; corrections 3b8bba4, d65b917, 6413ac7, 55daa53)
- Base : 899271c (merge-base avec `main`)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD30. `plan.md` cite `lib/integration.mjs`, que le chantier n'a pas modifié | `docs/work-items/TEC-95-recettes-git-cli/plan.md:16` | corrigé (50cb0d9) |
| RD31. L'acceptation de l'ADR 0026 est tracée « par Claude » (nom git du conteneur) | `docs/work-items/TEC-95-recettes-git-cli/decisions.md:204` | corrigé (50cb0d9) : « Opack », comme les signatures ; cause renvoyée à FIX-104 |

- Bilan de la revue : corrections de la revue 1 justes et complètes ; RD30 et RD31 corrigés ; `lib/band.mjs:4` garde la mention de l'ADR 0002 (dérogation historique réénoncée par 0026).

## Comparaison prose contre code (AC-6)

Prose supprimée : la puce « liste des seuls tests écrits depuis le dernier gel » de `plugins/atelier/skills/write-tests/SKILL.md` à `HEAD` avant la tranche 5 (définition, point de départ, recette, transmission). Code qui la remplace : `plugins/atelier/lib/new-tests.mjs` (`newTests`, `testsStartOf`), `plugins/atelier/lib/cli/new-tests.mjs` (`commandNewTests`, `testsStartOfWorkItem`, `testFilesAt`, `testFilesOfWorkingTree`), `plugins/atelier/lib/tdd.mjs` (`reopeningStartOf`), `plugins/atelier/lib/cli/integration.mjs` (`baseRefChoiceOf`, `workItemBaseOf`). Tests : `plugins/atelier/test/new-tests.test.mjs` (N), `new-tests-lists.test.mjs` (L), `new-tests-command.test.mjs` (C), `integration.test.mjs` (I), `integration-git.test.mjs` (G). Ce que la skill garde en prose : la raison de la réouverture transmise au relecteur, l'arrêt (relecteur non lancé, pas de gel) et l'affichage de `warning`.

| Règle de la prose | Code qui la remplace | Test ou décision |
|---|---|---|
| Un test est nouveau si aucun test du même nom n'existe dans aucun fichier de test au point de départ | `lib/new-tests.mjs:newTests` (ensemble `existing` des clés du point de départ) | N : `rend les seuls tests dont le chemin complet n’existait pas au point de départ, avec le fichier et le nom tel qu’il est écrit [TEC-95 AC-2]` |
| Étiquette `[<ID> AC-x]` mise à part ; un test renommé par ajout d'étiquette n'est pas nouveau | `lib/new-tests.mjs:newTests` (`strip`, `keyOf`) | N : `un test auquel on ajoute ou change l’étiquette, au test ou à son describe, n’est pas nouveau [TEC-95 AC-2]` |
| Un test déplacé d'un fichier à un autre (scission comprise) n'est pas nouveau | `lib/new-tests.mjs:newTests` (clé sans le fichier) | N : `un test déplacé d’un fichier à un autre, ou dont le fichier est renommé ou scindé, n’est pas nouveau [TEC-95 AC-2]` |
| Un test existant modifié n'est jamais dans la liste, même si seules des lignes changent | `lib/new-tests.mjs:newTests` (comparaison par nom, jamais par corps) | N : `un test existant dont le corps change n’est pas nouveau et ne met pas son fichier à relire [TEC-95 AC-2]` |
| Point de départ : le hash qui suit « gel quitté : » dans la dernière entrée « tests rouverts » | `lib/new-tests.mjs:testsStartOf`, `lib/tdd.mjs:reopeningStartOf` ; `lib/cli/new-tests.mjs:testsStartOfWorkItem` le rend en entier | N : `une réouverture des tests non suivie d’un regel donne son hash « gel quitté » [TEC-95 AC-1]` ; N : `seule la dernière réouverture compte, et elle l’emporte sur slice_base [TEC-95 AC-1]` ; C : `avec une réouverture en cours : le hash « gel quitté », en entier, plutôt que slice_base [TEC-95 AC-1]` |
| … seulement si aucune entrée « tests regelés » ne la suit | `lib/new-tests.mjs:testsStartOf` (`lastPendingReopening`) | N : `une réouverture suivie d’un regel ne compte plus : slice_base [TEC-95 AC-1]` ; C : `une réouverture suivie d’un regel ne compte plus [TEC-95 AC-1]` |
| Sinon `slice_base` de la spec | `lib/new-tests.mjs:testsStartOf` | C : `avec slice_base : slice_base [TEC-95 AC-1]` |
| Sinon `git merge-base HEAD <base>` (tranche 1, sans `slice_base`) | `lib/new-tests.mjs:testsStartOf` ; `lib/cli/new-tests.mjs:testsStartOfWorkItem` (`git merge-base`) | N : `sans réouverture en cours ni slice_base : le merge-base [TEC-95 AC-1]` ; C : `sans slice_base ni réouverture : le merge-base de HEAD avec la branche par défaut [TEC-95 AC-1]` ; C : `réouverture en tranche 1, sans slice_base : le hash « gel quitté » [TEC-95 AC-1]` |
| La base se choisit comme au §2 de `/atelier:review` pour la tranche 1 (branche d'intégration de l'EPIC, sinon branche par défaut) | `lib/cli/integration.mjs:baseRefChoiceOf`, `workItemBaseOf` (règle commune de `set-reviewed` et `check-commits`) | C : `sans slice_base : le merge-base avec la branche d’intégration [TEC-95 AC-1]` ; C : `le merge-base suit une fusion de la branche par défaut dans la branche du chantier [TEC-95 AC-1]` |
| (Écart) §2 de `review` : la prose s'arrêtait sans `origin/HEAD` et préférait la branche locale | `baseRefChoiceOf` : repli sur `origin/main` puis `main`, préférence pour la branche distante | `decisions.md`, entrée « 2026-12-08 : la base du merge-base est celle de `baseRefOf` » |
| … l'EPIC à branche d'intégration le plus proche parmi les ancêtres ; sans EPIC à l'option, la branche par défaut | `lib/integration.mjs:workItemBase`, lue par `lib/cli/integration.mjs:workItemBaseOf` | I : `EPIC imbriqués : l’EPIC à l’option le plus proche impose sa branche ; un EPIC n’est pas son propre ancêtre [FEAT-21 AC-5]` ; I : `sans EPIC ancêtre, ou avec des EPIC ancêtres sans l’option ou à no : la branche par défaut [FEAT-21 AC-1]` |
| … entre la branche locale et la distante, la plus avancée (celle qui contient l'autre) | `lib/integration.mjs:integrationRefChoice`, `lib/cli/integration.mjs:baseRefChoiceOf` (ascendance) | I : `la plus avancée quand l’une contient l’autre, une erreur nommant la branche sinon [FEAT-21 AC-6]` ; G : `locale en retard sur la distante : la distante sert de base [FEAT-21 AC-6]` ; G : `distante en retard sur la locale : la locale sert de base [FEAT-21 AC-6]` |
| … la distante quand la locale n'existe pas | `lib/integration.mjs:integrationRefChoice` | G : `seulement distante : la branche de suivi sert de base [FEAT-21 AC-6]` ; I : `la plus avancée quand l’une contient l’autre, une erreur nommant la branche sinon [FEAT-21 AC-6]` |
| Branche d'intégration absente ou divergée : la prose renvoyait au §2 de `review` (arrêt) | `lib/cli/new-tests.mjs:testsStartOfWorkItem` (`integration-missing`, `integration-diverged`) | C : `branche d’intégration absente : erreur integration-missing [TEC-95 AC-1]` ; C : `branche d’intégration divergée de son remote : erreur integration-diverged [TEC-95 AC-1]` |
| Si `workItem.baseBranch` vaut `null` (branche par défaut inconnue), arrêt : le relecteur n'est pas lancé, les tests ne sont pas figés | `lib/cli/new-tests.mjs:testsStartOfWorkItem` (`default-branch-unknown`, code 2) ; l'arrêt lui-même est dans la skill (AC-3) | C : `branche par défaut introuvable : erreur default-branch-unknown, même avec slice_base [TEC-95 AC-1]` ; l'arrêt, vérifié par la revue du chantier (AC-3) |
| … dans ce dernier cas seulement (merge-base) : la prose ne s'arrêtait pas avec une réouverture ou `slice_base` | le code établit toujours le merge-base : l'erreur vaut aussi avec `slice_base` (amendement du 2026-12-08, AC-1 : « le merge-base … ne peut pas être établi ») | C : `branche par défaut introuvable : erreur default-branch-unknown, même avec slice_base [TEC-95 AC-1]` |
| … recommander `git remote set-head origin --auto` | le message d'erreur nomme les branches candidates ; la recommandation reste en prose dans la skill | C : `branche par défaut introuvable : erreur default-branch-unknown, même avec slice_base [TEC-95 AC-1]` (motif et message) |
| Recette à la racine du code (`codeRoot`), pas dans un compagnon | `lib/cli/new-tests.mjs:commandNewTests` (`findProjectRoot`) | L : `les tests sont lus dans le dépôt du code, jamais dans le compagnon [TEC-95 AC-2]` |
| Fichiers de test : `git diff --no-renames --name-only <départ>` plus `git ls-files --others --exclude-standard`, filtrés par `testPaths` | `lib/cli/new-tests.mjs:testFilesOfWorkingTree` (`ls-files --cached --others --exclude-standard`, filtre `testPaths`) ; un fichier inchangé est écarté par `newTests` | L : `un test ajouté, non commité, dans un fichier suivi est nouveau, avec son chemin relatif à la racine du code [TEC-95 AC-2]` ; L : `un fichier hors des chemins de test n’est jamais lu, même s’il déclare des tests [TEC-95 AC-2]` ; N : `un fichier identique à sa version au point de départ ou au merge-base n’est jamais à relire en entier, même illisible [TEC-95 AC-2]` ; `decisions.md`, entrée « 2026-12-09 : listes réelles de la commande new-tests » (arbre de travail lu par `ls-files`, sans `diff`) |
| … fichiers non suivis : le fichier entier est lu | `lib/cli/new-tests.mjs:testFilesOfWorkingTree` (lus sur le disque) | L : `un test d’un fichier non suivi est nouveau ; un fichier de test non suivi illisible est à relire en entier [TEC-95 AC-2]` ; N : `un test ajouté dans un fichier absent du point de départ (non suivi ou nouveau) est nouveau [TEC-95 AC-2]` |
| … fichiers suivis : déclarations lues dans le diff `--no-renames` (un fichier renommé ou vidé garde ses déclarations retirées visibles) | pas de diff : `lib/cli/new-tests.mjs:testFilesAt` lit tous les fichiers de test du point de départ et `newTests` compare les arbres ; un fichier renommé ou scindé n'est donc jamais perdu | N : `un test déplacé d’un fichier à un autre, ou dont le fichier est renommé ou scindé, n’est pas nouveau [TEC-95 AC-2]` ; L : `un fichier de test suivi supprimé de l’arbre de travail n’est ni listé ni à relire, sans erreur [TEC-95 AC-2]` ; `decisions.md`, entrée « 2026-12-09 : listes réelles de la commande new-tests » |
| … la même règle du nom pour les fichiers non suivis | `lib/new-tests.mjs:newTests`, une seule fonction pour tout fichier | N : `un test ajouté dans un fichier absent du point de départ (non suivi ou nouveau) est nouveau [TEC-95 AC-2]` |
| `--exclude-standard` : un fichier non suivi et ignoré par git n'est pas listé | `lib/cli/new-tests.mjs:testFilesOfWorkingTree` (même option) | `decisions.md`, entrée « 2026-12-09 : contrôle de surapprentissage de la tranche 4 », limite connue de la prose comme du code (fichier ignoré dans aucune liste) |
| « Sans cette clé » : `testPaths` absent de `.claude/atelier.json`, repli sur les fichiers de test du projet repérés au §0 | `lib/common.mjs` : `testPaths` a une valeur par défaut, que lit `requireConfig` ; plus de repérage par l'agent | Aucun test ne nomme ce cas : tous ceux des listes tournent sans clé `testPaths` (valeur par défaut), par exemple L : `un test ajouté, non commité, dans un fichier suivi est nouveau, avec son chemin relatif à la racine du code [TEC-95 AC-2]`. `decisions.md`, entrée « 2026-12-09 : prose de la tranche 5 » |
| Transmettre toujours la liste, « aucun » si elle est vide | `lib/new-tests.mjs:newTests` rend des listes vides ; la skill dit de les transmettre toujours | N : `une liste vide quand rien n’est nouveau [TEC-95 AC-2]` ; L : `rien de nouveau : listes vides, code 0, distinctes d’une erreur [TEC-95 AC-2]` |
| Au regel, transmettre la raison de la réouverture | inchangé : reste dans la skill, aucun calcul git | sans objet (aucune valeur déduite de git) |
