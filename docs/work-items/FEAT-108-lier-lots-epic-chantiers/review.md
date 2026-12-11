# Revue : FEAT-108 Lier les lots d'un EPIC à leurs chantiers

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors. -->

## Revue 1 : tranche 1 : 2026-12-09
- Commit revu : 248f23b
- Base : 802bfb0 (merge-base avec `main`)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Masquage des commentaires réécrit au lieu de `visibleLines` (blocs de code, commentaire non refermé, `<!--` en cellule) | `plugins/atelier/lib/epic-lots.mjs:16-18`, `:49-55` | corrigé (8d00908) : lignes visibles lues par `visibleLines`, positions du texte d'origine gardées, `maskComments` retiré |
| RD2. Un `\|` dans le texte d'un lot donne un nombre de cellules faux sans nommer la cause | `plugins/atelier/lib/epic-lots.mjs:22-40`, `:67` | corrigé (c795a2c) : le message nomme la cause (option courte, choix de Didier) |
| RD3. Identifiant ou ordre en double : seul le second lot est nommé | `plugins/atelier/lib/epic-lots.mjs:144`, `:155-158` | corrigé (4e56258) : le message nomme le lot qui cite déjà l'identifiant, et les deux lignes pour un ordre en double |

- Bilan de la revue : aucun bloquant ; RD1 à RD3 corrigés sans test ajouté (accord de Didier).

## Revue 2 : tranche 1 : 2026-12-10
- Commit revu : 4e56258
- Base : 802bfb0 (merge-base avec `main`)
- Corrections depuis la revue 1 : 8d00908, c795a2c, 4e56258

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD4. RD1 change ce que la lecture ignore sans que le plan ni `decisions.md` le disent | `docs/work-items/FEAT-108-lier-lots-epic-chantiers/plan.md:4`, `:31` | corrigé (33e30e5) : plan aligné sur la lecture par `visibleLines`, entrée datée dans `decisions.md` |
| RD5. Le conseil « retire le \| » est donné aussi quand une cellule manque | `plugins/atelier/lib/epic-lots.mjs:146-147` | corrigé (b2fc96d, libellé repris dans 83aabff) : conseil seulement pour des cellules en trop, « il manque des cellules » sinon |
| RD6. Libellés de RD3 ambigus (« le lot x », lot qui se cite lui-même, ligne du tableau sans l'en-tête) | `plugins/atelier/lib/epic-lots.mjs:138`, `:142`, `:159` | corrigé (83aabff) : doublons renvoyés à une ligne du plan, lot sans ordre nommé par sa ligne ; complété par RD7 |

- Bilan de la revue : aucun bloquant ; RD4 à RD6, causés par les corrections de la revue 1, corrigés (accord de Didier).
- Idée (sans traitement) : un `<!--` en fin de paragraphe n'est pas vu comme commentaire par `visibleLines`, comme dans toute la CLI.

## Revue 3 : tranche 1 : 2026-12-10
- Commit revu : 33e30e5
- Base : 802bfb0 (merge-base avec `main`)
- Corrections depuis la revue 2 : b2fc96d, 83aabff, 33e30e5

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD7. Un lot qui a un ordre reste nommé par son seul ordre, même en double | `plugins/atelier/lib/epic-lots.mjs:139` | corrigé (cd5423a) : « Lot N (ligne L du plan) », doublon d'ordre « déjà à la ligne L » |

- Bilan de la revue : aucun bloquant ; RD7 corrigé (accord de Didier).
- Idée (sans traitement) : une ligne aux cellules en trop fait lire la colonne « Chantier » au mauvais index, d'où un second message parasite.

## Revue 4 : tranche 1 : 2026-12-10
- Commit revu : cd5423a
- Base : 802bfb0 (merge-base avec `main`)
- Corrections depuis la revue 3 : cd5423a

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : aucun point ; tranche 1 prête à valider.

## Revue 1 : tranche 2 : 2026-12-10
- Commit revu : f862d5b
- Base : cd5423a (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD8. La reprise par `rel_replaces` retire X de la cellule sans le dire | `plugins/atelier/lib/cli/epic-lots.mjs:112` | corrigé (28a1412) : le message ajoute « , à la place de X » |

- Bilan de la revue : aucun bloquant ; RD8 corrigé (accord de Didier).
- Idées (sans traitement) : un enfant déjà inscrit qui déclare ensuite `rel_replaces: X` (X dans la même cellule) ne retire pas X à la relance ; commentaire de `lotOf` sans `row` ; `shownVersions` calculé deux fois ; ligne de `--add` non indentée sous un tableau indenté ; tests purs de `withWorkItemInLot` et `withAddedLot` absents (esprit d'OD11).

## Revue 2 : tranche 2 : 2026-12-10
- Commit revu : 7a1bf68
- Base : cd5423a (slice_base)
- Corrections depuis la revue 1 : 28a1412

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD9. L'identifiant remplacé est recalculé dans `lib/cli` en relisant le plan écrit | `plugins/atelier/lib/cli/epic-lots.mjs:112` | corrigé (814146f) : fonction pure `replacedIn` partagée par `withWorkItemInLot` et la CLI, sans test (tests figés) |

- Bilan de la revue : RD8 vérifié corrigé ; aucun bloquant ; RD9 corrigé (accord de Didier).

## Revue 3 : tranche 2 : 2026-12-10
- Commit revu : dc9f701
- Base : cd5423a (slice_base)
- Corrections depuis la revue 2 : 814146f

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD9 vérifié corrigé, sans régression ; aucun point ; tranche 2 prête à valider.

## Revue 1 : tranche 3 : 2026-12-10
- Commit revu : c5b50ae
- Base : 2aac41e (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB1. Un enfant abandonné seulement sur une autre branche sort d'`elsewhere`, contre l'ADR 0025 | `plugins/atelier/lib/cli/epic-lots.mjs:118` | corrigé (9f39d4c) : filtre `abandoned` et `isAbandonedEverywhere` retirés, OD16 revu dans `decisions.md` ; sans test (tests figés) |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD10. Deux commentaires faux depuis la tranche (en-tête du module, `resolveEpicPlan`) | `plugins/atelier/lib/cli/epic-lots.mjs:1` | corrigé (66b97b1) |
| RD11. Branches d'un enfant recalculées alors que `describeRelation` le fait | `plugins/atelier/lib/cli/epic-lots.mjs:117` | corrigé (6e50635) : enfants construits par `describeRelation`, `inTree` retiré |
| RD12. Garde d'usage illisible et en partie redondante | `plugins/atelier/lib/cli/epic-lots.mjs:133` | corrigé (25e7bd7) : conditions nommées, comportement constant |

- Bilan de la revue : RB1, RD10 à RD12 corrigés (accord de Didier), sans test (tests figés).
- Idées (sans traitement) : libellé « en cours ailleurs » discutable pour un enfant `done` ou abandonné non fusionné (« hors du plan, sur d'autres branches ») : à trancher en tranche 5 ou 6 ; deux imports de `helpers.mjs` à fusionner dans `test/epic-lots-command.test.mjs` à sa prochaine réouverture.

## Revue 2 : tranche 3 : 2026-12-10
- Commit revu : 08072bc
- Base : 2aac41e (slice_base)
- Corrections depuis la revue 1 : 9f39d4c, 6e50635, 66b97b1, 25e7bd7

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RB1, RD10 à RD12 vérifiés corrigés, comportement de RD11 et RD12 identique, aucune régression ; aucun point ; tranche 3 prête à valider.

## Revue 1 : tranche 4 : 2026-12-10
- Commit revu : 02d29ec
- Base : 885d68c (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB2. `check-spec` ne compte que le `rel_parent` de la spec lue, contre l'ADR 0025 | `plugins/atelier/lib/cli/epic-lots.mjs:183` | corrigé (9b848d3) : parent par `parentsOf`, index lu dès que la spec a un `id`, OD19 revu dans `decisions.md` ; sans test (tests figés) |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD13. Paramètre `config` inutilisé dans `lotWarningFor` | `plugins/atelier/lib/cli/epic-lots.mjs:181` | corrigé (9b848d3) |

- Bilan de la revue : RB2 et RD13 corrigés (accord de Didier), sans test (tests figés).
- Informations :
  - Trois chemins vers le plan de l'EPIC parent (`resolveEpicPlan`, `lotWarningFor`, `findWorkItemDirectory` dans `commit-docs`) : à factoriser s'il en vient un quatrième.
  - `commit-docs` compare le chemin du plan accepté en tenant compte de la casse, contrairement aux dossiers permis (`isWithin`, `ignoresCase`) ; sans effet pour un plan présent sur le disque.
  - Une spec sans `id` mais avec `rel_parent` affiche un identifiant vide dans l'avertissement, à côté du problème « id manquant ».
  - Un EPIC parent clos reçoit la proposition `atelier epic-lot`, que `epic-lot` refuse (déjà noté).
  - `missingLotWarning` n'est testée qu'à travers la CLI.

## Revue 2 : tranche 4 : 2026-12-10
- Commit revu : 8ee3433
- Base : 885d68c (slice_base)
- Corrections depuis la revue 1 : 9b848d3, 8ee3433

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD14. `decisions.md` décrit encore OD19 avec l'ancien choix (a) et range (b), désormais appliqué, parmi les écartés | `docs/work-items/FEAT-108-lier-lots-epic-chantiers/decisions.md:100` | corrigé (entrée OD19 réécrite, commit de cette revue) |

- Bilan de la revue : RB2 et RD13 vérifiés corrigés, conformes à l'ADR 0025, aucune régression (1445 tests) ; RD14 corrigé (forme, journal seul).
- Informations :
  - RB2 n'est couvert par aucun test (parent déclaré seulement par une autre version, spec sans `rel_*`) : tests figés, choix de Didier.
  - Une spec qui retire `rel_parent` reste avertie tant qu'une autre version garde le lien (ADR 0025).
  - `check-spec` d'une spec avec `id` lance 1 `for-each-ref` et jusqu'à 2 `cat-file --batch`, indépendamment du nombre de branches.

## Revue 1 : tranche 5 : 2026-12-10
- Commit revu : ba55697
- Base : 227a139 (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB3. `/atelier:plan` repère les enfants d'un EPIC par le seul `parent` de la version montrée par `atelier list --json`, contre l'ADR 0025 | `plugins/atelier/skills/plan/SKILL.md:31` | corrigé (a47cd50) |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD15. « Second bloc ci-dessous » de `new` §7 désigne le bloc du plan, plus celui de l'ADR | `plugins/atelier/skills/new/SKILL.md:121` | corrigé (a47cd50) |
| RD16. `sign` non signé : le plan de l'EPIC écrit par la procédure de lot n'est jamais commité | `plugins/atelier/skills/sign/SKILL.md:41` | corrigé (a47cd50) |
| RD17. `amend` refusé : le plan de l'EPIC garde un enfant dont le `rel_parent` est annulé | `plugins/atelier/skills/amend/SKILL.md:31` | corrigé (a47cd50), option (a) de Didier : écriture du lot après le « oui » |
| RD18. `/atelier:plan` §5.2 repropose les lots déjà validés au §4 | `plugins/atelier/skills/plan/SKILL.md:46` | corrigé (a47cd50) |
| RD19. La relance du planner n'emporte pas les enfants de l'EPIC | `plugins/atelier/skills/plan/SKILL.md:33` | corrigé (a47cd50) |
| RD20. La spec nomme encore « en cours ailleurs » les enfants que la CLI dit « absent du plan, connu sur » | `docs/work-items/FEAT-108-lier-lots-epic-chantiers/spec.md:39` | spec amendée (4f941d2) |

- Bilan de la revue : tous les points corrigés avec l'accord de Didier, sans test (tranche TDD non) ; RD20 par amendement accepté par Didier.
- Informations :
  - `new` §6 part aussi « du `rel_parent` de la spec » : repli inutile sans avertissement de `check-spec`, mais sans danger.
  - `atelier path <ID>` donnerait le dossier de l'EPIC plus simplement que `atelier list --json` (choix consigné).
  - `new` §6 dit « jamais composé à la main » tout en faisant ajouter `/plan.md` : formulation à ajuster si on y repasse.
  - Le commentaire d'en-tête de `templates/plan-epic.md` n'a pas l'exception de la colonne « Chantier ».
  - `sign` et `amend` renvoient à `new` §6 sans la syntaxe d'écriture (choix consigné).
  - Nom de test et commentaire « en cours ailleurs » dans `test/epic-lots-command.test.mjs:252,287` : à renommer à la prochaine réouverture des tests.

## Revue 2 : tranche 5 : 2026-12-10
- Commit revu : d985d6d
- Base : 227a139 (slice_base)
- Corrections depuis la revue 1 : a47cd50, 4f941d2, d985d6d

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD21. `/atelier:plan` écarte les enfants abandonnés, alors que la spec §2 et l'ADR 0030 veulent tout enfant au plan | `plugins/atelier/skills/plan/SKILL.md:31` | corrigé (ec704f2), option (b) de Didier : filtre retiré |

- Bilan de la revue : RB3, RD15 à RD19 vérifiés corrigés, RD20 vérifié (spec amendée) ; RD21, introduit par la correction de RB3, corrigé avec l'accord de Didier (une ligne de forme, sans troisième revue).
- Informations :
  - `plan.md` : l'intitulé de la tranche 3 dit encore « enfants en cours ailleurs » (tranche passée).
  - `test/epic-lots-command.test.mjs:252,287` garde l'ancien libellé (déjà noté).
  - Un enfant connu seulement sur une autre branche a `path: null` dans `atelier list --all --json` : le planner n'a que son titre, suffisant pour proposer un lot.
  - `/atelier:plan` §5 : le 2. et le 3. se renvoient l'un à l'autre, à aplanir si on y repasse.

## Revue 1 : tranche 6 : 2026-12-10
- Commit revu : a037037
- Base : 10c6587 (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD22. « Une seule exception » au plan écrit une fois, alors que la CLI écrit aussi les lots ajoutés | `site/fondations/types.md:69`, `site/cycle/conception.md:47` | corrigé (81ec47c) |
| RD23. Reprise par `rel_replaces` décrite de façon ambiguë (« inscrit dans un autre lot », remplacement qui semble automatique) | `site/reference/commandes.md:53`, `site/fondations/chantier.md:87` | corrigé (81ec47c) |
| RD24. Contrôles de `check-plan` d'un EPIC sans le nombre de cellules (un `\|` dans le texte d'un lot) | `site/reference/commandes.md:51`, `site/cycle/conception.md:47` | corrigé (81ec47c) |
| RD25. Build du site non vérifié (AC-12) | `site/` | sans objet : `npm ci && npm run build` lancé dans `site/` sur a037037 pendant la revue, vert (et de nouveau vert sur 81ec47c) |

- Bilan de la revue : RD22 à RD24 corrigés avec l'accord de Didier, sans test (tranche TDD non) ; RD25 sans objet avec son accord.
- Informations :
  - La liste des refus d'`epic-lot` (`commandes.md:55`) omet le refus de `--add` sur un tableau sans colonne « Lot » ou « Type envisagé » ; aucun plan réel dans ce cas.
  - `amendement.md:36` ne décrit que l'amendement qui ajoute `rel_parent`, la skill `amend` réagit à tout avertissement de lot : plus étroit, pas faux.
  - ADR 0030 encore proposé : `/atelier:adr 0030` avant la clôture.

## Revue 2 : tranche 6 : 2026-12-10
- Commit revu : c2c4835
- Base : 10c6587 (slice_base)
- Corrections depuis la revue 1 : 81ec47c, c2c4835

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD22 à RD24 vérifiés corrigés et conformes au code ; RD25 confirmé sans objet (build vert sur HEAD).
- Informations :
  - `commandes.md:51` cite la colonne « Chantier » exigée par `check-plan` mais pas la colonne « Ordre », exigée aussi.
  - La liste abrégée de `conception.md:47` ne cite pas la présence de la colonne « Chantier » ; la référence est complète.

## Revue 1 : tranche 7 : 2026-12-10
- Commit revu : 8246556
- Base : 20f0801 (slice_base) ; diff propre de la tranche b67a7f9..HEAD, résolutions de conflits de la fusion de main b67a7f9 relues

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD26. Neuf commits de migration sous l'ID de chaque EPIC au lieu de [FEAT-108] (`check-commits` code 2) | commits 4e7c29d, eeffc95, 0e97ea3, 35d1b54, 968e923, 1e87b6e, 0588409, 0aa6a4c, 71e161d | exception acceptée : par Didier le 2026-12-10, `commit-docs FEAT-108` refuse un plan d'EPIC qui n'est pas celui du parent et ces commits poussés ne se réécrivent pas ; le suffixe « (FEAT-108) » garde la trace ; suite au bilan : permettre à `commit-docs` de commiter, sous l'ID du chantier qui migre, un document d'un autre chantier |
| RD27. Le lot 7 d'EPIC-14 renvoie à une entrée de decisions.md qui n'existe que sur la branche de FEAT-111 | `docs/work-items/EPIC-14-atelier-sur-tout-depot/plan.md:22` | exception acceptée : par Didier le 2026-12-10, renvoi vide seulement entre la fusion de FEAT-108 et celle de FEAT-111, aucun outil ne lit ce texte ; recopier l'entrée ajouterait un commit hors convention |

- Bilan de la revue : aucun bloquant ; RD26 et RD27 acceptés en exception par Didier, sans correction.
- Informations :
  - AC-11 vérifié par `epicPlanProblems` sur les neuf plans ; le défaut de `check-plan <chemin>` (juge d'après le type du chantier actif) est déjà une suite prévue au bilan.
  - main est en 0.30.0 ; 0.31.0 n'existe que sur la branche de TEC-96, qui devra monter au-delà de 0.32.0 si FEAT-108 fusionne en premier (conflit sur plugin.json).
  - La ligne de risque « Lot 7 » d'EPIC-14 dépasse la lettre de SD7 mais suit la décision de Didier (copie identique de la branche de FEAT-111).
  - EPIC-85 et EPIC-94 (brouillons) n'ont de plan sur aucune branche : rien à migrer.

## Revue 1 : chantier : 2026-12-10
- Commit revu : 60f5c7b
- Base : b057d8d (merge-base avec main)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD28. Le commentaire du template de plan d'EPIC dit « écrit une fois puis laissé tel quel » sans l'exception de la colonne « Chantier » et des lots ajoutés | `plugins/atelier/templates/plan-epic.md:3` | corrigé (1045851) |
| RD29. `objectiveProblem`, fonction pure, rangée dans `lib/cli/epic-lots.mjs` | `plugins/atelier/lib/cli/epic-lots.mjs:23` | corrigé (c14991e) |
| RD30. L'ADR 0030 et le site interdisent la correction à la main que la spec prévoit pour libérer un lot ou changer un enfant de lot | `docs/work-items/FEAT-108-lier-lots-epic-chantiers/adr/0030-plan-epic-colonne-chantier.md:22`, `site/fondations/types.md:70` | corrigé (aa42ae9, 18a7687) : option (a) choisie par Didier, retrait ou déplacement d'un identifiant hors reprise à la main, en exception tracée dans le `decisions.md` de l'EPIC |
| RD31. L'ancien libellé « en cours ailleurs » reste dans le nom d'un test d'AC-3 et un commentaire | `plugins/atelier/test/epic-lots-command.test.mjs:251`, `:287` | corrigé (9641fd4) : option (a) choisie par Didier, nom et commentaire renommés, aucune assertion touchée |

- Bilan de la revue : aucun bloquant ; RD28 à RD31 corrigés avec l'accord de Didier.
- Informations :
  - AC-1 à AC-8, AC-13 et AC-15 couverts par des tests étiquetés ; AC-9, AC-10, AC-12 et AC-14 vérifiés à la relecture (contrat JSON d'`epic-lot`, chemins et enfants lus par la CLI, ADR 0025 et 0026).
  - AC-11 : `epicPlanProblems` ne signale rien sur les neuf plans ; les chantiers ouverts depuis le relevé n'ont pas de `rel_parent`.
  - Les branches qui n'ont pas fusionné main afficheront « Le plan de EPIC-x est à corriger » jusqu'à leur prochaine fusion de main : bruit sans blocage.
  - Build du site vert après la fusion b67a7f9.
  - EPIC-94 (brouillon) devra inscrire chaque lot ouvert par `atelier epic-lot` (ADR 0030).
  - Les 9 commits `[EPIC-xx]` restent signalés par `check-commits` : couverts par l'exception RD26.

## Revue 2 : chantier : 2026-12-10
- Commit revu : 08eb092
- Base : b057d8d (merge-base avec main) ; diff de la relance 60f5c7b..08eb092
- Corrections depuis la revue 1 : 1045851, c14991e, aa42ae9, 18a7687, 9641fd4

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD28 à RD31 vérifiés corrigés, sans régression ; `npm test` vert.
- Informations :
  - La section « Décision » de l'ADR 0030 dit toujours « ne doit changer que par la CLI » ; la correction à la main n'apparaît que dans « Conséquences », comme exception tracée. Pas contradictoire ; à nommer dans la Décision si on le souhaite à l'acceptation (`/atelier:adr 0030`).
  - Le « ailleurs » restant dans le commentaire de `epic-lots-command.test.mjs:253` désigne le champ JSON `elsewhere` : juste.

## Revue 3 : chantier : 2026-12-10
- Commit revu : b066fdd
- Base : b057d8d (merge-base avec main avant la fusion) ; diff de la fusion de main e168edb (TEC-96) dans la branche, b066fdd, résolutions relues par `git show --remerge-diff`, après la clôture (revue devenue obsolète)
- Corrections depuis la revue 2 : b066fdd (fusion de main : `plugin.json` 0.32.0 gardé, imports de `lib/cli/commit-docs.mjs` des deux côtés, `skills/plan/SKILL.md` §5 étapes 2 à 6 de FEAT-108 et étape 7 de main)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD32. Le code et la skill de FEAT-108 citent l'ADR 0025, remplacé par l'ADR 0041 | `plugins/atelier/lib/epic-lots.mjs:280`, `plugins/atelier/lib/cli/epic-lots.mjs:36`, `:169`, `plugins/atelier/skills/plan/SKILL.md:31` | corrigé (44cb124), accord de Didier |

- Bilan de la revue : résolutions justes, aucun contenu de main perdu, aucune recette git ajoutée dans une skill par FEAT-108 ; `npm test` (1856) et build du site verts.
- Informations :
  - L'ADR 0030, accepté avant la fusion, cite l'ADR 0025 : trace de l'ADR en vigueur à son acceptation, à laisser (règle identique dans l'ADR 0041).
  - Main garde des renvois à l'ADR 0025 (`lib/relations.mjs`, `lib/overview.mjs`, `lib/cli/merge-commit.mjs`, deux tests) : suite F4 de TEC-96.
  - `check-commits` signale toujours les 9 commits `[EPIC-xx]` : exception RD26.
