# Revue : FEAT-81 Règle des tests de chantier

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche, et revue d'un chantier à tranche unique : `## Revue 1 : chantier : …`) ou « ensemble » (revue d'ensemble d'un EPIC à branche d'intégration) ; `atelier set-reviewed` exige une section de la portée en cours et refuse un titre `## Revue …` sans portée lisible. Commit revu : le `head` d'`atelier status --json`. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors.
Informations : remarques du relecteur sans rien à trancher, sans identifiant ; elles s'écrivent en texte libre sous les tableaux, jamais dans un tableau. -->

## Revue 1 : tranche 1 : 2026-12-23
- Commit revu : 7491e45f46866b5259eb731a226adaaa214559f7
- Base : a421f428b9d76a3f8780a0d3b75999585e8b9a10 (base de fusion avec `origin/main`)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Le bilan du relecteur peut déclasser en `RD` une preuve encore présente | `plugins/atelier/agents/reviewer.md:26` | corrigé (5be0f58) |
| RD2. Le plan nu d'un compagnon n'est « sans plan » que pour deux agents | `plugins/atelier/agents/reviewer.md:27`, `plugins/atelier/agents/test-reviewer.md:42` | corrigé (5be0f58) |
| RD3. Un retrait sans trace, ou à la trace périmée, n'est pas signalé | `plugins/atelier/agents/reviewer.md:27` | corrigé (5be0f58) |
| RD4. `test-writer` n'a aucune consigne d'écrire la preuve prévue par le plan | `plugins/atelier/agents/test-writer.md:22`, `plugins/atelier/agents/implementer.md:26` | corrigé (5be0f58) |
| RD5. « Sans TDD » et « En TDD » ambigus dans un chantier mixte | `plugins/atelier/agents/implementer.md:41` | corrigé (5be0f58) |
| RD6. Deux formulations difficiles à lire | `plugins/atelier/agents/implementer.md:67`, `plugins/atelier/agents/reviewer.md:39` | corrigé (5be0f58) |

- Informations :
  - `overfit-checker` ne reçoit `plan.md` qu'en compagnon ; la trace de `decisions.md` lui suffit, à passer par `build` en tranche 3.
  - `write-tests` et `build` contredisent encore les agents jusqu'à la tranche 3, comme prévu au plan ; à vérifier à la revue du chantier.
  - Aucun des trois agents ne dit que la règle ne vise pas les `SPIKE` ; sans effet, leurs tests sont retirés avant la clôture.
  - Le journal porte « ADR 0058 acceptée par Claude » : nom git de la session cloud, défaut connu (FEAT-79/F3).
  - La règle est recopiée dans trois agents : toute retouche des six puces se fait dans les trois.
- Bilan de la revue : aucun bloquant, six corrections directes, toutes faites sans question (supervision légère) ; `npm test` et `claude plugin validate` verts.

## Revue 2 : tranche 1 : 2026-12-23
- Commit revu : 0b769e5057cb1dbe4caf7e2ac5e242855ee00e6a
- Base : a421f428b9d76a3f8780a0d3b75999585e8b9a10 (base de fusion avec `origin/main`)
- Corrections depuis la revue 1 : 5be0f58

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - Pour la tranche 3 : `implementer` retire une preuve « dans une tranche sans TDD » ; `build` doit dire qu'un `RB` à la revue du chantier compte comme tel quand `testDrivenPhase` vaut `none`.
  - Pour la tranche 3 : une preuve qui fige les valeurs d'avant un `REF` passe dès son écriture, alors que `test-writer` n'excepte que la caractérisation d'un `REF` de la vérification d'échec ; le brief de `write-tests` peut le préciser.
  - Deux parenthèses de suite dans l'« Interdit » d'`implementer` : cosmétique.
- Bilan de la revue : RD1 à RD6 réglés, aucune régression, règle identique dans les trois agents ; contrôles verts.

## Revue 1 : tranche 2 : 2026-12-23
- Commit revu : ca7ee111d0b1c4c0732095f9c3b304b40a474be1
- Base : cbbf65edf54a9346d32b765063b460b05373cddb (`slice_base`)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD7. La trace complétée à la clôture n'est jamais commitée | `plugins/atelier/skills/close/SKILL.md:41` | corrigé (f83d64a) |
| RD8. « Preuve nommée sans trace » confond plusieurs situations et ne dit pas où prendre le commit | `plugins/atelier/skills/close/SKILL.md:41` | corrigé (f83d64a) |
| RD9. La mention « pas de PR » du bilan peut devenir fausse ou contradictoire | `plugins/atelier/skills/close/SKILL.md:41`, `:48`, `:60`, `plugins/atelier/templates/report.md:14` | corrigé (f83d64a) |
| RD10. Le planner peut perdre une preuve nommée dans la spec | `plugins/atelier/agents/planner.md:20` | corrigé (f83d64a) |
| RD11. Une reconception déplace le retrait d'une preuve déjà retirée | `plugins/atelier/agents/planner.md:31` | corrigé (f83d64a) |
| RD12. Portée et moment du retrait imprécis | `plugins/atelier/templates/spec-ref.md:30`, `plugins/atelier/templates/spec-tec.md:34`, `plugins/atelier/skills/plan/SKILL.md:47` | corrigé (f83d64a) |
| RD13. En `minimal`, `plan` fait inscrire la preuve à un dossier de décisions qui n'existe pas encore | `plugins/atelier/skills/plan/SKILL.md:47` | corrigé (54a5bb5) : phrase retirée, sur décision de l'utilisateur |

- Informations :
  - Pour la tranche 3 : l'annotation « preuve retirée, voir decisions.md » des lignes d'un compagnon (AC-9) revient à la procédure de retrait de `build`.
  - Pour la tranche 3 : `close` prend « ce qu'elle prouvait » dans la trace ; le modèle de trace de `build` doit l'inclure.
  - Pour la tranche 3 : `close` gagnerait à renvoyer à la section de `build` sur le rejeu quand elle existera.
  - La puce 1 du §5 de `plan` est dense ; une puce à part serait plus lisible, sans urgence.
- Bilan de la revue : aucun bloquant ; six corrections directes faites sans question (supervision légère), une décision soumise à l'utilisateur (RD13).

## Revue 2 : tranche 2 : 2026-12-23
- Commit revu : 4da76533de5d05c718ccf672f01d453d020b713a
- Base : cbbf65edf54a9346d32b765063b460b05373cddb (`slice_base`)
- Corrections depuis la revue 1 : f83d64a, 54a5bb5

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD14. Le lien de PR semble demandé à tous les chantiers en projet | `plugins/atelier/skills/close/SKILL.md:65` | corrigé (fdf96b6) |
| RD15. Les trois agents demandent encore d'inscrire la preuve au dossier de décisions en `minimal` | `plugins/atelier/agents/test-writer.md:31`, `plugins/atelier/agents/implementer.md:31`, `plugins/atelier/agents/reviewer.md:18` | corrigé (fdf96b6) : fragment retiré, sur décision de l'utilisateur |
| RD16. Rien ne distingue une preuve « jamais écrite » d'une preuve « retirée sans trace » | `plugins/atelier/skills/close/SKILL.md:43` | corrigé (fdf96b6) : un appui est exigé, sur décision de l'utilisateur |

- Informations :
  - Pour la tranche 3 : hors TDD, `close` devrait viser le « Commit revu » de la tranche qui écrit la preuve, pas d'une tranche antérieure quelconque ; à régler avec le renvoi vers la section de `build` sur le rejeu.
  - Pour la tranche 3 : la description de commit `'trace de preuve'` de `close` est en français, les autres descriptions fixes des skills sont en anglais.
  - L'entrée du journal sur la tranche 2 dit qu'une preuve nommée sans trace arrête la clôture ; depuis RD8 et RD16, une preuve jamais écrite, avec un appui, ne l'arrête plus.
- Bilan de la revue : RD7 à RD13 réglés ; trois points issus des corrections, corrigés. L'utilisateur a choisi de ne pas lancer de troisième revue : les corrections du commit fdf96b6 n'ont pas été relues par le reviewer, elles le seront à la revue du chantier.

## Revue 1 : tranche 3 : 2026-12-23
- Commit revu : 58b13ec14601d4f596bd4e4494e6908a619ccdf3
- Base : 4d2c399e1086e09ade0d942d81018375a1e6d68f (`slice_base`)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD17. À la revue du chantier en TDD, le retrait finit sans commiter le code restant | `plugins/atelier/skills/build/SKILL.md:88` | corrigé (35a72d4) |
| RD18. En compagnon, l'annotation du plan vient après « la suite normale » | `plugins/atelier/skills/build/SKILL.md:88` | corrigé (35a72d4) |
| RD19. Sur un `RB` sans TDD, le commit à citer n'est pas défini | `plugins/atelier/skills/build/SKILL.md:74` | corrigé (35a72d4) |
| RD20. `--ai` reste réservé à un test ajouté dans la marche à suivre de la réouverture | `plugins/atelier/skills/write-tests/SKILL.md:33` | corrigé (35a72d4) |
| RD21. En `full` sans TDD, rien n'annonce le retrait quand la question est posée | `plugins/atelier/skills/build/SKILL.md:113` | corrigé (35a72d4) |
| RD22. L'« Écart au plan » de `review` laisse inscrire une preuve sans l'utilisateur | `plugins/atelier/skills/review/SKILL.md:86`, `plugins/atelier/skills/build/SKILL.md:61` | corrigé (35a72d4) |
| RD23. Le plan nu d'un compagnon n'est pas « sans plan » là où l'on inscrit une preuve | `plugins/atelier/skills/write-tests/SKILL.md:75`, `plugins/atelier/skills/build/SKILL.md:123` | corrigé (35a72d4) |
| RD24. Le rejeu ne restaure que le fichier de la preuve | `plugins/atelier/skills/build/SKILL.md:93` | corrigé (35a72d4) |
| RD25. Une trace déjà écrite pour une preuve toujours présente n'est pas prévue | `plugins/atelier/skills/build/SKILL.md:76` | corrigé (35a72d4) |
| RD26. Une preuve encore présente, écartée ou acceptée en exception, bloque la clôture sans issue | `plugins/atelier/skills/review/SKILL.md:68`, `plugins/atelier/skills/close/SKILL.md:44` | corrigé (35a72d4) : aucune exception, sur décision de l'utilisateur |

- Informations :
  - Pour la tranche 4 : `site/cycle/tests.md:128`, `site/cycle/revue.md:101` et `site/fondations/supervision.md:24` et `:63` disent encore que tout retrait d'une assertion figée revient à l'utilisateur.
  - Pour la tranche 4 : décrire la réouverture `--ai` avec ses deux cas (test ajouté, preuve retirée).
  - Sans TDD, une session arrêtée entre le commit de la tranche et le retrait mène à `/atelier:review` ; la preuve y devient un `RB`, donc rattrapée.
  - En `light`, une revue de tranche avec un `RB` corrigé reste validée par l'utilisateur, comme tout bloquant ; seul le retrait se fait sans question.
  - Limite, à citer au bilan : une preuve et son utilitaire hors des chemins de test nés dans la dernière tranche en TDD ne se rejouent pas, l'utilitaire n'étant dans aucun commit.
  - La dernière phrase d'`agents/implementer.md:41` vaut aussi pour la revue du chantier quand des tests restent figés ; le brief le dit.
- Bilan de la revue : aucun bloquant ; neuf corrections directes faites sans question (supervision légère), une décision soumise à l'utilisateur (RD26). Parcours joués par le relecteur en dépôt jetable : `full` avec `RB` tardif, dernière tranche sans TDD, rejeu avec fixture, compagnon sans TDD.

## Revue 2 : tranche 3 : 2026-12-23
- Commit revu : 7e76096d637eaba13691f0809027a0ef00809c14
- Base : 4d2c399e1086e09ade0d942d81018375a1e6d68f (`slice_base`)
- Corrections depuis la revue 1 : 35a72d4

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - Pour la tranche 4 : `site/cycle/revue.md` dit aussi qu'une preuve encore présente n'admet ni exception, ni report, ni requalification, et comment garder le test.
  - Pour la revue du chantier : « un test déjà écrit ne se nomme pas preuve après coup sans l'utilisateur » (`build`, `review`) admet ce cas avec son accord, alors que l'ADR 0058 veut la preuve nommée avant d'être écrite.
  - Sans TDD, réécrire un test d'une tranche précédente en invariant peut arrêter `implementer` ; la voie permise est d'ajouter l'invariant, puis de retirer la preuve.
  - La liste de ce qui peut manquer après une interruption ne cite pas le commit de retrait sans TDD ; `set-reviewed` refuse de toute façon du code non commité.
  - Au bilan : préciser ce que les deux revues ont joué en plus de l'essai consigné au journal (`full`, sans TDD et compagnon côté CLI seulement).
- Bilan de la revue : RD17 à RD26 réglés, aucune régression.

## Revue 1 : tranche 4 : 2026-12-23
- Commit revu : 9a505aa3e179178d1027c4a7a375f8a2e15ed615
- Base : 7e76096d637eaba13691f0809027a0ef00809c14 (`slice_base`)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD27. Une preuve découverte en route semble pouvoir être décidée par l'IA en `light` | `site/cycle/implementation.md:71`, `:86`, `site/fondations/supervision.md:36`, `site/reference/commandes.md:102`, `site/cycle/tests.md:35` | corrigé (c54a1a0) |
| RD28. Le commit d'un retrait sur un `RB` contredit la condition du commit sans question | `site/cycle/implementation.md:50` | corrigé (c54a1a0) |
| RD29. L'ordre du retrait ne couvre pas le cas du point `RB` | `site/cycle/implementation.md:54` | corrigé (c54a1a0) |
| RD30. « Seule exception » laisse croire que le hook laisse passer le retrait | `site/cycle/implementation.md:17` | corrigé (c54a1a0) |
| RD31. « Nommée mais jamais écrite » a perdu la condition décidée en RD16 | `site/cycle/cloture.md:52` | corrigé (c54a1a0) |
| RD32. Le site ne dit pas que le refus vient de `/atelier:close`, pas de la CLI | `site/cycle/cloture.md:52` | corrigé (c54a1a0) |
| RD33. Un lien relatif dans la checklist à copier dans la PR | `site/agent/revue.md:18` | corrigé (c54a1a0) |
| RD34. L'écriture de la preuve manque là où le site dit quels tests s'écrivent | `site/cycle/tests.md:25`, `site/cycle/implementation.md:41` | corrigé (c54a1a0) |
| RD35. Phrase fautive : « la PR ajoute son lien au bilan » | `site/cycle/cloture.md:50` | corrigé (c54a1a0) |

- Informations :
  - L'exception complète figure sur 14 lignes du site, dont 6 dans `cycle/tests.md` : conforme au plan, mais toute retouche doit les suivre toutes.
  - Deux limites sont absentes du site : le résultat périmé si le code change sans rejeu (ADR 0058), et l'étape affichée après un regel tardif (suites du bilan).
  - `site/reference/commandes.md` : les lignes `/atelier:plan` et `planner` omettaient les preuves ponctuelles ; complétées dans c54a1a0.
  - `site/fondations/types.md` et `site/guide/demarrage-rapide.md:66` restent simplifiés, sans contredire la règle.
  - `site/reference/commandes.md:69` imbrique trois niveaux de parenthèses : lourd, mais lisible.
  - Avant la PR : la fusion d'`origin/main` (0.40.4) touche la ligne `version` ; garder 0.41.0.
- Bilan de la revue : aucun bloquant ni décision ; neuf corrections directes faites sans question (supervision légère).

## Revue 2 : tranche 4 : 2026-12-23
- Commit revu : e8a2f63d79647b65eb270922678c1a7a23352966
- Base : 7e76096d637eaba13691f0809027a0ef00809c14 (`slice_base`)
- Corrections depuis la revue 1 : c54a1a0

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - `site/reference/commandes.md:102` : énumération sans articles homogènes, cosmétique.
- Bilan de la revue : RD27 à RD35 réglés, aucune régression.

## Revue 1 : chantier : 2026-12-23
- Commit revu : a5e45c55aac000020c85fbe145d9db50622c82e4
- Base : 0027f5a3173956687203877df95862ce42c24ca8 (base de fusion avec `origin/main`, fusionnée dans la branche avant cette revue)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB1. Nommer une preuve après coup contredit l'ADR 0058 | `plugins/atelier/skills/build/SKILL.md:125`, `plugins/atelier/skills/review/SKILL.md:86` | corrigé (a136126) : réécrire en invariant ou retirer sur décision de l'utilisateur, à son choix |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD36. L'écriture de la preuve manque dans les deux skills qui font écrire les tests | `plugins/atelier/skills/write-tests/SKILL.md:42`, `:72`, `plugins/atelier/skills/build/SKILL.md:135` | corrigé (a136126) |

- Informations :
  - RD14 à RD16, corrigés en tranche 2 sans relecture : relus ici, réglés.
  - Fusion de `main` (EPIC-131, FIX-130) : rien de perdu ni de contredit.
  - AC : 8 tenus à cette revue ; AC-1 et AC-3 attendaient RB1 et RD36 ; AC-11 est tenu en local, la CI reste à constater sur la PR.
  - Joué dans un dépôt jetable avec la CLI fusionnée : le parcours en TDD et en `light`, jusqu'à la clôture. `full`, sans TDD, compagnon et `RB` tardif : lus, joués côté CLI aux revues de la tranche 3 seulement.
  - Pour le bilan, suites : FEAT-82 (lire la section du plan, phrase de l'ADR 0058 sur `minimal`, choix `(Claude)`) ; EPIC-131 lot 1 (la refactorisation précède le dernier lancement de la preuve) ; EPIC-131 lot 3 (3 795 mots ajoutés ici, soit 8 %, à décompter ; le test d'un plafond de mots face à la règle des tests sur un texte) ; premier chantier réel avec une preuve.
  - Pour le bilan, limites : étape affichée après un regel tardif (FIX-58) ; preuve non rejouable si son utilitaire hors tests naît dans la même tranche ; résultat périmé sans rejeu ; annotation du compagnon perdue si la session s'interrompt.
  - Pour le bilan : l'entrée du journal sur la preuve sans trace est dépassée par RD8 et RD16 ; l'ADR 0058 a été accepté par l'utilisateur, le journal porte « Claude » (défaut connu, FEAT-79/F3).
- Bilan de la revue : un bloquant tranché par l'utilisateur, une correction directe.

## Revue 2 : chantier : 2026-12-23
- Commit revu : 947ddce3225db02bee2a1b01f3cca628104eeeb9
- Base : 0027f5a3173956687203877df95862ce42c24ca8 (base de fusion avec `origin/main`)
- Corrections depuis la revue 1 : a136126

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - AC : dix tenus ; AC-11 tenu en local, la CI reste à constater sur la PR.
  - Sans TDD, retirer un test non nommé d'une tranche précédente peut arrêter `implementer` sur « Arrêt : test à revoir », même après décision de l'utilisateur : une question de plus.
  - Garder un test en ne le nommant plus preuve (RD26) ne convient qu'à un test jugé durable ; sinon la revue le relève en `RD`.
  - Le site ne décrit pas le test de chantier découvert après coup ; il ne contredit rien.
- Bilan de la revue : RB1 et RD36 réglés, aucune régression.

## Revue 3 : chantier : 2026-12-23
- Commit revu : eccfa2146d9bbf135aa2ec6f12b3f11b1a41c3f2
- Base : fb59c89c6b1df3ee5e340b1ef596b4f406782c5f (base de fusion avec `origin/main`)
- Portée de la relecture : `7c8453b..HEAD`, la revue enregistrée étant devenue obsolète : fusion de `main` (FEAT-99) et version 0.42.0, 0.41.0 étant prise

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - Conflits de `CLAUDE.md` et de la version bien résolus ; FEAT-99 (réutilisation d'un passage vert) ne contredit pas le dernier lancement d'une preuve.
  - `report.md`, pas encore commité : une piste écartée sans source, remplacée ; nombre de revues et résultats de tests mis à jour.
- Bilan de la revue : aucun point.

## Revue 4 : chantier : 2026-12-23
- Commit revu : f44d4ff35560cc3416623504e46426c852b9194d
- Base : 4d396450a1b23e6207874f4a2e077700c3039652 (base de fusion avec `origin/main`)
- Portée de la relecture : `f9212b4..HEAD`, `main` ayant encore avancé : fusion de TEC-101, avec cinq conflits résolus à la main (`reviewer`, `build`, `write-tests`, deux pages du site)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - Apports de TEC-101 et de FEAT-81 tous présents, une seule fois. Les `AC` viennent de la CLI, les preuves ponctuelles du plan (ou de la spec, sans plan) : pas de contradiction.
  - Mots ajoutés aux skills et aux agents : 3 945 après cette fusion (compte repris au bilan).
- Bilan de la revue : aucun point.
