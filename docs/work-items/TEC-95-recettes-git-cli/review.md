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
