# Revue : TEC-64 Essai d'atelier sur un dépôt client

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors. -->

## Revue 1 : tranche 1 : 2026-12-09
- Commit revu : e58f0bf
- Base : 8eda450

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Commit 64b187d hors convention (identifiant EPIC-14) | commit 64b187d | exception acceptée (Didier, 2026-12-09) : commit de document de l'EPIC parent (decisions.md d'EPIC-14, rattachement hors plan), sujet exact ; réécrire une branche poussée qui contient une fusion coûterait plus que l'écart |
| RD2. Une « Conséquence » de l'ADR 0020 est devenue fausse | docs/adr/0020-registre-des-compagnons.md:27 | corrigé (7a63e72) : entrée datée dans decisions.md, limite levée par la tranche 1 sauf l'écriture par une commande ; reprise au bilan |
| RD3. Le registre est contrôlé deux fois, le second contrôle ne refuse plus rien | plugins/atelier/lib/cli/write-guard.mjs:161 | corrigé (62a87cf) |
| RD4. Le motif de `stateFileRefusal` n'est plus jamais affiché | plugins/atelier/lib/write-guard.mjs:101 | corrigé (417f18c) |

- Bilan de la revue : aucun bloquant ; 4 points à discuter, traités selon l'arbitrage de Didier.

Idées du reviewer (non retenues comme points) : lien d'ancre au lieu de « voir ci-dessous » dans site/reference/configuration.md:32 ; titre de la section « Limites » de site/projet/compagnon.md:112 ; dire d'où viennent OD1 à OD4 dans decisions.md.

## Revue 2 : tranche 1 : 2026-12-09
- Commit revu : 7a63e72
- Base : 8eda450
- Corrections depuis la revue 1 : 62a87cf, 417f18c, 7a63e72

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD5. L'entrée RD2 de decisions.md dit « seule limite restante » et oublie la limite d'OD3 | docs/work-items/TEC-64-essai-depot-client/decisions.md:36 | corrigé (a46c31a) |

- Bilan de la revue : RD2 à RD4 réglés ; aucun bloquant ; un point à discuter.

Idée du reviewer (non retenue comme point) : site/projet/compagnon.md:112 ne cite pas la limite d'OD3 (erreur de résolution du chemin dans un dépôt muet).

## Revue 3 : tranche 1 : 2026-12-09
- Commit revu : a46c31a
- Base : 8eda450
- Corrections depuis la revue 2 : a46c31a

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD5 réglé ; aucun point nouveau.

## Revue 1 : tranche 2 : 2026-12-09
- Commit revu : 224a10e
- Base : 9f1f6b2

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB1. Sans plan.md (FIX, TEC), les consignes n'ont pas d'endroit où écrire le lien test ↔ critère | plugins/atelier/skills/write-tests/SKILL.md:55 | corrigé (3b3ff9e) |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD6. Le commit « test links » échoue quand implementer ne rend aucune ligne | plugins/atelier/skills/build/SKILL.md:77 | corrigé (3b3ff9e) |
| RD7. plan.md annonce docs-companion.test.mjs, le test livré est docs-test-labels.test.mjs | docs/work-items/TEC-64-essai-depot-client/plan.md:13 | corrigé (bb59043) |

- Bilan de la revue : un bloquant, deux points à discuter, tous corrigés selon l'arbitrage de Didier.

Idées du reviewer : retouches de style retenues par Didier et faites en 3b3ff9e (règle « AC vérifié hors test » en tête dans reviewer.md, redondance de write-tests, double deux-points de build) ; non traitées : écart « une ligne par critère » de la spec contre « une ligne par couple » (OB1, à reprendre au bilan), signaler dans conception.md ou le template plan.md que les lignes du lien vivent sous les tranches, mettre à jour la ligne du plan si un test est renommé avant le gel.

## Revue 2 : tranche 2 : 2026-12-09
- Commit revu : bb59043
- Base : 9f1f6b2
- Corrections depuis la revue 1 : 3b3ff9e, bb59043

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD8. « Chantier sans tranche » ne correspond pas au vocabulaire « chantier à tranche unique » | plugins/atelier/agents/reviewer.md:19 | corrigé (17d252b) |

- Bilan de la revue : RB1, RD6 et RD7 réglés ; un point à discuter, corrigé selon l'arbitrage de Didier.

Idées du reviewer, retenues par Didier et faites en 17d252b : « un chantier sans plan.md » sans exemples limitatifs (un SPIKE en TDD peut n'en avoir aucun) ; plan.md créé en fichier nu, sans le template.

## Revue 3 : tranche 2 : 2026-12-10
- Commit revu : 17d252b
- Base : 9f1f6b2
- Corrections depuis la revue 2 : 17d252b

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD8 réglé ; aucun point nouveau.

Idée du reviewer (non retenue comme point) : site/cycle/tests.md:48 dit « sans le modèle », alors que la page Référence > Templates et les skills disent « template ».

## Revue 1 : tranche 3 : 2026-12-10
- Commit revu : 88ded27
- Base : 17d252b

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD9. L'ADR 0037 ne réénonce pas toute la règle de l'ADR 0011 (compatibilité sans cas réel, critère du cas réel) | adr/0037-rupture-de-format-detectee-et-annoncee.md:7 | corrigé (9e60d24) |
| RD10. « Signaler un ancien format » sans mécanisme : validation stricte ou détection de l'ancienne forme | adr/0037-rupture-de-format-detectee-et-annoncee.md:16 | corrigé (9e60d24) |
| RD11. Liste fermée des formats persistants, sans noms ni emplacements de fichiers | adr/0037-rupture-de-format-detectee-et-annoncee.md:15 | corrigé (9e60d24) |
| RD12. Écarts du code actuel avec l'ADR 0037 tracés nulle part | decisions.md:62 | corrigé (9e60d24) |

- Bilan de la revue : quatre points à discuter, tous corrigés selon l'arbitrage de Didier (validation stricte retenue pour RD10, règles d'usage hypothétique gardées pour RD9, suite Fn annoncée pour RD12).

Idées du reviewer, intégrées en 9e60d24 : « doit être documentée » pour la version des outils ; section « Mise à jour vers X.Y » du site comme lieu de l'annonce ; réécrire un fichier en relançant la commande qui l'écrit n'est pas une migration.

## Revue 2 : tranche 3 : 2026-12-10
- Commit revu : 5794245
- Base : 17d252b
- Corrections depuis la revue 1 : 9e60d24

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD13. Le critère du cas réel permet une double lecture, et le Contexte tait ce que 0037 change | adr/0037-rupture-de-format-detectee-et-annoncee.md:14 | corrigé (eb2bcba) |
| RD14. Le titre ne parle que des formats, plus du repli d'outil ni des usages hypothétiques | adr/0037-rupture-de-format-detectee-et-annoncee.md:1 | corrigé (eb2bcba) |
| RD15. La validation stricte vise des fichiers partagés ou en prose | adr/0037-rupture-de-format-detectee-et-annoncee.md:17 | corrigé (eb2bcba) |
| RD16. Relancer /atelier:init ne réécrit pas un registre refusé par la lecture stricte | adr/0037-rupture-de-format-detectee-et-annoncee.md:17 | corrigé (eb2bcba) |
| RD17. Une Conséquence décrit l'état actuel du code | adr/0037-rupture-de-format-detectee-et-annoncee.md:30 | corrigé (eb2bcba) |

- Bilan de la revue : RD9 à RD12 réglés ; cinq points nouveaux nés de la correction 9e60d24, tous corrigés selon l'arbitrage de Didier (validation graduée selon que le fichier appartient à atelier seul, à un autre outil ou est de la prose).

Idées du reviewer, intégrées en eb2bcba : « aucune correction propre à une ancienne forme » au lieu de « jamais dans le code » ; ligne de RD12 corrigée en decisions.md:62 dans la revue 1.

## Revue 3 : tranche 3 : 2026-12-10
- Commit revu : d72a4e8
- Base : 17d252b
- Corrections depuis la revue 2 : eb2bcba

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD13 à RD17 réglés ; aucun point nouveau.

Idées du reviewer (non retenues comme points) : dire si une ligne non reconnue dans une section lue (une ligne `CA-3` parmi des `AC-n`) est refusée, à tester dans la suite Fn de la tranche 6 ; confirmer à l'acceptation que le numéro 0037 vient d'`atelier adr new`.

## Revue 4 : tranche 3 : 2026-12-10
- Commit revu : e27add6
- Base : 17d252b
- Corrections depuis la revue 3 : 1a1f04c (consignation), acceptation de l'ADR 0037 en tranche 3 (choix de Didier, la tranche était jugée vide), relecture d'acceptation AD1 à AD3, e27add6 (CLAUDE.md)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD18. La ligne de CLAUDE.md omet « changement de sens = changement de forme » et le nom et l'emplacement des fichiers | CLAUDE.md:31 | corrigé (c4502f7) |
| RD19. La trace d'acceptation attribue l'ADR 0037 à « Claude » (user.name du cloud) | decisions.md:71 | corrigé (3b57a57) |

- Bilan de la revue : deux points à discuter, corrigés selon l'arbitrage de Didier.

Idées du reviewer, rangées dans les suites prévues : `.claude/atelier.json` ne refuse pas les clés inconnues (écart de plus pour la suite des écarts de l'ADR 0037) ; `atelier set-reviewed --help` exécute la commande au lieu d'afficher l'aide (incident sans suite : spec remise en état, rien commité) ; le nom de signataire « Claude » en cloud relève de FIX-104.

## Revue 5 : tranche 3 : 2026-12-10
- Commit revu : f21da5c
- Base : 17d252b
- Corrections depuis la revue 4 : c4502f7, 3b57a57

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD18 et RD19 réglés ; aucun point nouveau.

## Revue 1 : tranche 4 : 2026-12-10
- Commit revu : 013da77
- Base : b9838ac (fusion de main 4ebfb64 exclue de la relecture)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD20. La limite du compagnon n'est pas dite dans les skills plan et build, le planner et la page de conception | plugins/atelier/skills/plan/SKILL.md:45 | corrigé (c72cd75) |
| RD21. La lecture des entrées de tranche est recopiée de `planSlices` dans `sliceDeclaredNoCode` | plugins/atelier/lib/slices.mjs:48 | corrigé (c72cd75) |
| RD22. De la logique pure dans `lib/cli/slices.mjs` (`sliceIsDeclaredNoCode`, découpage du journal) | plugins/atelier/lib/cli/slices.mjs:72 | corrigé (c72cd75) |
| RD23. Commentaires devenus faux, exclusion morte de `.atelier/**`, apostrophe droite | plugins/atelier/lib/slices.mjs:213 | corrigé (c72cd75) |
| RD24. AC-4 constaté sur un Envo qui n'était pas propre, écart non nommé | docs/work-items/TEC-64-essai-depot-client/decisions.md:80 | corrigé (5e3b6ee : écart nommé au journal, constat non refait, choix de Didier) |
| RD25. Une déclaration « sans livrable de code » mal placée est ignorée sans que `check-plan` le signale | plugins/atelier/lib/slices.mjs:52 | reporté (suite du bilan) |

- Bilan de la revue : aucun bloquant ; RD20 à RD24 corrigés, RD25 reporté en suite du bilan, selon l'arbitrage de Didier.

Idées du reviewer : `atelier set-tdd yes` n'est pas refusé dans une tranche déclarée (seul `check-plan` l'est) ; le constat d'AC-6 sur `feature/JIRA-9999` est faible par construction (voulu par la spec).

## Revue 2 : tranche 4 : 2026-12-10
- Commit revu : 5e3b6ee
- Base : b9838ac (fusion de main 4ebfb64 exclue de la relecture)
- Corrections depuis la revue 1 : c72cd75, 5e3b6ee

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD20 à RD24 réglés sans régression, RD25 reporté en suite du bilan ; aucun point nouveau.

Idée du reviewer : `commitsOfLog` et `sliceIsDeclaredNoCode` n'ont pas de test unitaire direct (couverts de bout en bout par les tests figés de la tranche).

## Revue 1 : tranche 5 : 2026-12-15
- Commit revu : bc15ded
- Base : edf42b7 (fusion de main 2d554d5 relue sur ses seules résolutions de conflit)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD26. La preuve d'AC-5 ne dit pas d'où vient la convention qui porte l'identifiant dans Envo | docs/work-items/TEC-64-essai-depot-client/decisions.md:129 | corrigé (2c7ec21 : `<ID>` gardé par choix de Didier, suite du bilan sur l'identifiant d'atelier confondu avec un numéro de ticket) |
| RD27. Le journal public recopie le scope de code et un détail du correctif d'Envo | docs/work-items/TEC-64-essai-depot-client/decisions.md:129 | exception acceptée (Didier, 2026-12-15 : l'essentiel est déjà dans la spec, les sujets réels sont la meilleure preuve d'AC-5) |

- Bilan de la revue : aucun bloquant ; RD26 corrigé au journal avec une suite du bilan, RD27 accepté tel quel, selon l'arbitrage de Didier.
- Informations :
  - Les 9 résolutions de conflit de la fusion 2d554d5 (7 fichiers) combinent correctement les deux côtés ; plus aucun littéral `'chantier'` dans la logique ; 1760 tests verts.
  - `atelier review-measures` absente de la CLI de la branche (vient de main, non fusionné) : taille des fichiers non mesurée.
  - AC-7 tenu : entrée de version en tête des constats, friction `/atelier:branches` en compagnon datée et traitée (suite du bilan).
  - Le journal ne dit pas si les liens test ↔ critère du `plan.md` du compagnon ont servi à la revue de FIX-444 (non exigé par AC-5 ni AC-7).

## Revue 2 : tranche 5 : 2026-12-15
- Commit revu : 2c7ec21
- Base : edf42b7 (fusion de main 2d554d5 relue sur ses seules résolutions de conflit)
- Corrections depuis la revue 1 : 2c7ec21

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD26 réglé (citation de l'ADR 0021 exacte, formes par défaut exactes, neutralité du journal non aggravée) ; aucun point nouveau.
- Informations :
  - « Cette convention n'est pas celle d'Envo avant l'essai » ne se vérifie que par Didier (constat de sa part).
  - La suite annoncée par RD26 prolonge la règle de `skills/init/SKILL.md` sur `<ID>` gardé : à écrire en suite Fn au bilan (tranche 6).

## Revue 1 : tranche 6 : 2026-12-15
- Commit revu : 6bbfa94
- Base : 61a101a (fusion de main 6453cb4 relue sur ses résolutions de conflit, version 0.37.0, journal)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD28. Règles d'étiquette du compagnon portées en partie dans `test-writer.md` (REF, `mode` reçu, lignes du plan au compte rendu) | plugins/atelier/agents/test-writer.md:25 | corrigé (f6b0c13) |
| RD29. Le test d'AC-9 ne lit pas `test-writer.md`, seule source des règles d'écriture des tests depuis FEAT-79 | plugins/atelier/test/docs-test-labels.test.mjs:13 | test ajouté (2ad840c : nouveau `describe` sur `agents/test-writer.md`, sans toucher aux lignes existantes, choix de Didier) |

- Bilan de la revue : aucun bloquant ; RD28 et RD29 corrigés selon l'arbitrage de Didier.
- Informations :
  - Les 12 résolutions de conflit de 6453cb4 ne perdent ni ne dénaturent aucun apport de main ni de TEC-64 ; la ligne de `CLAUDE.md` sur l'ADR 0037 (AC-8) est intacte ; AC-10 se fait à la clôture.
  - `test/slices-no-code.test.mjs` (figé, tranche 4) : deux lignes ajoutées (import de `writeReview`, appel en tête d'`assertAccepted`), aucune ligne modifiée, aucune assertion changée.
  - `npm test` : 2 tests de comptage des appels à git rouges (FEAT-88 AC-10, FEAT-89 AC-22), à l'identique sur main seul dans le conteneur cloud : sans lien avec la fusion.
  - 64b187d reste couvert par l'exception acceptée RD1.
  - Si main publie une autre 0.37.0 avant la fusion, remonter la version.

## Revue 2 : tranche 6 : 2026-12-15
- Commit revu : 2ad840c
- Base : 61a101a
- Corrections depuis la revue 1 : f6b0c13, 2ad840c

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD30. Le test ajouté pour RD29 passait déjà avant f6b0c13 : contrôlé ligne par ligne, il ne garde aucune des trois règles ajoutées par RD28 | plugins/atelier/test/docs-test-labels.test.mjs:59 | exception acceptée (Didier, 2026-12-15 : limite connue, le test contrôle ligne par ligne et ne garde pas la clause REF, le `mode` reçu ni les lignes du plan au compte rendu ; risque rattrapé par `test-reviewer` et le contrôle de neutralité avant push chez le client ; durcir un test sur un texte irait contre la règle d'EPIC-55) |

- Bilan de la revue : RD28 et RD29 réglés ; RD30 accepté tel quel, limite écrite, selon l'arbitrage de Didier.
- Informations :
  - RD28 sans contradiction avec `skills/write-tests/SKILL.md` (`mode` du brief, clause REF écrite comme la clause FIX, lignes du plan au compte rendu).
  - AC-9 ne nomme pas `agents/test-writer.md` : le test le lit comme la consigne de `write-tests` déléguée à son agent depuis FEAT-79, sans amendement.
  - `site/cycle/tests.md:48` dit pour REF « étiquette (hors compagnon) » sans la ligne du plan : cohérent, le site renvoie au compagnon ailleurs.

## Revue 1 : chantier : 2026-12-15
- Commit revu : be06f59
- Base : ef105f7 (origin/main)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB2. Le segment « sans livrable de code » est lu avec des séparateurs écrits en dur au lieu de `VOCABULARY.plan.segmentSeparators` (ADR 0009) | plugins/atelier/lib/slices.mjs:58 | corrigé (d4272d3) |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD31. `agents/step-runner.md` renvoie encore à l'ADR 0011, remplacé par l'ADR 0037 dans ce chantier | plugins/atelier/agents/step-runner.md:20 | corrigé (2851a6d) |
| RD32. `skills/write-tests/SKILL.md` recopie la règle du lien test ↔ critère en compagnon dont `agents/test-writer.md` est la seule source | plugins/atelier/skills/write-tests/SKILL.md:58 | corrigé (41ad37e : la skill ne garde que ce qu'elle fait, écrire les lignes rendues et créer `plan.md` nu) |

- Bilan de la revue : RB2, RD31 et RD32 corrigés selon l'arbitrage de Didier.
- Informations :
  - AC-1, AC-2, AC-9 et AC-11 couverts par leurs tests ; AC-3 vérifié à la revue ; AC-4 à AC-7 constatés au journal ; AC-8 tenu (ADR 0037 accepté, 0011 dans `superseded/`, `CLAUDE.md` à jour) ; rien n'empêche AC-10 à la clôture.
  - Les 2 tests de comptage des appels à git rouges en cloud (FEAT-88 AC-10, FEAT-89 AC-22) sont sans lien avec le diff.
  - Fusions 2968aa8 et 4ebfb64 sans conflit ; 2d554d5 et 6453cb4 déjà relues en tranches 5 et 6.
  - 64b187d reste couvert par l'exception acceptée RD1.
  - `plan.md` annonce `CLAUDE.md` « (clôture) », fait en tranche 3 : écart expliqué dans `decisions.md`.
  - `site/reference/limites.md:183` ne cite pas la limite compagnon de la tranche « sans livrable de code », détaillée dans `site/projet/compagnon.md`.
  - `codeCommitsSince` (`lib/cli/slices.mjs:76-79`) dépend du littéral `--format=` de `codeLogArguments`.
  - RD25 (reporté) est aussi un écart à l'ADR 0037 : à ranger avec RD12 dans la suite du bilan.

## Revue 2 : chantier : 2026-12-15
- Commit revu : a03534a
- Base : ef105f7 (origin/main)
- Corrections depuis la revue 1 : d4272d3, 2851a6d, 41ad37e

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RB2, RD31 et RD32 réglés, aucun point nouveau.
- Informations :
  - RB2 : motif équivalent à l'ancien `[—–]` (vérifié sur `sliceDeclaredNoCode` : « — » et « – », espaces multiples, tabulations acceptés ; « - », « —sans » et mots dans le titre refusés).
  - `lib/slices.mjs:58` : ligne longue ; l'alternance des séparateurs pourrait être une constante partagée avec `SEGMENT_SEPARATOR` (forme, rien à trancher).
  - Plus aucune mention de l'ADR 0011 dans `agents/`, `skills/`, `hooks/`, `lib/` ni `CLAUDE.md`.
  - `check-commits` ne signale que 64b187d, couvert par RD1.
