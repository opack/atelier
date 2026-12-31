# Revue : TEC-96 Valeurs git des skills et du reviewer rendues par la CLI

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors. -->

## Revue 1 : tranche 1 : 2026-12-09
- Commit revu : e9e8b15 (relevé et ADR 0028 proposé, documents seuls)
- Base : 8eda450 (merge-base avec main)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Refus du cas sans issue non délimité (status, bandeau, hooks, push du compagnon) | decisions.md:20, adr/0028:22 | corrigé (febc089) : la fonction rend l'absence de choix ; seules les commandes qui jugent refusent ; le push du compagnon avertit (ADR 0018) |
| RD2. Branche par défaut inconnue : forme du push et garde de follow-ups | decisions.md:25, :51-54 | corrigé (febc089) : forme « inconnue » sans push ; follow-ups close refuse |
| RD3. Lecteurs de la branche par défaut absents du relevé ; l'ADR interdirait refsToExclude | decisions.md:23-25, adr/0028:23 | corrigé (febc089) : lecteurs listés ; la locale ne désigne plus la branche par défaut mais reste exclue |
| RD4. `origin` en dur dans write-tests/SKILL.md:103, hors relevé | skills/write-tests/SKILL.md:103 | corrigé (febc089) : ajouté à l'entrée 15 ; prose corrigée avec les messages de new-tests (tranche 1, voir RD10) |
| RD5. « L'utilisateur décide » sans moyen de décider | adr/0028:22 | corrigé (febc089) : le message nomme les remotes et la sortie (renommer en origin ou régler un suivi), sans option nouvelle |
| RD6. L'ADR joint deux décisions séparables | adr/0028:1 | corrigé (febc089) : option moins chère, accord Didier : un seul ADR, le Contexte dit que la fin du repli local dépend de l'ADR 0011 et sera réexaminée avec lui |
| RD7. Imprécisions du relevé (baseRefOf, ready.mjs, EPIC en erreur, branche d'un sous-EPIC) | decisions.md:18, :40, :50 | corrigé (febc089) |
| RD8. Incise obscure et frontière avec l'ADR 0020 | adr/0028:20-21 | corrigé (febc089) : incise reformulée ; lectures sur tous les remotes hors de la règle |

- Bilan de la revue : 8 points à discuter, tous corrigés dans le relevé et l'ADR (accord Didier). La tranche ne livrant que des documents du chantier, `set-reviewed` la refuserait (« tranche vide ») : tranche 1 fusionnée avec la tranche 2 (choix Didier), validation après le code.

## Revue 2 : tranche 1 : 2026-12-09
- Commit revu : febc089
- Base : 8eda450 (merge-base avec main)
- Corrections depuis la revue 1 : febc089

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB1. Tranche 1 annoncée en TDD par le plan, mais `slice_tdd: no` dans la spec | spec.md:15, plan.md:20 | corrigé (bcc38a7) : `atelier set-tdd yes`, conforme au choix de Didier |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD9. Conséquence de la décision ADR 0028 dans l'ancienne numérotation | decisions.md:84 | corrigé (bcc38a7) |
| RD10. Prose de `write-tests` (RD4) attribuée à aucune tranche | plan.md:15, :20, review.md | corrigé (bcc38a7) : `write-tests` dans le plan, tranche 1 ; cellule de RD4 corrigée |
| RD11. AC-1 et AC-7 dans une tranche TDD sans moyen de vérification dit | plan.md:20 | corrigé (bcc38a7) : AC-1 par la revue, AC-7 par `atelier adr list`, tests pour AC-2 seulement |
| RD12. Le 3e point de la Décision de l'ADR ramène tout à « branche par défaut inconnue » | adr/0028:22 | corrigé (bcc38a7) : push non fait avec avertissement et question à l'utilisateur ajoutés |

- Bilan de la revue : RB1 et RD9 à RD12, tous causés par les corrections de la revue 1 et par la fusion des tranches, corrigés. Relevé et ADR jugés conformes au code. Validation de la tranche après son code (tranche vide sinon).

Idées (sans traitement) : conseiller `git remote set-head <R> --auto` dans le message « branche par défaut inconnue » ; `site/reference/limites.md` et `commandes.md` citent `origin/main` et la liste des candidats : à revoir en tranche 6 ; nommer dans l'entrée 15 les messages construits avec `BASE_REF_CANDIDATE_NAMES`.

## Revue 3 : tranche 1 : 2026-12-09
- Commit revu : 34574c7 (code de la règle du remote, premier passage sur le code et les tests)
- Base : 8eda450 (merge-base avec main)
- Corrections depuis la revue 2 : tranche fusionnée avec l'ex-tranche 2 ; tests e751a2f, 54bb9ec (gel 447e979) ; code 3d7e3ad ; decisions 34574c7

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD13. Refus « plusieurs remotes sans choix » : le conseil de régler un suivi est inopérant pour la branche par défaut | lib/remote.mjs:26, adr/0028:22, decisions.md:20 | corrigé (240ca52) : message selon le contexte (`default` : renommage seul ; `branch` : renommage ou suivi), ADR et relevé alignés (accord Didier) ; test ajouté (cf83737) |
| RD14. `new-tests` classe « remote non choisi » en `integration-missing` | lib/cli/new-tests.mjs:48 | corrigé (240ca52) : motif `remote-unchosen`, cité par write-tests et le site ; test ajouté (cf83737) |
| RD15. Tests des commandes rangés dans `remote-git.test.mjs`, à l'inverse du plan, sans entrée de décision | test/remote-git.test.mjs, plan.md:12 | corrigé (entrée de decisions.md, revue 3) : emplacement fixé pour les tranches suivantes, TEC-102 et TEC-105 |
| RD16. Repli sans `<R>/HEAD` exercé ou non selon la version de git | test/remote-git.test.mjs:76-87, :178-196 | test ajouté (cf83737) : `<R>/HEAD` retiré par `git remote set-head <R> -d` |

- Bilan de la revue : aucun bloquant, 4 points à discuter traités (accord Didier). Tests rouverts (db12723) et regelés (cf83737). Contrôle de surapprentissage des corrections : OD7 (conseil de suivi sans la branche locale) corrigé dans 240ca52.

Idées (sans traitement) : rendre `remoteName` obligatoire dans `integrationRefChoice` en tranche 2, avec la réouverture d'OD5 ; `cli/ready.mjs` construit `null/<branche>` sans remote (sans effet) ; `formatReady` peut écrire `undefined/<branche>` si la table manque ; l'entrée OD2 annonce des refus testés pour `set-reviewed` et `close-check` que seul `check-commits` teste.

## Revue 4 : tranche 1 : 2026-12-09
- Commit revu : 0c746b5
- Base : 8eda450 (merge-base avec main)
- Corrections depuis la revue 3 : db12723, cf83737 (gel b78e673), 240ca52, 0c746b5

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD17. Le conseil de suivi échoue sans branche d'intégration locale ou poussée sur le remote visé | lib/remote.mjs:35-37 | corrigé (6e7242c, test 6b2845c), reporté de la tranche 1 : alternative `git branch --track <b> <remote>/<b>` (revue 1 de la tranche 2) |
| RD18. Forme « branche nommée » du conseil (OD7) couverte par aucun test | lib/remote.mjs:35-36, test/remote.test.mjs:52-57 | corrigé (test 6b2845c), reporté de la tranche 1 : assertion avec la branche nommée `epic/EPIC-1-x` (revue 1 de la tranche 2) |

- Bilan de la revue : RD13 à RD16 et OD7 vérifiés corrigés ; RD17 et RD18, nés d'OD7, reportés à la tranche 2, qui rouvre déjà les tests pour OD5. Tranche validée par Didier.

Idée (sans traitement) : dans l'avertissement du push du compagnon, placer « (dans le dépôt compagnon) » avant la commande, à reprendre en tranche 2.

## Revue 1 : tranche 2 : 2026-12-09
- Commit revu : 1363bf4
- Base : 0c746b5 (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD19. Le message `default-branch-unknown` conseille `git fetch` et `set-head`, inopérants quand la branche par défaut est inconnue faute de remote choisi | lib/remote.mjs:56-58, lib/cli/remote-command.mjs:26 | corrigé (927e3d4), reporté de la tranche 3 : conseil limité au cas où un remote est choisi pour la branche par défaut, testé dans remote-command.test.mjs |
| RD20. `new` §3.1 ne pose plus de question avec plusieurs remotes sans choix, sans entrée de décision ; libellé faux en HEAD détaché | skills/new/SKILL.md:40, decisions.md (entrée 1), adr/0028:22 | corrigé (c3f5708) : entrée de decisions.md (revue 1 de la tranche 2), entrée 1 du relevé et ADR 0028 alignés, cas détaché reformulé (accord Didier) |
| RD21. Tests de `atelier remote` dans `remote-command.test.mjs`, contre la consigne de RD15 | test/remote-command.test.mjs:1, decisions.md (revue 3, RD15) | corrigé (entrée de decisions.md, revue 1 de la tranche 2) : une commande nouvelle propre au remote a son `remote-<commande>.test.mjs`, `remote-git.test.mjs` garde la règle appliquée par les commandes existantes (accord Didier) |

- Bilan de la revue : aucun bloquant ; RD17 et RD18, repris de la tranche 1, vérifiés corrigés ; RD20 et RD21 corrigés par les documents, RD19 reporté à la tranche 3.

AC-5, prose supprimée de la tranche et ce qui la remplace (relevé du reviewer) :
- remote suivi par la branche courante, sinon `origin`, sinon l'unique : `remoteChoice` (`project.remote`), tests de `remote-command` et `remote.test` ;
- plusieurs remotes sans issue : `remote: null`, `push.reason` `remote-unchosen` et `push.message`, test « plusieurs remotes sans origin ni suivi », plus de question (decisions, RD20) ;
- sans remote, ni fetch ni push : `no-remote`, test « aucun remote » ;
- remote et absence de remote du compagnon : `companion.remote`, `companion.remotes`, tests « le compagnon a ses propres remotes », « compagnon sans remote » ;
- forme du push (`HEAD:<distante>`, sinon `-u <R> <b>`, jamais sur la branche par défaut) : `pushPlan`, tests de `remote-command` ; suivi d'un remote qui n'est plus celui de la règle ignoré (decisions, build de la tranche 2), non testé (OD13) ;
- branche par défaut inconnue : pas de push (relevé, règle 8 ; test « branche par défaut inconnue ») ;
- HEAD détaché : `detached`, test « HEAD détaché » ;
- push du revert en compagnon (`follow-ups`) : `companion.push.args` = `pushPlan`, comme `commit-docs` (OD8) ;
- remote exploitable d'`init` : `usable` (`repositoryKeys`), tests « remote https », « chemins locaux », « aucun remote » ;
- `git remote add origin` d'`init` : `git remote add <nom> <url>` (decisions, OD11) ;
- `fetch --all` de `list` et `follow-ups` laissé en prose (relevé, règle 9).

Idées (sans traitement) : `remoteReport` relit `branch.<b>.remote` déjà lu par `remoteOfBranch` ; `usable` calculé pour le compagnon sans lecteur ; étiquette AC-5 des tests de `remote-command` trompeuse (AC-5 vérifié par la revue) ; `atelier remote` sur un `atelier.json` illisible donne une trace brute ; `remoteName` obligatoire dans `integrationRefChoice` (avec OD13).

## Revue 2 : tranche 2 : 2026-12-09
- Commit revu : 436833b
- Base : 0c746b5 (slice_base)
- Corrections depuis la revue 1 : c3f5708, 436833b

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD22. En HEAD détaché avec plusieurs remotes sans choix, `new` §3.1 ne dit pas quoi régler, alors que l'ADR 0028 et decisions.md disent que la skill relaie un message qui le dit | skills/new/SKILL.md:40, adr/0028:22, decisions.md:20 et :140, lib/remote.mjs:52 | corrigé (927e3d4), reporté de la tranche 3 : `pushPlan` rend en HEAD détaché sans remote choisi un message qui nomme les remotes, testé dans remote-command.test.mjs ; prose de `new` §3.1 alignée |

- Bilan de la revue : RD20 et RD21 vérifiés corrigés ; RD22, né de la correction de RD20, reporté à la tranche 3 avec RD19. Tranche validée par Didier.

Idées (sans traitement) : `review/SKILL.md:34` cite encore `refs/remotes/origin/HEAD` en dur (prose de la tranche 3) ; l'entrée RD15 de decisions.md pourrait renvoyer à la précision de RD21.

## Revue 1 : tranche 3 : 2026-12-10
- Commit revu : faee083
- Base : 436833b (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD23. `atelier base --json` rend `mergeBase: null` sans erreur quand `git merge-base` échoue (clone superficiel, aucun ancêtre commun) : `review` §2 ne prévoit pas ce cas | lib/cli/integration.mjs:182-188, skills/review/SKILL.md:30 | corrigé (b0ffdcd, test 830bca8), reporté de la tranche 3 : `base.error` `merge-base-missing` avec un message, un test et une phrase de `review` §2, à la réouverture des tests de la tranche 4 avec OD19 (accord Didier) |
| RD24. La phrase de `new` §3 sur `atelier base --parent` sans `--json` n'existe que pour le motif de `docs.test.mjs` (FEAT-21), et cette forme n'a plus de lecteur | skills/new/SKILL.md:42, test/docs.test.mjs:54-55, lib/cli/integration.mjs:211-227 | corrigé (b0ffdcd, tests 830bca8 et 1e3c512), reporté de la tranche 3 : `docs.test.mjs` exige `atelier base --json`, phrase retirée, forme sans `--json` retirée de la CLI (ADR 0011), à la réouverture des tests de la tranche 4 (accord Didier) |
| RD25. Trois trous dans la prose de `close` : fetch sans seconde lecture de la base (sous-EPIC), `git fetch` sur un remote qui peut valoir `null`, EPIC absent de `epics` | skills/close/SKILL.md:23, :25, :28 | corrigé (828a180) (accord Didier) |

- Bilan de la revue : aucun bloquant ; RD19 et RD22, repris de la tranche 2, vérifiés corrigés (927e3d4) ; OD12 réglé ; RD25 corrigé, RD23 et RD24 reportés à la tranche 4.

Idées (sans traitement) : le message `missing` de `integrationAction` (lib/integration.mjs:104) dit `git fetch` sans nommer le remote ; `new` §3 ne dit pas où lire que la branche courante est la branche par défaut (`defaultBranch.branch`) ; le filtre `endsWith('/' + branch)` d'`openIntegrationEpics` accepterait `x/epic/EPIC-1-…`.

## Revue 2 : tranche 3 : 2026-12-10
- Commit revu : 828a180
- Base : 436833b (slice_base)
- Corrections depuis la revue 1 : 828a180

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD26. Correction de RD25 incomplète : le fetch de la branche d'intégration d'un EPIC (`remote` de son entrée dans `epics`) reste sans la réserve « quand il est renseigné », alors que ce `remote` vaut `null` sans remote | skills/close/SKILL.md:23 | corrigé (9bb4be5) : réserve ajoutée, et l'arrêt « EPIC absent de `epics` » vaut aussi à la seconde lecture (idée de la revue reprise) (accord Didier) |

- Bilan de la revue : RD25 vérifié corrigé pour deux trous sur trois ; RD26 né de cette correction.

Idée (sans traitement) : à la seconde lecture après le fetch, l'EPIC peut disparaître de `epics` (version distante passée à `done`) ; la phrase « si l'EPIC n'y figure pas » ne dit pas qu'elle vaut aussi pour cette relecture.

## Revue 3 : tranche 3 : 2026-12-10
- Commit revu : 9bb4be5
- Base : 436833b (slice_base)
- Corrections depuis la revue 2 : 9bb4be5

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD26 vérifié corrigé, sans régression.

Idée (sans traitement) : `new` §3 cite pour `error` des `epics` « divergée ou introuvable », sans le cas `remote-unchosen` que `close` cite ; `error.message` est relayé de toute façon.

## Revue 1 : tranche 4 : 2026-12-10
- Commit revu : 4abc0b1
- Base : 6895f44 (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD27. Le message `merge-base-missing` de `new-tests` cite la ref complète (`refs/remotes/origin/HEAD`) depuis la mise en commun d'OD22 | lib/cli/integration.mjs:24, lib/cli/new-tests.mjs:54 | corrigé (47a3209) : `mergeBaseOf` passe le nom court au message ; assertion à ajouter à la réouverture des tests de la tranche 5 (accord Didier) |
| RD28. La garde d'OD17 (version retenue sans `integration_branch` : EPIC non listé) n'a pas de test | lib/integration.mjs:162, test/integration-base.test.mjs | corrigé (e01bc3d), reporté de la tranche 4 : test `integration-base.test.mjs` (version retenue sans `integration_branch`), vérifié par la revue 1 de la tranche 5 |
| RD29. « pousse comme au §3 » renvoie au §3 de `/atelier:use` alors que `close` et `plan` ont chacune un §3 | skills/close/SKILL.md:20, skills/plan/SKILL.md:50 | corrigé (47a3209) : « comme au §3 de `/atelier:use` » (accord Didier) |
| RD30. `plan` §6 pousse deux fois, la seconde avec un `<remote>` déduit par la skill (ADR 0026) | skills/plan/SKILL.md:50 | corrigé (47a3209) : un seul push, celui du §3 de `/atelier:use` (`project.push.args`), même sans spec à commiter ; la suite « `plan` §6 déduit `<remote>` » de decisions.md est retirée (accord Didier) |

- RD23 et RD24 (reportés de la tranche 3) : réglés par b0ffdcd, tests 830bca8 et 1e3c512 ; leurs cellules de la tranche 3 sont réécrites. OD14, OD16, OD18, OD19 couverts ; OD17 en partie (RD28).

## Revue 2 : tranche 4 : 2026-12-10
- Commit revu : b3dd289
- Base : 6895f44 (slice_base)
- Corrections depuis la revue 1 : 47a3209, b3dd289

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD31. En compagnon, `plan` §6 ne pousse plus la branche d'intégration de l'EPIC : le §3 de `/atelier:use` s'arrête en compagnon (régression de la correction de RD30) | skills/plan/SKILL.md:50, skills/use/SKILL.md:40 | corrigé (cd3930a) : `plan` §6 pousse la branche par `project.push.args` selon les cas du §3 de `/atelier:use`, y compris en compagnon, et dit si le push échoue (accord Didier) |

- Bilan de la revue : RD27, RD29 et RD30 vérifiés corrigés ; traitements consignés cohérents.

## Revue 3 : tranche 4 : 2026-12-10
- Commit revu : ca095e2
- Base : 6895f44 (slice_base)
- Corrections depuis la revue 2 : cd3930a, ca095e2

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD32. Aucun test ne vérifie `project.push` d'`atelier remote --json` en compagnon, dont dépend `plan` §6 depuis RD31 | test/remote-command.test.mjs:165, skills/plan/SKILL.md:50 | corrigé (e01bc3d), reporté de la tranche 4 : test `remote-command.test.mjs` (compagnon, `epic/…` et branche par défaut), vérifié par la revue 1 de la tranche 5 |

- Bilan de la revue : RD31 vérifié corrigé, sans régression.

## Revue 1 : tranche 5 : 2026-12-10
- Commit revu : 43c3bb9
- Base : ca095e2 (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD33. `project.uncommittedCode` d'`atelier repo-state` ne suit pas la règle de `set-reviewed` : `.claude/**` non commité passe `review` §1 puis `set-reviewed` refuse | lib/repo-state.mjs:13, lib/cli/repo-state.mjs:33, skills/review/SKILL.md:27 | corrigé (824480c) : `reviewCodeFiles` pour `uncommittedCode`, sans `settings.local.json` en compagnon ; tests 179519c (accord Didier) |
| RD34. Le prompt du reviewer ne limite plus la mesure de taille aux fichiers de code ou de tests | agents/reviewer.md:28 | corrigé (824480c) (accord Didier) |
| RD35. Le commentaire de `parseMergeLog` décrit un autre format et une autre forme de retour | lib/review-measures.mjs:68 | corrigé (824480c) (accord Didier) |

- Points repris : RD28 et RD32 réglés par e01bc3d (traitement écrit dans la revue 3 de la tranche 4).
- AC-5 : relevé complet (avec les tests) dans la revue 2 de la tranche 5 (RD36).

## Revue 2 : tranche 5 : 2026-12-10
- Commit revu : ccc2ed7
- Base : ca095e2 (slice_base)
- Corrections depuis la revue 1 : b32a617, 179519c, a8ce3d5, 824480c, 5db68a0

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD36. Le relevé AC-5 de la revue 1 de la tranche 5 ne cite aucun test | review.md (revue 1 de la tranche 5) | corrigé (relevé ci-dessous, commit de cette revue) (accord Didier) |
| RD37. Le commentaire figé de `repo-state.test.mjs` dit encore que `uncommittedCode` trie comme `use`, faux depuis RD33 | test/repo-state.test.mjs:135 | corrigé (ba5b4b2), reporté de la tranche 5 : commentaire corrigé au build de la tranche 6 sans réouverture (`reopen-tests` refuse une tranche « TDD : non »), entrée dans decisions.md (accord Didier) |

- RD33, RD34, RD35 et OD31 vérifiés corrigés, sans régression.

Relevé AC-5 de la tranche 5 (prose retirée, remplaçant, test ; tests dans `test/review-measures.test.mjs` sauf mention) :
- `reviewer.md` l. 28, lignes à la base et dans `HEAD`, ancien chemin d'un renommage, fichier créé à 0 ligne (`git show … \| wc -l`, `--find-renames`) : `parseNameStatus`, `linesAt`, `countLines`, `measuredFiles` ; tests « fichier ajouté, modifié, supprimé, renommé… » et « dernière ligne sans saut de ligne : comptée comme wc -l… ».
- Ni Markdown, ni JSON : `isMeasured` ; test « Markdown et JSON écartés… ». Binaires écartés : OD30, test « fichier binaire écarté de files… ».
- Code ou tests seulement, fichiers générés écartés : laissés au jugement du reviewer (prose de `reviewer.md:28`, RD34).
- Seuil de 400 lignes (franchi, ou grossit au-delà) : `sizeVerdict` ; test « seuil de 400 lignes… ».
- Base sans ancêtre commun avec `HEAD` : OD28, test « base sans ancêtre commun avec HEAD… ». Commande en échec, signalée sans mesure à la main : test « sans --json, sans --base ou avec une base qui n'est pas un commit… ».
- `reviewer.md` l. 50, fusions au premier parent dans l'ordre, branche par défaut reconnue à son second parent et non au message (`git log --first-parent --merges`, `merge-base --is-ancestor`) : `parseMergeLog`, `mergeOrigin` ; tests « fusion d'un enfant puis de la branche par défaut… », « un message qui nomme la branche par défaut ne suffit pas… », « aucune fusion depuis la base… ».
- Branche par défaut sur le remote de la règle (ADR 0028) : test « branche par défaut sur le remote de la règle… » ; inconnue (`from: null`, `warning`) : test « branche par défaut inconnue… ». Fusion faite dans un enfant : OD29, test « fusion faite dans un enfant… ».
- `review` §1, code non commité (« les documents du chantier mis à part ») : `project.uncommittedCode` par `reviewCodeFiles` ; tests `repo-state.test.mjs` « le code non commité, sans les documents du chantier, les freePaths ni .atelier », « .claude/** non commité compte comme code… », « mode compagnon : docs/work-items… », « sans configuration d'atelier (init) : uncommittedCode vaut null… » ; `review.test.mjs` « leaves .claude/settings.local.json out in companion mode… ».

## Revue 1 : tranche 6 : 2026-12-10
- Commit revu : 9e6b614
- Base : ccc2ed7 (slice_base) ; fusion de `main` 8b1c47c revue par sa résolution (`git show --remerge-diff`)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD38. `limites.md` prête à `status`, au bandeau, à `base` et à `list --ready` des refus et des affichages qu'ils n'ont pas, et omet `branches` | site/reference/limites.md:112 | corrigé (32d98ae) : refus de `check-commits` et `branches`, de `close-check` pour un `SPIKE` et de `set-reviewed` pour une branche d'intégration illisible en tranche 1 (précisé par RD42) ; erreur dans le JSON de `base` ; avertissement de `list --ready` ; `baseBranch: null` de `status --json` (accord Didier) |
| RD39. `commandes.md` : `base.ref` local sans remote, `companion: null` de `repo-state` (plusieurs compagnons, dossier hors git), valeurs de `spec.reason` d'`use --json`, `push.message` en HEAD détaché | site/reference/commandes.md:41, 44, 45, 46 | corrigé (32d98ae) (accord Didier) |
| RD40. Aucun test d'`atelier branches` avec plusieurs remotes sans `origin`, comportement changé par la fusion de `main` | test/branches-git.test.mjs:219 | test ajouté : « deux remotes sans origin : indisponible no-reference… » dans `branches-git.test.mjs` (accord Didier) |
| RD41. `decisions.md` écarte le remote du modèle de la vue d'ensemble au motif d'une rupture de contrat que l'ADR 0024 ne prévoit pas | decisions.md (entrée tranche 6), lib/overview-page.mjs:37 | corrigé (32d98ae) : raison réécrite dans `decisions.md` ; ajout de `remote` à la cause `base-unavailable` inscrit en suite du bilan (option 2, choix Didier) |

- Point repris : RD37 réglé (commentaire de `test/repo-state.test.mjs` corrigé au build de la tranche 6, ba5b4b2).
- Informations :
  - `npm test` 1818/1818 en local ; CI de la PR à vérifier (Windows, Node 22/24).
  - Test figé de FEAT-100 modifié par choix de Didier : assertion juste au regard de l'ADR 0028 (`upstream/main`, remote `upstream`).
  - Résolution de la fusion 8b1c47c conforme (ADR 0026, 0028, 0029, 0033) ; `remoteOfReference` supprimé sans perte.
  - `grep` des `origin` dans `lib/` : seul `DEFAULT_REMOTE` (lib/remote.mjs:5) et des exemples en commentaire.
  - ADR 0028 encore proposé : à accepter par `/atelier:adr` avant clôture (AC-7).
  - Les messages de la CLI tutoient (`remoteRefusalMessage`) alors que le site vouvoie : cohérent avec les autres messages de la CLI.

## Revue 2 : tranche 6 : 2026-12-10
- Commit revu : 32d98ae
- Base : ccc2ed7 (slice_base)
- Corrections depuis la revue 1 : 32d98ae (code, site, test), decisions.md et review.md dans le commit de la revue

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD42. `limites.md` dit encore que `set-reviewed` et `close-check` refusent avec plusieurs remotes sans `origin`, vrai seulement pour un `SPIKE` ou une branche d'intégration illisible en tranche 1 | site/reference/limites.md:112, review.md (RD38) | corrigé (32d98ae) : phrase du site et cellule de RD38 alignées sur le code (accord Didier) |

- RD38, RD39, RD40, RD41 vérifiés corrigés, sans régression ; RD40 discriminant (un remote choisi au hasard le ferait échouer).
- Informations :
  - Forme : puces des informations de la revue 1 indentées, ligne du test de RD40 corrigée (219) ; commentaire de `pushPlan` (lib/remote.mjs:52) aligné sur `detached` avec message.
  - ADR 0028 encore proposé : à accepter par `/atelier:adr` avant clôture (AC-7).

## Revue 1 : chantier : 2026-12-10
- Commit revu : be9665a
- Base : origin/main, base de fusion b057d8d (`atelier base --json`) ; code venu de `main` (8b1c47c) non relu

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB2. AC-5 : pas de comparaison prose / code avec ses tests pour les tranches 3 et 4 | review.md (revues des tranches 3 et 4) | corrigé (relevé ci-dessous, commit de cette revue) (accord Didier) |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD43. Un EPIC `abandoned` n'est jamais testé dans `epics` (seul `done` l'est) | lib/integration.mjs:164, test/integration-base.test.mjs:225 | test ajouté (39844e0) : `integration-base-closed-epics.test.mjs`, rouge si seul `done` est écarté (accord Didier) |
| RD44. Le conseil « `git fetch R` puis `set-head` » est écrit deux fois | lib/remote.mjs:64, lib/cli/integration.mjs:173 | corrigé (68e631f) : `defaultBranchUnknownAdvice` (accord Didier) |
| RD45. `close` §1 laisse la skill juger seule si la branche de l'EPIC existe | plugins/atelier/skills/close/SKILL.md:23 | corrigé (d35430e, d01d79a) : `git switch`, puis création si git répond qu'elle n'existe pas ; entrée de `decisions.md` (option a, accord Didier) |
| RD46. `decisions.md` et l'ADR 0028 annoncent des refus de `set-reviewed` et `close-check` que le code ne fait pas | decisions.md:20, :110 ; adr/0028-regle-du-remote.md:22 | corrigé (d01d79a) : entrée datée sur la portée réelle des refus, ADR précisé avant son acceptation (option a, accord Didier) |
| RD47. Le choix de la ref d'intégration est codé deux fois (`list --ready` et `base`) | lib/cli/ready.mjs:15-34, lib/cli/integration.mjs:55-113 | reporté (suite du bilan, pour TEC-102) : raison des deux copies dans `decisions.md` (d01d79a) (option b, accord Didier) |
| RD48. `new` §3 et `close` §1 ne disent pas où lire si la branche courante est la branche par défaut | plugins/atelier/skills/new/SKILL.md:45, plugins/atelier/skills/close/SKILL.md:23 | corrigé (d35430e) : `project.branch` d'`atelier remote --json` comparé à `defaultBranch.branch` d'`atelier base --json` (option a, accord Didier) |

- Relevé AC-5 des tranches 3 et 4 (RB2), règle par règle, avec les tests qui la couvrent :
  - `new` §3, EPIC ouverts : `git branch -a '*epic/*'` + `git show` → `openIntegrationEpics`, sur toutes les branches (relevé 5). Tests `integration-base.test.mjs` « lus sur toutes les branches… done là, écartés », « …l'option déclarée sur main mais retirée… » (RD28), « la version de l'arbre décide… » ; compagnon : `integration-base-companion.test.mjs` ; EPIC en erreur listé : « un EPIC ouvert dont la branche d'intégration a divergé… » ; `abandoned` : `integration-base-closed-epics.test.mjs` (RD43).
  - `new` §3, point de départ avec parent (la plus avancée, ou la seule) : `baseRefChoiceOf`. Tests « …lue sur SON remote… et la plus avancée », « branche d'intégration locale en avance… », « divergée… », « …n'existe ni en local ni sur son remote… » ; parent introuvable : « --parent d'un EPIC introuvable… ».
  - `new`, sans parent, branche par défaut « à jour » → `<R>/<défaut>` après fetch (relevé 6). Test « --no-parent : la branche par défaut distante… ».
  - `review` §2 : merge-base → `mergeBase`, test « sans parent, sans origin… base de fusion » ; « locale d'abord » → distante (relevé 4) ; indice `symbolic-ref` → message `default-branch-unknown`, test « branche par défaut sans remote choisi… code 0 » ; base sans ancêtre commun : `integration-base-merge-base.test.mjs` (3 tests).
  - `close` l. 23, 25, 28 : branche d'EPIC créée depuis `base.ref`, tests `--parent` et `--no-parent` ; branche existante : `git switch` puis création (RD45, git juge, sans test : aucune valeur rendue par la CLI) ; fusion de la branche par défaut par sa distante (relevé 7), assertion `defaultBranch` de « …lue sur SON remote… » ; base du SPIKE : `remote-git.test.mjs` « close-check : SPIKE sans parent… ».
  - `use` §2 : `status --porcelain` + `diff HEAD` → `specCommitDecision`. Tests `pointer-use.test.mjs` « seul branch: diffère… », « autres lignes… », « spec non suivie… », « en compagnon… », « branch: déjà dans HEAD avec une autre valeur… », les deux tests CRLF (OD20).
  - `use` §3, branche par défaut (`symbolic-ref`, puis main, master sur le remote) → `defaultBranchCandidates`. Tests `remote.test.mjs` « sur le remote retenu : <R>/HEAD, puis <R>/main… », `remote-command.test.mjs` « branche courante = branche par défaut désignée par <R>/HEAD (trunk)… » ; décision « branche courante = branche par défaut » de `new` et `close` : RD48.
  - `review` §1, dernier commit poussé → `pushed`. Tests `repo-state.test.mjs` « branche qui suit une branche distante… », « branche sans suivi… », « aucun remote, ou HEAD détaché… », « …poussée sans -u sous son nom… » (OD21).
  - `init` C1, configuration du compagnon → `configState`. Tests « commitée puis inchangée, modifiée, ou retirée… », « jamais commitée… », « seulement ajoutée à l'index… », « deux remotes… companion vaut null ».
- Informations :
  - `review-measures --json --base b057d8d` : aucun fichier `crosses-limit` ni `grows-over-limit` ; `check-commits` code 0 ; `grep origin` dans `lib/` : seul `DEFAULT_REMOTE`.
  - `integrationRefChoice` garde `DEFAULT_REMOTE` par défaut pour le test figé FEAT-47 AC-14 (consigné au build de la tranche 1).
  - `integrationAction('missing')` conseille `git fetch` sans nommer le remote.
  - `remoteReport` relit `branch.<b>.remote`, déjà lu par `remoteOfBranch` (lib/cli/remote-command.mjs:16).
  - `headIn` (lib/cli/repo-state.mjs:14-20) a un `catch` muet, acceptable : l'absence de `@{u}` est le seul cas attendu.
  - AC-6 : CI de la PR à vérifier ; AC-7 : ADR 0028 à accepter par `/atelier:adr` avant la clôture.

## Revue 2 : chantier : 2026-12-10
- Commit revu : d01d79a
- Base : origin/main, base de fusion b057d8d
- Corrections depuis la revue 1 : 39844e0, 68e631f, d35430e, d01d79a ; relevé RB2 dans review.md (commit de cette revue)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- RB2, RD43, RD44, RD45, RD46, RD48 vérifiés réglés, sans régression ; RD47 reporté avec sa raison et sa cible (TEC-102).
- Informations :
  - `close` §1 : une branche d'EPIC présente seulement sur le remote est reprise par `git switch` avec suivi du même nom (voulu) ; présente sur plusieurs remotes, git répond « matched multiple » et l'erreur reste bruyante.
  - RD48 : en HEAD détaché avec une branche par défaut inconnue, la comparaison fait créer une branche, le choix prudent.
  - `commitAll` recopié dans le nouveau test, motif antérieur au chantier (9 autres fichiers).
  - Avant la clôture : ADR 0028 à accepter (AC-7), CI de la PR à vérifier (AC-6).
