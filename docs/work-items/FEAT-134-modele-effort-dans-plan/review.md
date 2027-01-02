# Revue : FEAT-134 Modèle et effort par tranche dans le plan

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche, et revue d'un chantier à tranche unique : `## Revue 1 : chantier : …`) ou « ensemble » (revue d'ensemble d'un EPIC à branche d'intégration) ; `atelier set-reviewed` exige une section de la portée en cours et refuse un titre `## Revue …` sans portée lisible. Commit revu : le `head` d'`atelier status --json`. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Un traitement que l'IA décide en supervision minimal porte `Claude` en tête de parenthèse : `écarté (Claude, pourquoi)`, `exception acceptée (Claude, pourquoi)`, `reporté (Claude, tranche N, pourquoi)` (la tranche juste après `Claude` ; hors report à une tranche, aucune « tranche N » dans le motif). Le motif est court : quand le choix a son entrée dans `decisions.md`, le raisonnement y reste et la cellule y renvoie en une ligne. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors.
Informations : remarques du relecteur sans rien à trancher, sans identifiant ; elles s'écrivent en texte libre sous les tableaux, jamais dans un tableau.
Validation : à la validation d'une portée, sa dernière revue reçoit `- Validée par : IA (<raison>)` ou `- Validée par : utilisateur (<raison>)`, la raison étant le `validationReason` d'`atelier review-ids --json`. -->

## Revue 1 : tranche 1 : 2026-12-28
- Commit revu : f61721c91a87908e32cb69cec692a1d956789501
- Base : 43cfdd2dad49a93765f2000263c5e56ef2749f62 (fusion avec `origin/main`)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Commentaire ou bloc de code non refermé : les tranches qui suivent disparaissent sans que `check-plan` le dise | `plugins/atelier/lib/slices-plan.mjs:58`, `plugins/atelier/lib/slices.mjs:104` | corrigé (0072cd4), reporté de la tranche 1, après l'amendement de la définition du plan illisible (spec, §2) |

- Informations :
  - Lignes vides et champs répétés écartés par `fieldsOf` : à contrôler avant cette perte en tranche 2 (AC-4).
  - Un `|` dans « Détail » tronque la raison sans le dire jusqu'à la tranche 2 (AC-4).
  - Un bloc de code entre le titre et le tableau est ignoré : à trancher en tranche 2 (AC-3).
  - `plan.columns.field` et `plan.columns.value` sans lecteur dans `lib/` jusqu'à la tranche 2.
  - Skill `plan` et agent `planner` mêlent les deux formes jusqu'à la tranche 6 (AC-17).
  - Le test CRLF de `planSlices` (FIX-20 AC-1) répète celui de `planForm`.
  - `lib/common.mjs` compte 399 lignes : scission au prochain ajout.
- Bilan de la revue : aucun bloquant, une décision ; AC-1, AC-2, AC-6 et AC-22 couverts.
- Validée par : utilisateur (supervision full : validée par l’utilisateur)

## Revue 1 : tranche 2 : 2026-12-28
- Commit revu : 32bf6c97db43dc59ac3f06da7957d7353a5080f4
- Base : 33b065d2de603c16a1a83feeefceab91ad493ac9

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD2. Une ligne « TDD » à valeur fautive est aussi annoncée « TDD non déclaré » | `plugins/atelier/lib/slices-plan.mjs:103` | corrigé (9eb34c5) |
| RD3. Une seconde « Revue du chantier » ou une seconde section « Tranches » est perdue sans message | `plugins/atelier/lib/slices-plan.mjs:63`, `plugins/atelier/lib/slices-plan.mjs:189` | exception acceptée (utilisateur, cas improbable, voir decisions.md) |

- Informations :
  - Une valeur ou un tableau fautif entraîne des messages dérivés, comme « AC-x : couvert par aucune tranche » : redondants, mais vrais.
  - Le message d'une ligne à deux cellules évoque un « | » en trop, indice qui ne vaut que pour une cellule de trop.
  - Une ligne « Agent » placée après une ligne vide sort du tableau et n'est pas lue (AC-1).
  - Un titre de niveau 3 indenté ou sans espace après les dièses est lu comme du texte libre.
  - Un numéro de tranche démesuré lève « Invalid array length ».
  - Un tableau sans ligne de séparation est accepté.
  - La phrase « valeurs admises » est écrite à deux endroits de `slices-plan.mjs`.
  - `slices-language.test.mjs` importe `helpers.mjs` en deux lignes, à cause du gel des lignes de la tranche 1.
  - La skill `plan` décrit l'ancienne forme jusqu'à la tranche 6 (AC-17).
- Bilan de la revue : aucun bloquant, RD1 réglé ; AC-3, AC-4 et AC-5 couverts.

## Revue 2 : tranche 2 : 2026-12-28
- Commit revu : 2ab74838fc648bbd31e97a3fc8e8339c92b7fa56
- Base : 33b065d2de603c16a1a83feeefceab91ad493ac9
- Corrections depuis la revue 1 : 9eb34c5

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - Aucun test ne protège l'absence du double message de RD2 : un retour en arrière ne donnerait qu'un message redondant.
  - Le contrat de `planForm` dit que `tdd` vaut `null` « when not declared » ; c'est aussi le cas d'une valeur refusée.
- Bilan de la revue : RD2 réglé, aucun point nouveau.
- Validée par : utilisateur (supervision full : validée par l’utilisateur)

## Revue 1 : tranche 3 : 2026-12-30
- Commit revu : b9f986015eee586b5e2e160dde1397f56af095a8
- Base : 09c831ae95e77e535129ecf14a84e65ec21158ed

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD4. Plus aucun test ne protège le signalement d'un commentaire non refermé qui masque les preuves nommées dans la spec | `plugins/atelier/test/decisions-proofs.test.mjs:238`, `plugins/atelier/lib/decisions.mjs:97` | test ajouté (cf8cd6b), reporté de la tranche 3 |
| RD5. `shownSpecPath` nomme aussi le chemin du plan | `plugins/atelier/lib/cli/language.mjs:15` | corrigé (fb5e3fb) |

- Informations :
  - Un chantier abandonné en tranche 1, au plan à l'ancienne forme, affiche « TDD : oui » là où un plan lisible n'affiche rien ; seul cas du dépôt : FEAT-124. Conforme à AC-9.
  - Tranche 4 : `lib/list.mjs:38` et `lib/overview-page-work-items.mjs:82` lisent `key` et `value` de `unreadable`, absents quand la cause est le plan.
  - Tranche 7 : `site/agent/autopilot.md:85` (absente de la liste du §3), `site/reference/commandes.md` (seconde forme de `unreadable`) et `site/reference/configuration.md` (lignes 59, 240 et 241) décrivent encore un chantier illisible par sa seule spec.
  - Le texte réel est « est illisible, plan à corriger à la main », là où AC-9 cite « plan illisible » : même sens.
- Bilan de la revue : aucun bloquant ; AC-7 et AC-9 couverts, hors les parts des tranches 4 et 5.

## Revue 2 : tranche 3 : 2026-12-30
- Commit revu : 9490b49dfa05e74fbb65a0dcbb93de7e1efdac7c
- Base : 09c831ae95e77e535129ecf14a84e65ec21158ed
- Corrections depuis la revue 1 : fb5e3fb

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - `shownDocumentFile` a un nom proche de `shownDocumentPath` (`lib/write-guard.mjs:34`, privée) : sans risque aujourd'hui.
- Bilan de la revue : RD5 réglé, aucun point nouveau.
- Validée par : utilisateur (supervision full : validée par l’utilisateur)

## Revue 1 : tranche 4 : 2026-12-30
- Commit revu : c6b7bd9ad2fdeebde9628bda39a7255585d720ed
- Base : 68e1917e774fb93138969d746fc9e18c4fd06574

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - RD4, repris de la tranche 3, est réglé.
  - Tranche 7 : l'étape `plan-unreadable` manque dans `site/reference/commandes.md` (lignes 41 et 44) et `site/reference/configuration.md` (lignes 240 et 241).
  - Bilan : plans illisibles d'autres chantiers signés à ce jour : FEAT-110, FEAT-146, FEAT-147, FEAT-151 et FEAT-152 ; la liste du §3 de la spec a vieilli.
- Bilan de la revue : aucun point ; sur ce dépôt, seuls les chantiers signés au plan illisible changent d'étape dans `atelier list`.
- Validée par : utilisateur (supervision full : validée par l’utilisateur)

## Revue 1 : tranche 5 : 2026-12-30
- Commit revu : e0245473fbff82bda3915241f97e8b1db72777ae
- Base : a562d4c2c33a023df19faeca2a84b042e60f8a82

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - L'arrêt d'`agent-settings` sur un compagnon inutilisable (`decisions.md`, 2026-12-30) n'a pas de test : cas rare, hors des AC.
  - `sliceCriteria`, `planProblems` et `checkPlanValues` (`lib/slices.mjs`) comparent encore le type EPIC à la main, alors qu'`isEpicHeader` existe : antérieur à la tranche.
  - Tranche 6 : `planChoice` (choix du plan) et `planChoices` (valeurs parmi lesquelles choisir) ne diffèrent que d'un « s » ; la skill `plan` dira que `planChoices` ne vient pas du plan.
- Bilan de la revue : aucun point.
- Validée par : utilisateur (supervision full : validée par l’utilisateur)

## Revue 1 : tranche 6 : 2026-12-30
- Commit revu : e67fe4fb887fab79f20afaaf846f3f04244ed6d9
- Base : e0245473fbff82bda3915241f97e8b1db72777ae

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD6. L'interdiction de changer un modèle ou un effort ne disait pas qu'elle couvre l'ajout et le retrait | skills/build/SKILL.md:154, skills/review/SKILL.md:98 | corrigé (8e2aaf2) |
| RD7. En compagnon, les liens test ↔ critère écrits « sous la tranche » pouvaient précéder le tableau et rendre le plan illisible | skills/write-tests/SKILL.md:66, skills/build/SKILL.md:166, agents/test-writer.md:26 | corrigé (8e2aaf2) |

- Informations :
  - RD7 était une information du relecteur ; l'utilisateur a choisi de la traiter.
  - Reconception en `minimal` : l'IA peut valider, avec le nouveau plan, un choix pour une tranche qui n'en avait pas ; conforme à l'ADR 0062.
  - Tranche 7 : la forme de « sans livrable » et « sans code » est à vérifier dans `site/cycle/conception.md`, `site/cycle/revue.md`, `site/reference/commandes.md` et `site/projet/compagnon.md`.
  - Des commentaires de `lib/slices.mjs`, `lib/cli/slices.mjs`, `lib/next-step.mjs` et `lib/review.mjs` disent « without code deliverable » : antérieurs, hors d'AC-17.
- Bilan de la revue : deux points, corrigés.

## Revue 2 : tranche 6 : 2026-12-30
- Commit revu : 9982d368e4c7a3ac8b8da80781114ad1b25e9ddd
- Base : e0245473fbff82bda3915241f97e8b1db72777ae
- Corrections depuis la revue 1 : 8e2aaf2

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - Tranche 7 : `site/cycle/tests.md:50` et `site/projet/compagnon.md:117` disent encore « sous la tranche » (suite de RD7).
- Bilan de la revue : RD6 et RD7 réglés, aucun point nouveau.
- Validée par : utilisateur (supervision full : validée par l’utilisateur)

## Revue 1 : tranche 7 : 2026-12-31
- Commit revu : 70c4b4957ba0779bb87d50e378d4ebd42b88c8b2
- Base : 9982d368e4c7a3ac8b8da80781114ad1b25e9ddd

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD8. `test-writer` encore dit réglable par ses seules options | site/cycle/tests.md:35 | corrigé (5735bb1) |
| RD9. « Mise à jour vers 0.57 » faisait lancer `atelier list` sur chaque branche, alors qu'il lit toutes les branches connues | site/reference/mises-a-jour.md:23 | corrigé (5735bb1) |
| RD10. Phrase embrouillée qui répétait l'ordre de résolution | site/reference/configuration.md:320, 345 | corrigé (5735bb1) |

- Informations :
  - `cycle/conception.md` écrit `oui`, `non` et `sans code` en code dans le tableau des champs, pas dans l'exemple : sans effet à la lecture.
  - « Plan illisible » ne dit pas que la garde d'écriture suit encore la phase de l'en-tête.
- Bilan de la revue : trois points de texte, corrigés ; le reste du site est conforme au code.

## Revue 2 : tranche 7 : 2026-12-31
- Commit revu : 5a134e168b9c308174250b227e6f214ac3fbd016
- Base : 9982d368e4c7a3ac8b8da80781114ad1b25e9ddd
- Corrections depuis la revue 1 : 5735bb1

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations : Aucune.
- Bilan de la revue : RD8, RD9 et RD10 réglés, aucun point nouveau.
- Validée par : utilisateur (supervision full : validée par l’utilisateur)

## Revue 1 : tranche 8 : 2026-12-31
- Commit revu : 29b8f7216929adfc2254d2ce5d4104f378547471
- Base : 5a134e168b9c308174250b227e6f214ac3fbd016

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - `CLAUDE.md` conseille `claude --plugin-dir ./plugins/atelier` pour éprouver la branche, sans dire que la commande `atelier` déjà dans le `PATH` l'emporte.
  - Le mode `step-runner` n'est pas éprouvé avec des choix du plan ; AC-21 ne l'exige pas.
- Bilan de la revue : l'entrée du journal est conforme aux traces de l'essai ; AC-21 atteint, AC-20 à revérifier à la clôture.
- Validée par : utilisateur (supervision full : validée par l’utilisateur)

## Revue 1 : chantier : 2026-12-31
- Commit revu : f0dc33e24072877f48cbba31719bd0cc126b9272
- Base : 6a8ecf5a142993ac3421b9cd10a410cccb45efa3 (`origin/main`)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD11. Trois textes décrivent encore l'ancien refus de `set-reviewed`, limité à la tranche suivante, retiré à la fusion | `site/cycle/revue.md:204`, `site/reference/commandes.md:82`, `plugins/atelier/skills/review/SKILL.md:142` | corrigé (d2edfdd) |
| RD12. Le site ne dit pas qu'un plan illisible jamais accepté garde l'étape « à planifier » | `site/reference/configuration.md:259`, `site/reference/commandes.md:42` | corrigé (d2edfdd) |
| RD13. Le contrat commenté de `planForm` oublie `supervision` et `hasSupervisionRow` | `plugins/atelier/lib/slices-plan.mjs:43` | corrigé (9688fd9) |
| RD14. Le dossier de décisions cherche encore dans `plan.md` un commentaire non refermé, déjà refusé avant lui : code inatteignable | `plugins/atelier/lib/decisions.mjs:94`, `plugins/atelier/lib/decisions-proofs.mjs:54` | corrigé (9688fd9) |
| RD15. L'essai d'AC-21 précède la fusion : son plan, sans « Supervision », ne serait plus valide | `decisions.md`, 2026-12-31 | corrigé (34e7586), essai rejoué, voir decisions.md |
| RD16. Un plan accepté qui perd son titre « Tranches » redevient en silence un chantier à tranche unique | `plugins/atelier/lib/slices-plan.mjs`, `plugins/atelier/lib/slices.mjs` | exception acceptée (utilisateur, cas improbable, voir decisions.md) |

- Informations :
  - Fusion : aucun comportement ni test de `main` perdu en silence ; les 16 titres de tests absents sont réécrits, remplacés par le refus d'AC-7 ou retirés par décision consignée.
  - Fusion : tous les titres de tests comparés, mais chaque ligne des fichiers à reprise mécanique n'a pas été lue ; site relu sans être construit.
  - Aucun reste de l'ancienne forme dans `lib/`, les skills, les agents et les templates.
  - `common.mjs` (399 lignes), `helpers.mjs` (397) et `cli/next-step.mjs` (396) sont presque à la limite de 400.
  - Bilan : `atelier list` de la branche ne montre « plan illisible » que pour FEAT-110 et FEAT-134 ; la liste du §3 de la spec a vieilli.
- Bilan de la revue : aucun bloquant, six points ; `set-supervision` et les tests ajoutés après la fusion sont conformes.

## Revue 2 : chantier : 2027-01-01
- Commit revu : aab271dfc2fe240ed063ae211aecb36f25629f4b
- Base : 6a8ecf5a142993ac3421b9cd10a410cccb45efa3 (`origin/main`)
- Corrections depuis la revue 1 : 34e7586, 9688fd9, d2edfdd

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - `site/agent/autopilot.md:87` et `site/reference/configuration.md:59` et `:96` parlent de « plan illisible » sans rappeler qu'il faut un plan accepté ; ils renvoient à la section qui le dit.
  - Le plan de ce chantier, à l'ancienne forme, est illisible pour la CLI de la branche : la clôture se fait avec celle de `main`.
- Bilan de la revue : RD11 à RD15 réglés, RD16 en exception, aucun point nouveau.
- Validée par : utilisateur (revue du chantier : validée par l’utilisateur)
