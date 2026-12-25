# Revue : TEC-76 Contrats entre textes et CLI

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors. -->

## Revue 1 : tranche 1 : 2026-12-08
- Commit revu : aae1c95
- Base : e8c752f (merge-base avec `main`)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Blocs de code repérés par simple bascule, pas par la règle CommonMark de `scanVisibleLines` : un bloc imbriqué désynchronise la lecture et des commandes ne sont plus vérifiées, sans signal | `plugins/atelier/test/docs-contracts.test.mjs:41` | corrigé (09f7d1f) |
| RD2. Extracteur sans cas construit : seul un compte non nul le garde, une perte partielle de lecture (blocs, CRLF) passerait inaperçue | `plugins/atelier/test/docs-contracts.test.mjs:78` | corrigé (09f7d1f) |

- Bilan de la revue : aucun bloquant ; contrats 1 et 4 conformes, corpus entier relu sans citation manquée, sabotages de l'AC-6 refaits en mémoire. RD1 et RD2 : correction décidée par l'utilisateur.

## Revue 2 : tranche 1 : 2026-12-08
- Commit revu : 09f7d1f
- Base : e8c752f (merge-base avec `main`)
- Corrections depuis la revue 1 : 09f7d1f

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD3. Blocs de code indentés de plus de 3 espaces (sous-point de liste) plus reconnus depuis la correction de RD1 : leurs commandes ne sont plus vérifiées | `plugins/atelier/test/docs-contracts.test.mjs:42` | corrigé (b05e817) |

- Bilan de la revue : RD1 et RD2 réglés (403 citations identiques avant et après sur tout le corpus ; cas construit discriminant). RD3 : correction décidée par l'utilisateur.

Idée du reviewer, non traitée : un code en ligne à doubles backticks inverse la parité du découpage pour le reste de la ligne (`docs-contracts.test.mjs:49`) ; une seule ligne concernée (`site/reference/configuration.md:165`), sans effet.

## Revue 3 : tranche 1 : 2026-12-08
- Commit revu : b05e817
- Base : e8c752f (merge-base avec `main`)
- Corrections depuis la revue 2 : b05e817

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD3 réglé (403 citations identiques sur tout le corpus, blocs équilibrés, cas construit discriminant dans les deux sens). Aucun point nouveau.

## Revue 1 : tranche 2 : 2026-12-08
- Commit revu : 61713f8
- Base : b05e817 (`slice_base`)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD4. Lecture des liens gardée par un seul compte (> 50, une ancre) : perte de la lecture de `config.mjs` ou du frontmatter de `index.md`, ou forme de lien toujours valide, sans signal ; ancre explicite dans le décompte des doublons fixée par aucun cas | `plugins/atelier/test/docs-contracts.test.mjs:248` | corrigé (a893e44) |
| RD5. `slugify` infidèle à VitePress : barre oblique inverse absente de la classe de caractères ; commentaire attribuant le suffixe `-1` à `slugify` | `plugins/atelier/test/docs-contracts.test.mjs:70` | corrigé (a893e44) |
| RD6. `findPage` ne vérifie la casse que du nom de fichier (`../Cycle/revue` passe sous Windows), accepte une cible hors du site, et une ancre mal encodée lève une `URIError` sans nommer la source | `plugins/atelier/test/docs-contracts.test.mjs:103` | corrigé (a893e44) : casse de chaque segment et repli sur le fragment brut ; cible hors du site non traitée, limite acceptée par l'utilisateur (aucun cas réel, le build VitePress la refuse) |

- Bilan de la revue : aucun bloquant ; `slugify` relu contre la source de VitePress 1.6.4 et comparaison au build refaite (33 pages, 235 ancres, 0 écart) ; 181 liens lus, toutes les formes de la spec présentes ; sabotages de l'AC-6 refaits en mémoire. RD4, RD5, RD6 : correction décidée par l'utilisateur.

## Revue 2 : tranche 2 : 2026-12-08
- Commit revu : a893e44
- Base : b05e817 (`slice_base`)
- Corrections depuis la revue 1 : a893e44

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD7. Assertion `slugify('C:\x y')` en double dans le test de résolution des liens (déjà fixée par le test des ancres) ; commentaire de `slugify` mal ponctué | `plugins/atelier/test/docs-contracts.test.mjs:265` | exception acceptée (Opack, 2026-12-08) : doublon inoffensif, une revue de plus pour une ligne de propreté ne vaut pas son coût |

- Bilan de la revue : RD4, RD5, RD6 réglés (gardes par source effectives : 37 liens de `config.mjs`, 2 du frontmatter, 64 liens d'ancre ; `slugify` identique à `rSpecial` de VitePress, comparaison au build refaite : 0 écart sur 235 titres ; casse par segment et repli du décodage distingués). Aucune régression.

## Revue 1 : tranche 3 : 2026-12-08
- Commit revu : 70c0d87
- Base : a893e44 (`slice_base`) ; diff de la tranche relu depuis la fusion de `main` 90204d6, dont la résolution du conflit de `lib/cli.mjs` est vérifiée à part

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD8. Type `string` et caractère facultatif des options du manifeste plus vérifiés après le regroupement, retrait non consigné | `plugins/atelier/test/agent-settings-docs.test.mjs:15` | corrigé (10c5e62) |
| RD9. Titre du test des appels qui oublie `write-tests` ; étiquettes FEAT-49 sur des cas de `test-reviewer` venus de FEAT-74 | `plugins/atelier/test/agent-settings-docs.test.mjs:59` | corrigé (10c5e62) : titre complété, étiquette par agent dans la boucle `planner` / `test-reviewer` ; les deux tests regroupés de `-docs` gardent leur étiquette principale (appels de `plan` et `write-tests`, outils de `test-reviewer` regroupés, voir le tableau du journal) |
| RD10. Ligne vide manquante entre deux `describe` ; règle des clés d'option recalculée dans `call` au lieu d'`optionKey` | `plugins/atelier/test/agent-settings.test.mjs:195` | corrigé (10c5e62) |

- Bilan de la revue : aucun bloquant ; fusion 90204d6 correcte (seul `export` diffère de `main`) ; AC-4 tenu hors RD8, les 47 tests d'origine figurent au tableau du journal avec des catégories justes (AC-5) ; fichiers sous 400 lignes, aucun import inutilisé (AC-7). RD8, RD9, RD10 : correction décidée par l'utilisateur.

## Revue 2 : tranche 3 : 2026-12-08
- Commit revu : 10c5e62
- Base : a893e44 (`slice_base`)
- Corrections depuis la revue 1 : 10c5e62

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD11. Nombres de lignes du journal (209 et 92) faux depuis 10c5e62 (211 et 93) | `docs/work-items/TEC-76-contrats-textes-cli/decisions.md` | corrigé (commit de la revue de la tranche 3) |

- Bilan de la revue : RD8, RD9, RD10 réglés (assertions du manifeste rétablies sur les six agents, étiquettes conformes aux tests d'origine, `optionKey` seule règle des clés) ; aucune régression ; fichiers de 211 et 93 lignes.

## Revue 1 : tranche 4 : 2026-12-08
- Commit revu : c01b57c
- Base : 10c5e62 (`slice_base`)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD12. Cas douteux gardés (`(repris)`, `(ex-…)`, reporté, requalifié, `integration_branch`) avec les valeurs du code recopiées en dur | `plugins/atelier/test/docs.test.mjs:28` | corrigé (2d7eb95) : motifs construits depuis `VOCABULARY.review.markers`, `VOCABULARY.review.treatments` et `INTEGRATION_FIELD` |
| RD13. Test du README classé A alors que sa limite de 50 lignes n'est ni A, ni C, ni D | `docs/work-items/TEC-76-contrats-textes-cli/decisions.md` | corrigé (commit de la revue de la tranche 4) : retrait gardé, limite de taille classée hors A, C et D au tableau du journal (taille d'un texte sans contrat avec le code) |
| RD14. `pluginText` défini deux fois dans `docs.test.mjs` | `plugins/atelier/test/docs.test.mjs:20` | corrigé (2d7eb95) |

- Bilan de la revue : aucun bloquant ; AC-4 tenu (`review-ids`, `check-commits`, `base --parent`, chaque template inclus, 13 au lieu de 2) ; catégories du tableau justes hors RD13 (AC-5) ; aucun import inutilisé, fichiers de 59 et 218 lignes (AC-7). RD12, RD13, RD14 : correction décidée par l'utilisateur.

## Revue 2 : tranche 4 : 2026-12-08
- Commit revu : 2d7eb95
- Base : 10c5e62 (`slice_base`)
- Corrections depuis la revue 1 : 2d7eb95

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD15. Nombre de lignes de `docs.test.mjs` (59) faux depuis 2d7eb95 (61) | `docs/work-items/TEC-76-contrats-textes-cli/decisions.md` | corrigé (commit de la revue de la tranche 4) |

- Bilan de la revue : RD12, RD13, RD14 réglés (motifs identiques aux anciens, lus dans le code ; `pluginText` unique ; reclassement fidèle au §1 de la spec) ; aucune régression, 1200 tests verts.

## Revue 1 : tranche 5 : 2026-12-08
- Commit revu : 10e1f21
- Base : 2d7eb95 (`slice_base`)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD16. Test D1 du titre Process : niveau `##` que `check-process` n'exige pas, contrat déjà tenu par les tests de comportement | `plugins/atelier/test/docs-process.test.mjs:16` | corrigé (c3cc462) : test retiré, ligne classée C et entrée D1 récrite au journal |
| RD17. Section « Suites » cherchée par une regex du test au lieu du lecteur du code | `plugins/atelier/test/docs-follow-ups.test.mjs:21` | corrigé (c3cc462) : présence vérifiée par `readFollowUpsSection` |
| RD18. Imports `node:fs` en double reportés en suite alors que le fichier est déjà modifié | `plugins/atelier/test/docs-process.test.mjs:2` | corrigé (c3cc462) : imports fusionnés, entrée du journal retirée |

- Bilan de la revue : aucun bloquant ; tableau test → catégorie juste ligne à ligne hors RD16 ; AC-4 tenu (`follow-ups` dans `new`, `follow-ups --json` dans `follow-ups`, sections de `report.md`) ; 1192 tests verts. RD16, RD17, RD18 : correction décidée par l'utilisateur.

## Revue 2 : tranche 5 : 2026-12-08
- Commit revu : c3cc462
- Base : 2d7eb95 (`slice_base`)
- Corrections depuis la revue 1 : c3cc462

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD19. Test du format F1 : présence vérifiée par `readFollowUpsSection`, découpage par `heading()` plus strict : un titre sans numéro casse sur un `TypeError` au lieu du message | `plugins/atelier/test/docs-follow-ups.test.mjs:28` | exception acceptée (utilisateur, 2026-12-08) : verdict du relecteur suivi, échec immédiat et bruyant, seul le diagnostic est moins clair ; une revue de plus pour une ligne n'en vaut pas le coût |

- Bilan de la revue : RD16, RD17, RD18 réglés sans régression ; 18 tests verts sur les deux fichiers.

## Revue 1 : chantier : 2026-12-09
- Commit revu : 81347d0
- Base : a0080ad (`git merge-base HEAD main`)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD20. Sabotages de l'AC-6 sur les contrats 1 et 4 non consignés (seulement simulés en revue) | `docs/work-items/TEC-76-contrats-textes-cli/decisions.md` | corrigé (4e917cd) : trois sabotages refaits sur la branche, messages d'échec au journal |
| RD21. Cas douteux des tranches 4 et 5 gardés sans leur raison (AC-5), littéral `baseBranch` inexpliqué | `docs/work-items/TEC-76-contrats-textes-cli/decisions.md` | corrigé (4e917cd) : une raison par cas au journal, littéral de `baseBranch` justifié |

- Bilan de la revue : aucun bloquant ; AC-1 à AC-4 et AC-7 tenus, AC-5 et AC-6 tenus sur le code, preuves manquantes au journal (RD20, RD21) ; aucun ADR fusionné sur main depuis la base. RD20, RD21 : correction décidée par l'utilisateur.
- Idées non retenues : utilitaire partagé de lecture des fichiers et de parcours récursif dans `helpers.mjs` ; forme inégale des assertions du contrat 3 ; `test(` anglais de `docs-contracts.test.mjs` ; « Dette et suites » encore détecté par `lib/follow-ups.mjs:245` (suite à proposer au bilan) ; limite `@include` du contrat 2 (`plan.md`) à reporter au bilan ; `npm run version:patch` avant la fusion.

## Revue 2 : chantier : 2026-12-09
- Commit revu : 4e917cd
- Base : a0080ad (`git merge-base HEAD main`)
- Corrections depuis la revue 1 : 4e917cd

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD20 et RD21 réglés (messages des sabotages conformes au code du test, raisons des cas douteux conformes au code) ; journal seul, aucune régression possible.

## Revue 3 : chantier : 2026-12-09
- Commit revu : 639be37
- Base : 8640495 (`git merge-base HEAD main`)
- Corrections depuis la revue 2 : b8f6b50 (fusion de main, sans conflit), 639be37 (version 0.23.2)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : fusion de main (TEC-78, EPIC-61) sans effet sur les contrats (aucune commande, option ni page nouvelle ; 104 tests des fichiers concernés verts) ; une seule montée de patch (0.23.1 → 0.23.2) ; aucun ADR nouveau.
