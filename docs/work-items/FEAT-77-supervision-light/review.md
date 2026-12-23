# Revue : FEAT-77 Supervision light

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors. -->

## Revue 1 : tranche 1 : 2026-12-09
- Commit revu : 6a72c1c
- Base : 8eda450

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB1. Une spec valide perd son niveau quand la configuration est invalide (ADR 0019) | `plugins/atelier/lib/review-points-validation.mjs` | corrigé (411bcf8), test ajouté (067591f) |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Un titre non reconnu est tu quand la portée n'a aucune revue reconnue | `plugins/atelier/lib/review-points-validation.mjs` | corrigé (411bcf8), test ajouté (067591f), spec amendée (75bb5ac, AC-1) |
| RD2. Le marqueur `Claude` attendu dans `VOCABULARY` n'a plus de tranche | `docs/work-items/FEAT-77-supervision-light/spec.md` | spec amendée (75bb5ac, AC-9 : marqueur hors de `VOCABULARY`), plan mis à jour (5652113) |
| RD3. Commentaire, condition, modèle de titre et branche morte inexacts | `plugins/atelier/lib/review-points-validation.mjs`, `plugins/atelier/lib/cli/review-points.mjs` | corrigé (411bcf8) |

- Bilan de la revue : un bloquant et trois points à discuter, tous traités avec l'accord de Didier. Surapprentissage des corrections : OD3 en exception acceptée, OD4 corrigé (voir `decisions.md`).

Idée sans traitement : exiger les deux tableaux du template dans une section de revue (un seul cas dans le dépôt, qui n'était pas une revue).

## Revue 2 : tranche 1 : 2026-12-09
- Commit revu : c75f192
- Base : 8eda450
- Corrections depuis la revue 1 : 067591f, 6c3a73c (tests), 411bcf8 (code), 75bb5ac (amendement), 5652113 (plan et décisions)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : les quatre points de la revue 1 sont traités, sans régression (1386 tests verts).

Idée pour la tranche 3 : la skill `review` doit lire `reviewCount: 0` avec `validation: 'user'` comme « revue à faire, et une section illisible à montrer à l'utilisateur », pas comme une revue à faire valider.

## Revue 1 : tranche 2 : 2026-12-09
- Commit revu : c7cbc57
- Base : 75e1850

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD4. « Ajouter un test » classé différemment par le reviewer et l'overfit-checker | `plugins/atelier/agents/overfit-checker.md` | corrigé (c12aff9) |
| RD5. La définition d'« information » contredit la règle de relance | `plugins/atelier/agents/reviewer.md`, `plugins/atelier/agents/overfit-checker.md` | corrigé (c12aff9) |
| RD6. « Fichier que l'utilisateur lit ou écrit » fait de presque tout point une décision | `plugins/atelier/agents/reviewer.md`, `plugins/atelier/agents/overfit-checker.md` | corrigé (c12aff9, option b choisie par Didier) |
| RD7. Le renommage « idées » → « informations » manque au plan des tranches 3 à 5 | `docs/work-items/FEAT-77-supervision-light/plan.md` | corrigé (c9bca90, plan mis à jour, voir `decisions.md`) |

- Bilan de la revue : quatre points à discuter, tous corrigés avec l'accord de Didier.

## Revue 2 : tranche 2 : 2026-12-09
- Commit revu : c9bca90
- Base : 75e1850
- Corrections depuis la revue 1 : c12aff9 (agents), c9bca90 (plan et décisions)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : les quatre points de la revue 1 sont réglés, sans régression (1386 tests verts).

## Revue 1 : tranche 3 : 2026-12-09
- Commit revu : 4369e53
- Base : c9bca90

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD8. La revue d'ensemble d'un EPIC s'arrête sur une supervision `null` | `plugins/atelier/skills/review/SKILL.md` | corrigé (abd222f) |
| RD9. Ce qu'une relance remonte diffère entre la skill et le reviewer | `plugins/atelier/skills/review/SKILL.md`, `plugins/atelier/agents/reviewer.md` | corrigé (abd222f, options a + b choisies par Didier, écart au plan 2ef2790) |
| RD10. Le §2 fait trancher l'utilisateur sur chaque point, contre `light` | `plugins/atelier/skills/review/SKILL.md` | corrigé (abd222f) |
| RD11. Validation vide : « arrête-toi » et « reprends au §2 » se contredisent | `plugins/atelier/skills/review/SKILL.md` | corrigé (abd222f) |

- Informations :
  - La skill relève encore elle-même dans `review.md` les points `reporté (tranche N)` à reprendre, alors que `waiting` de `review-ids --json` les donne (antérieur au diff, ADR 0026).
  - Les renvois aux comportements de `write-tests` et `build` en `light` n'existent qu'à la tranche 4 ; y écrire la règle de l'écart au plan sans la doubler.
  - La forme d'une ligne sous `- Informations :` n'est pas fixée, sans risque pour le parseur.
- Bilan de la revue : quatre points à discuter, tous corrigés avec l'accord de Didier.

## Revue 2 : tranche 3 : 2026-12-09
- Commit revu : a0978ba
- Base : c9bca90
- Corrections depuis la revue 1 : abd222f (skill et reviewer), 2ef2790 (plan et décisions)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD12. Revue d'ensemble d'un EPIC à configuration invalide : arrêt seulement à la validation | `plugins/atelier/skills/review/SKILL.md` | corrigé (26a40eb, option b choisie par Didier, sans revue 3) |
| RD13. Correction directe en `light` : présentation complète au §2, une ligne au §3 | `plugins/atelier/skills/review/SKILL.md` | corrigé (26a40eb) |

- Informations :
  - Au §5, seul le texte de `validationReason` distingue « reprendre » de « s'arrêter » pour une validation vide ; un code de cas dans le JSON le réglerait si besoin.
  - « Ne remonte que des bloquants et des décisions » figure deux fois au §2 depuis RD9, sans contradiction.
- Bilan de la revue : RD8 à RD11 réglés sans régression ; RD12 et RD13, causés par les corrections, corrigés avec l'accord de Didier, sans troisième revue (son choix).

## Revue 1 : tranche 4 : 2026-12-09
- Commit revu : 0aa5a0a
- Base : 68619e8

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD14. Commit en `light` de la correction d'un point de revue : `build` et `review` ne disent pas la même chose | `plugins/atelier/skills/build/SKILL.md` | corrigé (f7f74d3, option a choisie par Didier) |
| RD15. `write-tests` pose le niveau de supervision autrement que `build` et `review` | `plugins/atelier/skills/write-tests/SKILL.md` | corrigé (f7f74d3) |
| RD16. `build` renvoie l'ajout d'un test à `write-tests` même sans TDD | `plugins/atelier/skills/build/SKILL.md` | corrigé (f7f74d3) |
| RD17. Réouverture en `light` : l'identifiant seul ne dit pas l'AC visé | `plugins/atelier/skills/write-tests/SKILL.md` | corrigé (f7f74d3) |
| RD18. Une assertion figée que l'utilisateur a déjà décidé de modifier entraîne une seconde question | `plugins/atelier/skills/write-tests/SKILL.md` | corrigé (f7f74d3, option a choisie par Didier) |
| RD19. Marqueur `(Claude)` limité au `light` par le template, appliqué à tous les niveaux par `build` | `plugins/atelier/templates/decisions.md`, `plugins/atelier/skills/build/SKILL.md` | corrigé (f7f74d3, option b choisie par Didier) |
| RD20. Règle du marqueur `(Claude)` rangée dans « Écart au plan » | `plugins/atelier/skills/build/SKILL.md` | corrigé (f7f74d3) |
| RD21. « Sans TDD » : « ses conditions » ambigu | `plugins/atelier/skills/build/SKILL.md` | corrigé (f7f74d3) |

- Informations :
  - Quelques arrêts n'ont qu'une issue (apostrophe dans un argument, `slice_base`, tests non écrits) : pas un choix, acceptable pour AC-10.
  - Les entrées de `decisions.md` d'`implementer` ou de l'overfit-checker sans écart au plan ne sont commitées qu'avec la revue (antérieur à la tranche).
  - `write-tests` disait « traité `test ajouté` » pour un point encore à traiter : ajusté avec RD15.
  - L'entrée de la tranche 4 de `decisions.md` contient une puce choisie par Claude sans marqueur, sans conséquence (plugin de main, ADR 0008).
  - `set-tdd` qui commite un `plan.md` absent : sans risque, `commit-docs` ignore un fichier absent.
- Bilan de la revue : huit points à discuter, tous corrigés avec l'accord de Didier.

## Revue 2 : tranche 4 : 2026-12-10
- Commit revu : ae5643d
- Base : 68619e8
- Corrections depuis la revue 1 : f7f74d3 (skills et template), ae5643d (revue et décisions)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD22. Commit sans question « pendant ce lancement » : une tranche reprise oublie l'arrêt du premier lancement | `plugins/atelier/skills/build/SKILL.md` | corrigé (05ba9ad, option a choisie par Didier, sans revue 3) |
| RD23. « Sans TDD » : la liste réduite des conditions oublie la règle des points de revue | `plugins/atelier/skills/build/SKILL.md` | corrigé (05ba9ad) |
| RD24. Exception de RD18 non reportée et parenthèse ambiguë | `plugins/atelier/skills/write-tests/SKILL.md` | corrigé (05ba9ad) |
| RD25. Marqueur `(Claude)` retiré après validation en `full` seulement | `plugins/atelier/skills/build/SKILL.md` | corrigé (05ba9ad, option a choisie par Didier, sans revue 3) |

- Informations :
  - `review` garde sa propre phrase sur le marqueur `(Claude)` dans « Écart au plan », sans contradiction.
  - Le §0 de `write-tests` renvoie au §3 pour corriger un niveau `null`, et le §3 dit comment : cohérent.
- Bilan de la revue : RD14 à RD21 réglés ; RD22 à RD25, causés par les corrections, corrigés avec l'accord de Didier, sans troisième revue (son choix).

## Revue 1 : tranche 5 : 2026-12-10
- Commit revu : a14fc15
- Base : 05ba9ad (fusion de main 90b9b23 : seule sa résolution compte, `test/vocabulary.test.mjs` pris de main)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD26. `validation` : `user` « dès que `waiting` n'est pas vide » inexact sans revue de la portée (report non repris → `null`, section illisible → `user`) | `site/reference/commandes.md`, `site/cycle/revue.md` | corrigé (ba1021b) |
| RD27. Le guide dit encore que vous validez chaque tranche et chaque revue, faux en `light` | `site/guide/vue-ensemble.md` | corrigé (ba1021b) |
| RD28. « Les mêmes règles valent pour `spec-critic` » englobait les corrections directes sans question | `site/cycle/revue.md` | corrigé (ba1021b) |
| RD29. « défaut » employé seul au lieu de « valeur par défaut » | `site/fondations/supervision.md`, `site/reference/configuration.md` | corrigé (ba1021b) |

- Informations :
  - `site/cycle/signature.md` n'annonce, pour `light`, que le relecteur de tests, fidèle à `skills/sign` que FEAT-77 ne touche pas : l'annonce ne dit plus tout ce que `light` délègue.
  - `skills/sign/SKILL.md` écrit aussi « le défaut » (texte de skill, hors site).
  - `site/agent/responsabilites.md` ne cite pas la tranche reprise ni la correction d'une décision comme cas de validation humaine du commit ; le lien vers « La supervision » couvre ce détail.
  - `site/fondations/supervision.md` : « Ce n'est jamais elle qui en juge à la lecture de `review.md` » suit un sujet double (revue et commit).
- Bilan de la revue : quatre corrections directes, faites sans question (supervision `light`). Après la revue, FEAT-98 a été fusionné dans main en 0.27.0 : main fusionné à nouveau (8608218, conflit de `site/reference/commandes.md` résolu en gardant la ligne `checks` de main et la ligne `review-ids` de la branche), version passée en 0.28.0 et note renommée « Mise à jour vers 0.28 » (f8e4eb7).

## Revue 2 : tranche 5 : 2026-12-10
- Commit revu : 8872975
- Base : 05ba9ad
- Corrections depuis la revue 1 : ba1021b (RD26 à RD29), 8608218 (fusion de main, FEAT-98), f8e4eb7 (version 0.28.0), 8872975 (revue et décisions)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD26 (repris). `validation` : la puce « vous » de la page Revue gardait « quand un point vous attend » sans la condition d'une revue consignée | `site/cycle/revue.md` | corrigé (ac7734c) |
| RD30. Le guide disait qu'en `full` vous ne validez que les tranches où un point vous attend (causé par RD27) | `site/guide/vue-ensemble.md` | corrigé (ac7734c) |

- Informations :
  - RD26 dans `commandes.md`, RD27 à RD29, la résolution de la fusion 8608218 et la version 0.28.0 sont justes ; la note « Mise à jour vers 0.28 » n'a rien à ajouter pour FEAT-98 (option facultative, sans migration).
  - `vue-ensemble.md` résume en `light` « quand une décision vous attend » en dessous de la réalité (bloquant, arrêt, tranche reprise) et ne nomme pas `minimal` ; le lien vers l'étape couvre le détail.
  - La puce « vous » de `revue.md`, ambiguë sur « en `full` », a été réécrite avec RD26.
- Bilan de la revue : deux corrections de forme, faites sans question (`light`) et sans troisième revue.

## Revue 1 : chantier : 2026-12-10
- Commit revu : 63eb6a5
- Base : 8a037c5 (merge-base avec main)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB2. Commit de `build` en `light` : la règle « tranche reprise » (RD22) faisait tirer de git par l'agent une valeur qui décide d'une étape (ADR 0026) | `plugins/atelier/skills/build/SKILL.md` | corrigé (14428bd, `resumedSlice` calculé par la CLI, option a choisie par Didier ; spec amendée 4ca33af, tests 0996a27) |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD31. `review` §4 ne disait pas comment titrer une revue sans portée (tranche unique, revue d'ensemble) | `plugins/atelier/skills/review/SKILL.md`, `plugins/atelier/templates/review.md` | corrigé (96f3d0a) |
| RD32. `plan.md` ne listait pas tous les fichiers touchés et citait `isTreatment` | `docs/work-items/FEAT-77-supervision-light/plan.md` | corrigé (9992046) |
| RD33. Une revue enregistrée devenue obsolète ne pouvait plus s'enregistrer (validation vide) | `plugins/atelier/lib/review-points-validation.mjs` | corrigé (14428bd, `user` rendu par la CLI, option b choisie par Didier ; spec amendée 4ca33af) |
| RD34. En `light`, ajouter un test sans question rendait la tranche reprise | `plugins/atelier/skills/build/SKILL.md` | corrigé (14428bd, `reopen-tests --ai` et marqueur `(Claude)`, option a choisie par Didier) |

- Informations :
  - AC-1 à AC-3 couverts par 37 tests étiquetés, tous verts ; le test TEC-15 AC-10 reformulé sans perte d'assertion.
  - La CLI rend `ai` pour une revue 1 dont les corrections directes de fond sont `corrigé` : seule la consigne de relance garantit leur relecture, conforme à la spec (qui ne vise que les bloquants).
  - Tailles sous 400 lignes ; les autres modules n'ont fait que remplacer `'chantier'` par `WORK_ITEM_SLICE`.
  - Les skills `adr` et `spec-critic` gardent leur liste « Idées » (hors périmètre, décision du 2026-12-09).
  - Aucun TODO, code mort ni contournement provisoire.
- Bilan de la revue : un bloquant et trois décisions tranchées par Didier, corrigés après un amendement de la spec et une réouverture des tests ; deux corrections directes faites sans question. Le vérificateur de surapprentissage des corrections a remonté OD6 à OD9 (voir `decisions.md`), corrigés (OD8, OD9 par choix de Didier, amendement et tests 7999259).

## Revue 2 : chantier : 2026-12-10
- Commit revu : e572fae
- Base : 8a037c5
- Corrections depuis la revue 1 : 96f3d0a (RD31), 9992046 (RD32), 4ca33af (amendement), 0996a27, 56d4c39, 7999259 (tests), 14428bd (RB2, RD33, RD34, OD6, OD8, OD9), d4041aa (site)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD35. Le site n'expliquait pas la réouverture marquée `(Claude)` (pages tests et supervision) | `site/cycle/tests.md`, `site/fondations/supervision.md` | corrigé (e572fae) |
| RD36. Revue enregistrée devenue obsolète : `reviewCount` compte les revues d'avant, la raison ne dit pas que le code n'est pas relu | `plugins/atelier/lib/review-points-validation.mjs`, `plugins/atelier/skills/review/SKILL.md` | corrigé (f4af346, tests e9657a8, option a choisie par Didier) |

- Informations :
  - La lecture d'une réouverture marquée par « tests nouveaux » (`reopeningStartOf`) n'a pas de test dédié ; vérifiée à la main.
  - AC-12 est placé avant AC-11 dans la spec (ordre de liste seulement).
  - `commandReopenTests` retire tout mot `--ai` de la raison, où qu'il soit.
  - `status --json` lance 2 à 3 `git` de plus (`resumedSliceFact`), limité à `--json`.
  - Une seule entrée décidée par l'utilisateur pendant la portée « chantier » fait valider par lui tous les commits de `build` suivants de cette portée, comme le veut la spec.
- Bilan de la revue : corrections de la revue 1 vérifiées ; RD35 corrigé sans question (forme), RD36 corrigé sur le choix de Didier. Pas de troisième revue (choix de Didier). Après la revue : fusion de main (FEAT-88, 9a4a574, sans conflit) et version 0.29.0 (632b936).
